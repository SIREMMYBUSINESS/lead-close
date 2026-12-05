/**
 * SendGrid Integration Service
 * Handles email sending, dynamic templates, and message ID tracking
 */

import { supabase } from '../lib/supabaseClient';

const SENDGRID_API_URL = 'https://api.sendgrid.com/v3';

interface SendEmailParams {
  to: string;
  toName?: string;
  from: string;
  fromName?: string;
  subject: string;
  html?: string;
  text?: string;
  templateId?: string;
  dynamicData?: Record<string, unknown>;
  campaignId?: string;
  templateDbId?: string;
  customArgs?: Record<string, string>;
}

interface BulkSendParams {
  recipients: Array<{
    email: string;
    name?: string;
    dynamicData?: Record<string, unknown>;
  }>;
  from: string;
  fromName?: string;
  subject: string;
  html?: string;
  text?: string;
  templateId?: string;
  campaignId?: string;
  templateDbId?: string;
}

interface SendGridError {
  message: string;
  field?: string;
  help?: string;
}

interface SendResult {
  success: boolean;
  sgMessageId?: string;
  sendId?: string;
  error?: string;
}

function getApiKey(): string {
  return import.meta.env.VITE_SENDGRID_API_KEY || '';
}

function getVerifiedSender(): string {
  return import.meta.env.VITE_SENDGRID_VERIFIED_SENDER || 'noreply@leadclose.ai';
}

async function sendGridRequest(
  endpoint: string,
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  body?: unknown
): Promise<{ data: unknown; status: number }> {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error('SendGrid API key not configured');
  }

  const response = await fetch(`${SENDGRID_API_URL}${endpoint}`, {
    method,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  let data: unknown = null;
  const text = await response.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  return { data, status: response.status };
}

export const sendgridService = {
  /**
   * Send a single email via SendGrid and record it in email_sends
   */
  async sendEmail(params: SendEmailParams): Promise<SendResult> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'Not authenticated' };

    const fromEmail = params.from || getVerifiedSender();
    const customArgs = {
      ...(params.customArgs || {}),
      ...(params.campaignId ? { campaign_id: params.campaignId } : {}),
      ...(params.templateDbId ? { template_db_id: params.templateDbId } : {}),
      user_id: user.id,
    };

    const payload: Record<string, unknown> = {
      from: { email: fromEmail, name: params.fromName || 'LeadClose AI' },
      'reply-to': fromEmail,
      subject: params.subject,
      custom_args: customArgs,
    };

    if (params.templateId) {
      payload.template_id = params.templateId;
      if (params.dynamicData) {
        payload.dynamic_template_data = params.dynamicData;
      }
      payload.personalizations = [{
        to: [{ email: params.to, name: params.toName || '' }],
        dynamic_template_data: params.dynamicData || {},
      }];
    } else {
      payload.personalizations = [{
        to: [{ email: params.to, name: params.toName || '' }],
      }];
      if (params.html) payload.content = [{ type: 'text/html', value: params.html }];
      if (params.text) {
        if (!payload.content) payload.content = [];
        (payload.content as unknown[]).push({ type: 'text/plain', value: params.text });
      }
    }

    try {
      const { data, status } = await sendGridRequest('/mail/send', 'POST', payload);

      if (status === 202) {
        const sgMessageId = (data as string) || '';
        const { data: sendRecord } = await supabase
          .from('email_sends')
          .insert({
            user_id: user.id,
            campaign_id: params.campaignId || null,
            template_id: params.templateDbId || null,
            recipient_email: params.to,
            recipient_name: params.toName || '',
            sender_email: fromEmail,
            subject: params.subject,
            body_html: params.html || '',
            body_text: params.text || '',
            sg_message_id: sgMessageId,
            status: 'sent',
            sendgrid_response: { accepted: true },
            sent_at: new Date().toISOString(),
          })
          .select('id')
          .maybeSingle();

        return {
          success: true,
          sgMessageId,
          sendId: sendRecord?.id,
        };
      }

      const errors = (data as { errors?: SendGridError[] })?.errors || [];
      return {
        success: false,
        error: errors.map(e => e.message).join('; ') || `SendGrid returned status ${status}`,
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error sending email';
      return { success: false, error: message };
    }
  },

  /**
   * Send bulk emails (up to 1000 per request via SendGrid)
   */
  async sendBulk(params: BulkSendParams): Promise<{ totalSent: number; results: SendResult[] }> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { totalSent: 0, results: [] };

    const fromEmail = params.from || getVerifiedSender();
    const personalizations = params.recipients.map(r => ({
      to: [{ email: r.email, name: r.name || '' }],
      dynamic_template_data: r.dynamicData || {},
      custom_args: {
        ...(params.campaignId ? { campaign_id: params.campaignId } : {}),
        ...(params.templateDbId ? { template_db_id: params.templateDbId } : {}),
        user_id: user.id,
      },
    }));

    const payload: Record<string, unknown> = {
      from: { email: fromEmail, name: params.fromName || 'LeadClose AI' },
      subject: params.subject,
      personalizations,
    };

    if (params.templateId) {
      payload.template_id = params.templateId;
    } else {
      if (params.html) payload.content = [{ type: 'text/html', value: params.html }];
    }

    try {
      const { data, status } = await sendGridRequest('/mail/send', 'POST', payload);

      if (status === 202) {
        const sgMessageId = (data as string) || '';
        const sendRecords = params.recipients.map(r => ({
          user_id: user.id,
          campaign_id: params.campaignId || null,
          template_id: params.templateDbId || null,
          recipient_email: r.email,
          recipient_name: r.name || '',
          sender_email: fromEmail,
          subject: params.subject,
          body_html: params.html || '',
          sg_message_id: sgMessageId,
          status: 'sent',
          sendgrid_response: { accepted: true },
          sent_at: new Date().toISOString(),
        }));

        const { data: inserted } = await supabase
          .from('email_sends')
          .insert(sendRecords)
          .select('id, recipient_email');

        const results: SendResult[] = (inserted || []).map(record => ({
          success: true,
          sgMessageId,
          sendId: record.id,
        }));

        return { totalSent: results.length, results };
      }

      const errors = (data as { errors?: SendGridError[] })?.errors || [];
      return {
        totalSent: 0,
        results: [{ success: false, error: errors.map(e => e.message).join('; ') || `Status ${status}` }],
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      return { totalSent: 0, results: [{ success: false, error: message }] };
    }
  },

  /**
   * Check if an email is suppressed (unsubscribed, bounced, spam reported)
   */
  async isSuppressed(email: string): Promise<boolean> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return false;

    const { count } = await supabase
      .from('email_suppressions')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('email', email);

    return (count || 0) > 0;
  },

  /**
   * Add email to suppression list
   */
  async addSuppression(email: string, reason: 'unsubscribe' | 'bounce' | 'spam_report' | 'manual'): Promise<void> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    await supabase
      .from('email_suppressions')
      .upsert({ user_id: user.id, email, reason }, { onConflict: 'user_id,email,reason' });
  },

  /**
   * Remove email from suppression list (e.g., re-subscribe)
   */
  async removeSuppression(email: string): Promise<void> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    await supabase
      .from('email_suppressions')
      .delete()
      .eq('user_id', user.id)
      .eq('email', email);
  },

  /**
   * Get all suppressed emails for the current user
   */
  async getSuppressedEmails(): Promise<string[]> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const { data } = await supabase
      .from('email_suppressions')
      .select('email')
      .eq('user_id', user.id);

    return (data || []).map(s => s.email);
  },

  /**
   * Verify a sender identity in SendGrid
   */
  async verifySender(email: string, name: string): Promise<{ success: boolean; id?: string; error?: string }> {
    try {
      const { data, status } = await sendGridRequest('/verified_senders', 'POST', {
        nickname: name,
        from_email: email,
        reply_to: email,
        address: '',
        city: '',
        country: 'US',
      });

      if (status === 201) {
        return { success: true, id: (data as { id?: string })?.id };
      }

      const errors = (data as { errors?: SendGridError[] })?.errors || [];
      return { success: false, error: errors.map(e => e.message).join('; ') };
    } catch (err) {
      return { success: false, error: err instanceof Error ? err.message : 'Unknown error' };
    }
  },

  /**
   * Create a SendGrid dynamic template
   */
  async createDynamicTemplate(name: string): Promise<{ success: boolean; templateId?: string; error?: string }> {
    try {
      const { data, status } = await sendGridRequest('/templates', 'POST', {
        name,
        generation: 'dynamic',
      });

      if (status === 201) {
        return { success: true, templateId: (data as { id?: string })?.id };
      }

      return { success: false, error: `Status ${status}` };
    } catch (err) {
      return { success: false, error: err instanceof Error ? err.message : 'Unknown error' };
    }
  },
};

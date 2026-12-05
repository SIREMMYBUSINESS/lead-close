/**
 * Email Service
 * Unified service combining SendGrid sending + Supabase tracking.
 * Orchestrates email sends, suppression checks, and campaign/template linkage.
 */

import { sendgridService } from './sendgridService';
import { emailTemplateService } from './emailTemplateService';
import { campaignService } from './campaignService';
import { supabase } from '../lib/supabaseClient';

export interface SingleEmailRequest {
  to: string;
  toName?: string;
  subject: string;
  html?: string;
  text?: string;
  templateId?: string;
  templateDbId?: string;
  campaignId?: string;
  dynamicData?: Record<string, unknown>;
}

export interface BulkEmailRequest {
  recipients: Array<{
    email: string;
    name?: string;
    dynamicData?: Record<string, unknown>;
  }>;
  subject: string;
  html?: string;
  text?: string;
  templateId?: string;
  templateDbId?: string;
  campaignId?: string;
}

export interface EmailHistoryRecord {
  id: string;
  recipient_email: string;
  recipient_name: string;
  sender_email: string;
  subject: string;
  status: string;
  campaign_id: string | null;
  template_id: string | null;
  sg_message_id: string;
  sent_at: string;
  created_at: string;
}

export const emailService = {
  /**
   * Send a single email with suppression check
   */
  async sendSingle(req: SingleEmailRequest) {
    const suppressed = await sendgridService.isSuppressed(req.to);
    if (suppressed) {
      return { success: false, error: 'Recipient is on suppression list' };
    }

    const result = await sendgridService.sendEmail({
      to: req.to,
      toName: req.toName,
      from: '',
      subject: req.subject,
      html: req.html,
      text: req.text,
      templateId: req.templateId,
      templateDbId: req.templateDbId,
      campaignId: req.campaignId,
      dynamicData: req.dynamicData,
    });

    if (result.success && req.campaignId) {
      await campaignService.updateCampaignMetrics(req.campaignId, { sent: 1 });
    }

    return result;
  },

  /**
   * Send bulk emails with suppression filtering
   */
  async sendBulk(req: BulkEmailRequest) {
    const suppressedEmails = await sendgridService.getSuppressedEmails();
    const filteredRecipients = req.recipients.filter(
      r => !suppressedEmails.includes(r.email)
    );

    if (filteredRecipients.length === 0) {
      return { totalSent: 0, results: [], error: 'All recipients are suppressed' };
    }

    const result = await sendgridService.sendBulk({
      recipients: filteredRecipients,
      from: '',
      subject: req.subject,
      html: req.html,
      text: req.text,
      templateId: req.templateId,
      templateDbId: req.templateDbId,
      campaignId: req.campaignId,
    });

    if (result.totalSent > 0 && req.campaignId) {
      await campaignService.updateCampaignMetrics(req.campaignId, {
        sent: result.totalSent,
      });
    }

    return result;
  },

  /**
   * Get email send history
   */
  async getEmailHistory(limit: number = 50): Promise<EmailHistoryRecord[]> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const { data, error } = await supabase
      .from('email_sends')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('Error fetching email history:', error);
      return [];
    }

    return data || [];
  },

  /**
   * Get email events for a specific send
   */
  async getEmailEvents(sgMessageId: string) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const { data, error } = await supabase
      .from('email_events')
      .select('*')
      .eq('user_id', user.id)
      .eq('sg_message_id', sgMessageId)
      .order('timestamp', { ascending: false });

    if (error) {
      console.error('Error fetching email events:', error);
      return [];
    }

    return data || [];
  },

  /**
   * Retry a failed email
   */
  async retryEmail(sendId: string) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'Not authenticated' };

    const { data: original } = await supabase
      .from('email_sends')
      .select('*')
      .eq('id', sendId)
      .eq('user_id', user.id)
      .maybeSingle();

    if (!original) return { success: false, error: 'Send record not found' };

    const suppressed = await sendgridService.isSuppressed(original.recipient_email);
    if (suppressed) return { success: false, error: 'Recipient is suppressed' };

    const result = await sendgridService.sendEmail({
      to: original.recipient_email,
      toName: original.recipient_name,
      from: original.sender_email,
      subject: original.subject,
      html: original.body_html,
      text: original.body_text,
      campaignId: original.campaign_id,
      templateDbId: original.template_id,
    });

    if (result.success) {
      await supabase
        .from('email_sends')
        .update({ status: 'sent', sg_message_id: result.sgMessageId, sent_at: new Date().toISOString() })
        .eq('id', sendId);
    }

    return result;
  },
};

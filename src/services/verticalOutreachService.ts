import { supabase } from '../lib/supabaseClient';
import {
  VerticalConfig,
  VerticalOutreachCampaign,
  VerticalOutreachRecipient,
} from '../lib/supabaseClient';
import { verticalTemplateService } from './verticalTemplateService';

export interface ImportPatientData {
  patient_name: string;
  patient_phone: string;
  patient_email?: string;
  last_visit_date: string;
}

export interface CreateOutreachCampaignData {
  config_id: string;
  campaign_name: string;
  overdue_threshold_months: number;
  channel: 'sms' | 'email';
}

export const verticalOutreachService = {
  async createCampaign(data: CreateOutreachCampaignData): Promise<VerticalOutreachCampaign | null> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data: campaign, error } = await supabase
      .from('vertical_outreach_campaigns')
      .insert({
        config_id: data.config_id,
        user_id: user.id,
        campaign_name: data.campaign_name,
        overdue_threshold_months: data.overdue_threshold_months,
        channel: data.channel,
        total_imported: 0,
        total_sent: 0,
        total_replied: 0,
        total_booked: 0,
        total_opted_out: 0,
        status: 'draft',
      })
      .select()
      .single();
    if (error) {
      console.error('Error creating outreach campaign:', error);
      throw error;
    }
    return campaign;
  },

  async getCampaignById(id: string): Promise<VerticalOutreachCampaign | null> {
    const { data, error } = await supabase
      .from('vertical_outreach_campaigns')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (error) {
      console.error('Error fetching outreach campaign:', error);
      throw error;
    }
    return data;
  },

  async getCampaignsByConfig(configId: string): Promise<VerticalOutreachCampaign[]> {
    const { data, error } = await supabase
      .from('vertical_outreach_campaigns')
      .select('*')
      .eq('config_id', configId)
      .order('created_at', { ascending: false });
    if (error) {
      console.error('Error fetching outreach campaigns:', error);
      throw error;
    }
    return data ?? [];
  },

  async updateCampaign(
    id: string,
    updates: Partial<VerticalOutreachCampaign>
  ): Promise<VerticalOutreachCampaign | null> {
    const { data, error } = await supabase
      .from('vertical_outreach_campaigns')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .maybeSingle();
    if (error) {
      console.error('Error updating outreach campaign:', error);
      throw error;
    }
    return data;
  },

  async importPatients(
    campaignId: string,
    patients: ImportPatientData[]
  ): Promise<number> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    if (patients.length === 0) return 0;

    const rows = patients.map((p) => ({
      campaign_id: campaignId,
      user_id: user.id,
      patient_name: p.patient_name,
      patient_phone: p.patient_phone,
      patient_email: p.patient_email || '',
      last_visit_date: p.last_visit_date,
      status: 'pending' as const,
    }));

    const { data, error } = await supabase
      .from('vertical_outreach_recipients')
      .insert(rows)
      .select('id');
    if (error) {
      console.error('Error importing patients:', error);
      throw error;
    }

    const importedCount = data?.length ?? 0;
    const campaign = await this.getCampaignById(campaignId);
    if (campaign) {
      await this.updateCampaign(campaignId, {
        total_imported: campaign.total_imported + importedCount,
      });
    }
    return importedCount;
  },

  async getRecipientsByCampaign(campaignId: string): Promise<VerticalOutreachRecipient[]> {
    const { data, error } = await supabase
      .from('vertical_outreach_recipients')
      .select('*')
      .eq('campaign_id', campaignId)
      .order('created_at', { ascending: false });
    if (error) {
      console.error('Error fetching recipients:', error);
      throw error;
    }
    return data ?? [];
  },

  async getRecipientById(id: string): Promise<VerticalOutreachRecipient | null> {
    const { data, error } = await supabase
      .from('vertical_outreach_recipients')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (error) {
      console.error('Error fetching recipient:', error);
      throw error;
    }
    return data;
  },

  async updateRecipient(
    id: string,
    updates: Partial<VerticalOutreachRecipient>
  ): Promise<void> {
    const { error } = await supabase
      .from('vertical_outreach_recipients')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id);
    if (error) {
      console.error('Error updating recipient:', error);
      throw error;
    }
  },

  async sendOutreachMessage(
    campaignId: string,
    config: VerticalConfig
  ): Promise<{ sent: number; failed: number }> {
    const campaign = await this.getCampaignById(campaignId);
    if (!campaign) throw new Error('Campaign not found');

    const recipients = await this.getRecipientsByCampaign(campaignId);
    const pending = recipients.filter((r) => r.status === 'pending');

    const template = config.message_templates.outreach ||
      'It has been {{months_since_visit}} months since your last visit. Would you like to schedule? Reply YES or STOP.';

    let sent = 0;
    let failed = 0;

    for (const recipient of pending) {
      const monthsSince = recipient.last_visit_date
        ? this.monthsSince(recipient.last_visit_date)
        : 0;

      const message = verticalTemplateService.renderTemplate(template, {
        business_name: config.business_name,
        patient_name: recipient.patient_name,
        months_since_visit: monthsSince,
      });

      try {
        await this.updateRecipient(recipient.id, {
          status: 'sent',
          sent_at: new Date().toISOString(),
        });
        sent++;
      } catch {
        await this.updateRecipient(recipient.id, { status: 'failed' });
        failed++;
      }
    }

    const updatedCampaign = await this.getCampaignById(campaignId);
    if (updatedCampaign) {
      await this.updateCampaign(campaignId, {
        total_sent: updatedCampaign.total_sent + sent,
        status: 'active',
      });
    }

    return { sent, failed };
  },

  async handleReply(
    recipientId: string,
    replyText: string
  ): Promise<{ booked: boolean; optedOut: boolean }> {
    const recipient = await this.getRecipientById(recipientId);
    if (!recipient) throw new Error('Recipient not found');

    const lower = replyText.trim().toLowerCase();

    if (lower === 'stop' || lower === 'unsubscribe' || lower === 'opt out' || lower === 'cancel') {
      await this.updateRecipient(recipientId, {
        status: 'opted_out',
        replied_at: new Date().toISOString(),
      });
      await this.incrementCampaignMetric(recipient.campaign_id, 'opted_out');
      return { booked: false, optedOut: true };
    }

    if (lower === 'yes' || lower === 'y' || lower === 'book' || lower.includes('schedule') || lower.includes('appointment')) {
      await this.updateRecipient(recipientId, {
        status: 'replied_positive',
        replied_at: new Date().toISOString(),
      });
      await this.incrementCampaignMetric(recipient.campaign_id, 'replied');
      return { booked: false, optedOut: false };
    }

    await this.updateRecipient(recipientId, {
      status: 'replied_negative',
      replied_at: new Date().toISOString(),
    });
    await this.incrementCampaignMetric(recipient.campaign_id, 'replied');
    return { booked: false, optedOut: false };
  },

  async markBooked(recipientId: string, appointmentDate: string): Promise<void> {
    await this.updateRecipient(recipientId, {
      status: 'booked',
      booked_appointment_date: appointmentDate,
    });
    await this.incrementCampaignMetric(recipientId, 'booked');
  },

  async incrementCampaignMetric(
    campaignId: string,
    metric: 'sent' | 'replied' | 'booked' | 'opted_out'
  ): Promise<void> {
    const campaign = await this.getCampaignById(campaignId);
    if (!campaign) return;
    const updates: Partial<VerticalOutreachCampaign> = {};
    const fieldMap = {
      sent: 'total_sent',
      replied: 'total_replied',
      booked: 'total_booked',
      opted_out: 'total_opted_out',
    } as const;
    const field = fieldMap[metric];
    (updates as Record<string, number>)[field] = (campaign as unknown as Record<string, number>)[field] + 1;
    await this.updateCampaign(campaignId, updates);
  },

  async getCampaignFunnel(campaignId: string): Promise<{
    imported: number;
    sent: number;
    replied: number;
    booked: number;
    optedOut: number;
    replyRate: number;
    bookingRate: number;
    optOutRate: number;
  }> {
    const campaign = await this.getCampaignById(campaignId);
    if (!campaign) {
      return { imported: 0, sent: 0, replied: 0, booked: 0, optedOut: 0, replyRate: 0, bookingRate: 0, optOutRate: 0 };
    }
    const imported = campaign.total_imported;
    const sent = campaign.total_sent;
    const replied = campaign.total_replied;
    const booked = campaign.total_booked;
    const optedOut = campaign.total_opted_out;
    return {
      imported,
      sent,
      replied,
      booked,
      optedOut,
      replyRate: sent > 0 ? Math.round((replied / sent) * 100) : 0,
      bookingRate: sent > 0 ? Math.round((booked / sent) * 100) : 0,
      optOutRate: sent > 0 ? Math.round((optedOut / sent) * 100) : 0,
    };
  },

  async pauseCampaign(campaignId: string): Promise<void> {
    await this.updateCampaign(campaignId, { status: 'paused' });
  },

  async completeCampaign(campaignId: string): Promise<void> {
    await this.updateCampaign(campaignId, { status: 'completed' });
  },

  monthsSince(dateStr: string): number {
    const lastVisit = new Date(dateStr);
    const now = new Date();
    return Math.round(
      (now.getTime() - lastVisit.getTime()) / (1000 * 60 * 60 * 24 * 30)
    );
  },
};

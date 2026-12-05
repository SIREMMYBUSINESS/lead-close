import { supabase, Campaign } from '../lib/supabaseClient';

export interface CreateCampaignData {
  campaign_name: string;
  channel: string;
  audience_size: number;
  start_date: string;
  notes?: string;
  status?: string;
  leads?: number;
  sent?: number;
  opened?: number;
  replied?: number;
  open_rate?: number;
  reply_rate?: number;
}

export interface UpdateCampaignData extends Partial<CreateCampaignData> {
  id: string;
}

export const campaignService = {
  async getAllCampaigns(): Promise<Campaign[]> {
    const { data, error } = await supabase
      .from('campaigns')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching campaigns:', error);
      throw error;
    }

    return data || [];
  },

  async getCampaignById(id: string): Promise<Campaign | null> {
    const { data, error } = await supabase
      .from('campaigns')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      console.error('Error fetching campaign:', error);
      throw error;
    }

    return data;
  },

  async getCampaignsByStatus(status: string): Promise<Campaign[]> {
    const { data, error } = await supabase
      .from('campaigns')
      .select('*')
      .eq('status', status)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching campaigns by status:', error);
      throw error;
    }

    return data || [];
  },

  async getCampaignsByChannel(channel: string): Promise<Campaign[]> {
    const { data, error } = await supabase
      .from('campaigns')
      .select('*')
      .eq('channel', channel)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching campaigns by channel:', error);
      throw error;
    }

    return data || [];
  },

  async createCampaign(campaignData: CreateCampaignData): Promise<Campaign> {
    const { data: { user } } = await supabase.auth.getUser();

    const { data, error } = await supabase
      .from('campaigns')
      .insert([{ ...campaignData, user_id: user?.id }])
      .select()
      .single();

    if (error) {
      console.error('Error creating campaign:', error);
      throw error;
    }

    return data;
  },

  async updateCampaign(updateData: UpdateCampaignData): Promise<Campaign> {
    const { id, ...updates } = updateData;

    const { data, error } = await supabase
      .from('campaigns')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Error updating campaign:', error);
      throw error;
    }

    return data;
  },

  async deleteCampaign(id: string): Promise<void> {
    const { error } = await supabase
      .from('campaigns')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting campaign:', error);
      throw error;
    }
  },

  async updateCampaignMetrics(
    id: string,
    metrics: {
      sent?: number;
      opened?: number;
      replied?: number;
    }
  ): Promise<Campaign> {
    const campaign = await this.getCampaignById(id);
    if (!campaign) {
      throw new Error('Campaign not found');
    }

    const sent = metrics.sent ?? campaign.sent;
    const opened = metrics.opened ?? campaign.opened;
    const replied = metrics.replied ?? campaign.replied;

    const open_rate = sent > 0 ? (opened / sent) * 100 : 0;
    const reply_rate = sent > 0 ? (replied / sent) * 100 : 0;

    return this.updateCampaign({
      id,
      sent,
      opened,
      replied,
      open_rate: Number(open_rate.toFixed(1)),
      reply_rate: Number(reply_rate.toFixed(1))
    });
  },

  async getCampaignMetrics() {
    const campaigns = await this.getAllCampaigns();

    const totalCampaigns = campaigns.length;
    const activeCampaigns = campaigns.filter(c => c.status === 'active').length;
    const totalAudience = campaigns.reduce((sum, c) => sum + c.audience_size, 0);
    const totalSent = campaigns.reduce((sum, c) => sum + c.sent, 0);
    const totalOpened = campaigns.reduce((sum, c) => sum + c.opened, 0);
    const totalReplied = campaigns.reduce((sum, c) => sum + c.replied, 0);

    const avgOpenRate = totalSent > 0 ? (totalOpened / totalSent) * 100 : 0;
    const avgReplyRate = totalSent > 0 ? (totalReplied / totalSent) * 100 : 0;

    const channelGroups = campaigns.reduce((acc, campaign) => {
      acc[campaign.channel] = (acc[campaign.channel] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return {
      totalCampaigns,
      activeCampaigns,
      totalAudience,
      totalSent,
      totalOpened,
      totalReplied,
      avgOpenRate: Number(avgOpenRate.toFixed(1)),
      avgReplyRate: Number(avgReplyRate.toFixed(1)),
      campaignsByChannel: channelGroups
    };
  }
};

import { supabase } from '../lib/supabaseClient';

export interface UserSettings {
  id: string;
  user_id: string;
  auto_deal_negotiation: boolean;
  lead_scoring_enabled: boolean;
  outreach_personalization_enabled: boolean;
  follow_up_automation_enabled: boolean;
  predictive_analytics_enabled: boolean;
  created_at: string;
  updated_at: string;
}

export const settingsService = {
  async getUserSettings(): Promise<UserSettings | null> {
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return null;
    }

    const { data, error } = await supabase
      .from('user_settings')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle();

    if (error) {
      console.error('Error fetching user settings:', error);
      return null;
    }

    if (!data) {
      return await settingsService.createDefaultSettings();
    }

    return data;
  },

  async createDefaultSettings(): Promise<UserSettings | null> {
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return null;
    }

    const { data, error } = await supabase
      .from('user_settings')
      .insert({
        user_id: user.id,
        auto_deal_negotiation: false,
        lead_scoring_enabled: true,
        outreach_personalization_enabled: true,
        follow_up_automation_enabled: true,
        predictive_analytics_enabled: true,
      })
      .select()
      .maybeSingle();

    if (error) {
      console.error('Error creating default settings:', error);
      return null;
    }

    return data;
  },

  async updateSettings(updates: Partial<UserSettings>): Promise<UserSettings | null> {
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return null;
    }

    const { data, error } = await supabase
      .from('user_settings')
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', user.id)
      .select()
      .maybeSingle();

    if (error) {
      console.error('Error updating settings:', error);
      return null;
    }

    return data;
  },

  async toggleAutoDealNegotiation(enabled: boolean): Promise<UserSettings | null> {
    return settingsService.updateSettings({ auto_deal_negotiation: enabled });
  },

  async toggleLeadScoring(enabled: boolean): Promise<UserSettings | null> {
    return settingsService.updateSettings({ lead_scoring_enabled: enabled });
  },

  async toggleOutreachPersonalization(enabled: boolean): Promise<UserSettings | null> {
    return settingsService.updateSettings({ outreach_personalization_enabled: enabled });
  },

  async toggleFollowUpAutomation(enabled: boolean): Promise<UserSettings | null> {
    return settingsService.updateSettings({ follow_up_automation_enabled: enabled });
  },

  async togglePredictiveAnalytics(enabled: boolean): Promise<UserSettings | null> {
    return settingsService.updateSettings({ predictive_analytics_enabled: enabled });
  },
};

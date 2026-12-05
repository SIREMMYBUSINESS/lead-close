/**
 * Automation Rules Service
 * CRUD for automation rules that drive trigger-action workflows
 */

import { supabase } from '../lib/supabaseClient';

export type TriggerType = 'lead_created' | 'lead_score_changed' | 'email_opened' | 'email_clicked' | 'email_replied' | 'deal_stage_changed' | 'time_delay' | 'manual';
export type ActionType = 'send_email' | 'add_to_campaign' | 'update_lead_score' | 'notify_user' | 'create_task' | 'webhook';

export interface AutomationRule {
  id: string;
  user_id: string;
  name: string;
  description: string;
  trigger_type: TriggerType;
  trigger_config: Record<string, unknown>;
  action_type: ActionType;
  action_config: Record<string, unknown>;
  is_active: boolean;
  priority: number;
  execution_count: number;
  last_executed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateRuleData {
  name: string;
  description?: string;
  trigger_type: TriggerType;
  trigger_config: Record<string, unknown>;
  action_type: ActionType;
  action_config: Record<string, unknown>;
  is_active?: boolean;
  priority?: number;
}

export const automationRulesService = {
  async getAllRules(): Promise<AutomationRule[]> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const { data, error } = await supabase
      .from('automation_rules')
      .select('*')
      .eq('user_id', user.id)
      .order('priority', { ascending: false });

    if (error) {
      console.error('Error fetching automation rules:', error);
      return [];
    }

    return data || [];
  },

  async getActiveRules(): Promise<AutomationRule[]> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const { data, error } = await supabase
      .from('automation_rules')
      .select('*')
      .eq('user_id', user.id)
      .eq('is_active', true)
      .order('priority', { ascending: false });

    if (error) {
      console.error('Error fetching active rules:', error);
      return [];
    }

    return data || [];
  },

  async createRule(ruleData: CreateRuleData): Promise<AutomationRule | null> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    const { data, error } = await supabase
      .from('automation_rules')
      .insert({
        user_id: user.id,
        name: ruleData.name,
        description: ruleData.description || '',
        trigger_type: ruleData.trigger_type,
        trigger_config: ruleData.trigger_config,
        action_type: ruleData.action_type,
        action_config: ruleData.action_config,
        is_active: ruleData.is_active ?? true,
        priority: ruleData.priority ?? 0,
      })
      .select()
      .maybeSingle();

    if (error) {
      console.error('Error creating automation rule:', error);
      return null;
    }

    return data;
  },

  async updateRule(id: string, updates: Partial<AutomationRule>): Promise<AutomationRule | null> {
    const { data, error } = await supabase
      .from('automation_rules')
      .update(updates)
      .eq('id', id)
      .select()
      .maybeSingle();

    if (error) {
      console.error('Error updating automation rule:', error);
      return null;
    }

    return data;
  },

  async toggleRule(id: string, isActive: boolean): Promise<AutomationRule | null> {
    return this.updateRule(id, { is_active: isActive } as Partial<AutomationRule>);
  },

  async deleteRule(id: string): Promise<boolean> {
    const { error } = await supabase
      .from('automation_rules')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting automation rule:', error);
      return false;
    }

    return true;
  },

  async incrementExecutionCount(id: string): Promise<void> {
    const { data: rule } = await supabase
      .from('automation_rules')
      .select('execution_count')
      .eq('id', id)
      .maybeSingle();

    if (rule) {
      await supabase
        .from('automation_rules')
        .update({
          execution_count: (rule.execution_count || 0) + 1,
          last_executed_at: new Date().toISOString(),
        })
        .eq('id', id);
    }
  },
};

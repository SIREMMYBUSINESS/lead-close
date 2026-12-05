import { supabase } from '../lib/supabaseClient';
import {
  VerticalTemplate,
  VerticalConfig,
  IntakeQuestion,
  BusinessHours,
  AppointmentDurations,
  MessageTemplates,
  EscalationRule,
  StaffMember,
  ProviderConfig,
  HealthCheckStatus,
  HealthCheckEntry,
} from '../lib/supabaseClient';

export interface CreateVerticalConfigData {
  template_id: string;
  business_name: string;
  business_hours?: BusinessHours;
  intake_questions?: IntakeQuestion[];
  message_templates?: MessageTemplates;
  appointment_durations?: AppointmentDurations;
  escalation_rules?: EscalationRule[];
  staff_members?: StaffMember[];
  provider_config?: ProviderConfig;
}

export interface UpdateVerticalConfigData {
  id: string;
  business_name?: string;
  business_hours?: BusinessHours;
  intake_questions?: IntakeQuestion[];
  message_templates?: MessageTemplates;
  appointment_durations?: AppointmentDurations;
  escalation_rules?: EscalationRule[];
  staff_members?: StaffMember[];
  provider_config?: ProviderConfig;
  health_check_status?: HealthCheckStatus;
  status?: 'draft' | 'live' | 'paused';
}

export const verticalTemplateService = {
  async getAllTemplates(): Promise<VerticalTemplate[]> {
    const { data, error } = await supabase
      .from('vertical_templates')
      .select('*')
      .order('vertical_name');
    if (error) {
      console.error('Error fetching vertical templates:', error);
      throw error;
    }
    return data ?? [];
  },

  async getTemplateById(id: string): Promise<VerticalTemplate | null> {
    const { data, error } = await supabase
      .from('vertical_templates')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (error) {
      console.error('Error fetching vertical template:', error);
      throw error;
    }
    return data;
  },

  async getTemplateByKey(key: string): Promise<VerticalTemplate | null> {
    const { data, error } = await supabase
      .from('vertical_templates')
      .select('*')
      .eq('vertical_key', key)
      .maybeSingle();
    if (error) {
      console.error('Error fetching vertical template by key:', error);
      throw error;
    }
    return data;
  },

  async getUserConfig(): Promise<VerticalConfig | null> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    const { data, error } = await supabase
      .from('vertical_configs')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle();
    if (error) {
      console.error('Error fetching vertical config:', error);
      throw error;
    }
    return data;
  },

  async getConfigById(id: string): Promise<VerticalConfig | null> {
    const { data, error } = await supabase
      .from('vertical_configs')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (error) {
      console.error('Error fetching vertical config by id:', error);
      throw error;
    }
    return data;
  },

  async createConfigFromTemplate(
    templateId: string,
    businessName: string
  ): Promise<VerticalConfig | null> {
    const template = await this.getTemplateById(templateId);
    if (!template) throw new Error('Template not found');

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await supabase
      .from('vertical_configs')
      .insert({
        user_id: user.id,
        template_id: templateId,
        business_name: businessName,
        business_hours: template.business_hours,
        intake_questions: template.intake_questions,
        message_templates: template.message_templates,
        appointment_durations: template.appointment_durations,
        escalation_rules: template.escalation_rules,
        staff_members: [],
        provider_config: {},
        health_check_status: { checks: [], last_run: null, all_passed: false },
        status: 'draft',
      })
      .select()
      .single();
    if (error) {
      console.error('Error creating vertical config:', error);
      throw error;
    }
    return data;
  },

  async updateConfig(updates: UpdateVerticalConfigData): Promise<VerticalConfig | null> {
    const { id, ...fields } = updates;
    const { data, error } = await supabase
      .from('vertical_configs')
      .update({ ...fields, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .maybeSingle();
    if (error) {
      console.error('Error updating vertical config:', error);
      throw error;
    }
    return data;
  },

  async deleteConfig(id: string): Promise<void> {
    const { error } = await supabase
      .from('vertical_configs')
      .delete()
      .eq('id', id);
    if (error) {
      console.error('Error deleting vertical config:', error);
      throw error;
    }
  },

  async runHealthCheck(configId: string): Promise<HealthCheckStatus> {
    const config = await this.getConfigById(configId);
    if (!config) throw new Error('Config not found');

    const checks: HealthCheckEntry[] = [];

    checks.push({
      name: 'Business Name',
      passed: config.business_name.trim().length > 0,
      message: config.business_name.trim()
        ? 'Business name is set'
        : 'Business name is required',
    });

    checks.push({
      name: 'Business Hours',
      passed: Object.keys(config.business_hours).length > 0,
      message: Object.keys(config.business_hours).length > 0
        ? 'Business hours are configured'
        : 'At least one day of business hours is required',
    });

    checks.push({
      name: 'Intake Questions',
      passed: config.intake_questions.length >= 3,
      message: config.intake_questions.length >= 3
        ? `${config.intake_questions.length} intake questions configured`
        : 'At least 3 intake questions are required',
    });

    checks.push({
      name: 'Message Templates',
      passed: !!config.message_templates.greeting && !!config.message_templates.confirmation,
      message: config.message_templates.greeting && config.message_templates.confirmation
        ? 'Greeting and confirmation templates are set'
        : 'Greeting and confirmation message templates are required',
    });

    checks.push({
      name: 'Appointment Durations',
      passed: Object.keys(config.appointment_durations).length > 0,
      message: Object.keys(config.appointment_durations).length > 0
        ? `${Object.keys(config.appointment_durations).length} service types configured`
        : 'At least one appointment duration is required',
    });

    checks.push({
      name: 'Staff Members',
      passed: config.staff_members.length >= 1,
      message: config.staff_members.length >= 1
        ? `${config.staff_members.length} staff member(s) added`
        : 'At least one staff member is required for escalation',
    });

    checks.push({
      name: 'Twilio Connection',
      passed: !!config.provider_config.twilio?.connected,
      message: config.provider_config.twilio?.connected
        ? 'Twilio is connected'
        : 'Twilio is not connected — SMS intake will not work',
    });

    checks.push({
      name: 'Google Calendar',
      passed: !!config.provider_config.google_calendar?.connected,
      message: config.provider_config.google_calendar?.connected
        ? 'Google Calendar is connected'
        : 'Google Calendar is not connected — slot proposals will be limited',
    });

    checks.push({
      name: 'Escalation Rules',
      passed: config.escalation_rules.length >= 1,
      message: config.escalation_rules.length >= 1
        ? `${config.escalation_rules.length} escalation rule(s) configured`
        : 'At least one escalation rule is recommended',
    });

    const allPassed = checks.every((c) => c.passed);
    const status: HealthCheckStatus = {
      checks,
      last_run: new Date().toISOString(),
      all_passed: allPassed,
    };

    await this.updateConfig({ id: configId, health_check_status: status });
    return status;
  },

  async goLive(configId: string): Promise<VerticalConfig | null> {
    const healthStatus = await this.runHealthCheck(configId);
    if (!healthStatus.all_passed) {
      const failed = healthStatus.checks.filter((c) => !c.passed).map((c) => c.name);
      throw new Error(`Health check failed: ${failed.join(', ')}`);
    }
    return this.updateConfig({ id: configId, status: 'live' });
  },

  async pauseConfig(configId: string): Promise<VerticalConfig | null> {
    return this.updateConfig({ id: configId, status: 'paused' });
  },

  renderTemplate(
    template: string,
    variables: Record<string, string | number>
  ): string {
    let rendered = template;
    for (const [key, value] of Object.entries(variables)) {
      rendered = rendered.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), String(value));
    }
    return rendered;
  },
};

// src/supabaseClient.ts
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
});

export interface Campaign {
  id: string;
  user_id: string | null;
  campaign_name: string;
  channel: string;
  audience_size: number;
  start_date: string;
  notes: string;
  status: string;
  leads: number;
  sent: number;
  opened: number;
  replied: number;
  open_rate: number;
  reply_rate: number;
  created_at: string;
  updated_at: string;
}

export interface Deal {
  id: string;
  user_id: string | null;
  deal_name: string;
  deal_value: number;
  stage: string;
  close_date: string;
  probability: number;
  company: string;
  contact: string;
  owner: string;
  ai_managed: boolean;
  created_at: string;
  updated_at: string;
}

export interface DealNegotiationPoint {
  id: string;
  deal_id: string;
  user_id: string | null;
  point_name: string;
  status: 'pending' | 'negotiating' | 'agreed';
  ai_suggestion: string | null;
  created_at: string;
  updated_at: string;
}

export interface DealActivity {
  id: string;
  deal_id: string;
  user_id: string | null;
  action: string;
  actor: string;
  metadata: Record<string, any>;
  created_at: string;
}

export interface NegotiationStrategy {
  id: string;
  deal_id: string;
  user_id: string | null;
  strategy_type: string;
  strategy_data: Record<string, any>;
  status: string;
  confidence_score: number;
  applied_at: string;
  result_data: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface EmailTemplate {
  id: string;
  name: string;
  subject: string;
  body: string;
  category: string;
  open_rate: number;
  reply_rate: number;
  ai_optimized: boolean;
  user_id: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface IntakeQuestion {
  id: string;
  label: string;
  type: 'text' | 'choice';
  required: boolean;
  options?: string[];
}

export interface BusinessHoursEntry {
  open: string | null;
  close: string | null;
}

export type BusinessHours = Record<string, BusinessHoursEntry>;

export type AppointmentDurations = Record<string, number>;

export type MessageTemplates = Record<string, string>;

export interface EscalationRule {
  condition: string;
  action: string;
  threshold: string;
  description: string;
}

export interface SuccessMetric {
  target: number;
  unit: string;
  description: string;
}

export type SuccessMetrics = Record<string, SuccessMetric>;

export interface VerticalTemplate {
  id: string;
  vertical_key: string;
  vertical_name: string;
  description: string;
  intake_questions: IntakeQuestion[];
  business_hours: BusinessHours;
  appointment_durations: AppointmentDurations;
  message_templates: MessageTemplates;
  escalation_rules: EscalationRule[];
  success_metrics: SuccessMetrics;
  is_system: boolean;
  created_at: string;
  updated_at: string;
}

export interface StaffMember {
  name: string;
  role: string;
  phone: string;
  email: string;
}

export interface ProviderConfig {
  twilio?: { connected: boolean; from_number?: string };
  google_calendar?: { connected: boolean; calendar_id?: string };
  crm?: { connected: boolean; provider?: string };
}

export interface HealthCheckEntry {
  name: string;
  passed: boolean;
  message: string;
}

export interface HealthCheckStatus {
  checks: HealthCheckEntry[];
  last_run: string | null;
  all_passed: boolean;
}

export interface VerticalConfig {
  id: string;
  user_id: string;
  template_id: string | null;
  business_name: string;
  business_hours: BusinessHours;
  intake_questions: IntakeQuestion[];
  message_templates: MessageTemplates;
  appointment_durations: AppointmentDurations;
  escalation_rules: EscalationRule[];
  staff_members: StaffMember[];
  provider_config: ProviderConfig;
  health_check_status: HealthCheckStatus;
  status: 'draft' | 'live' | 'paused';
  created_at: string;
  updated_at: string;
}

export interface IntakeSession {
  id: string;
  config_id: string;
  user_id: string;
  patient_name: string;
  patient_phone: string;
  patient_email: string;
  service_type: string;
  insurance_info: string;
  answers: Record<string, string>;
  current_question_index: number;
  proposed_slots: string[];
  confirmed_slot: string | null;
  status: 'in_progress' | 'awaiting_slot_selection' | 'confirmed' | 'escalated' | 'cancelled';
  channel: 'sms' | 'chat' | 'phone';
  created_at: string;
  updated_at: string;
}

export interface VerticalOutreachCampaign {
  id: string;
  config_id: string;
  user_id: string;
  campaign_name: string;
  overdue_threshold_months: number;
  channel: 'sms' | 'email';
  total_imported: number;
  total_sent: number;
  total_replied: number;
  total_booked: number;
  total_opted_out: number;
  status: 'draft' | 'active' | 'completed' | 'paused';
  created_at: string;
  updated_at: string;
}

export interface VerticalOutreachRecipient {
  id: string;
  campaign_id: string;
  user_id: string;
  patient_name: string;
  patient_phone: string;
  patient_email: string;
  last_visit_date: string | null;
  status: 'pending' | 'sent' | 'replied_positive' | 'replied_negative' | 'booked' | 'opted_out' | 'failed';
  sent_at: string | null;
  replied_at: string | null;
  booked_appointment_date: string | null;
  created_at: string;
  updated_at: string;
}

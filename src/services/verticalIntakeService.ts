import { supabase } from '../lib/supabaseClient';
import {
  VerticalConfig,
  IntakeSession,
  IntakeQuestion,
  BusinessHours,
  AppointmentDurations,
} from '../lib/supabaseClient';
import { verticalTemplateService } from './verticalTemplateService';

export interface CreateIntakeSessionData {
  config_id: string;
  channel: 'sms' | 'chat' | 'phone';
  patient_phone?: string;
}

export interface IntakeStep {
  question: IntakeQuestion;
  message: string;
  isComplete: boolean;
  proposedSlots?: string[];
  sessionId: string;
}

export interface SlotProposal {
  datetime: string;
  label: string;
}

export const verticalIntakeService = {
  async startSession(data: CreateIntakeSessionData): Promise<IntakeSession | null> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data: session, error } = await supabase
      .from('intake_sessions')
      .insert({
        config_id: data.config_id,
        user_id: user.id,
        channel: data.channel,
        patient_phone: data.patient_phone || '',
        answers: {},
        current_question_index: 0,
        proposed_slots: [],
        status: 'in_progress',
      })
      .select()
      .single();
    if (error) {
      console.error('Error creating intake session:', error);
      throw error;
    }
    return session;
  },

  async getSessionById(id: string): Promise<IntakeSession | null> {
    const { data, error } = await supabase
      .from('intake_sessions')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (error) {
      console.error('Error fetching intake session:', error);
      throw error;
    }
    return data;
  },

  async getSessionsByConfig(configId: string): Promise<IntakeSession[]> {
    const { data, error } = await supabase
      .from('intake_sessions')
      .select('*')
      .eq('config_id', configId)
      .order('created_at', { ascending: false });
    if (error) {
      console.error('Error fetching intake sessions:', error);
      throw error;
    }
    return data ?? [];
  },

  async getConfigForSession(session: IntakeSession): Promise<VerticalConfig | null> {
    const { data, error } = await supabase
      .from('vertical_configs')
      .select('*')
      .eq('id', session.config_id)
      .maybeSingle();
    if (error) {
      console.error('Error fetching config for session:', error);
      throw error;
    }
    return data;
  },

  checkEscalation(
    answer: string,
    questions: IntakeQuestion[],
    config: VerticalConfig
  ): boolean {
    const lower = answer.toLowerCase();
    const emergencyKeywords = ['emergency', 'pain', 'urgent', 'bleeding', 'swollen', 'broken'];
    if (emergencyKeywords.some((kw) => lower.includes(kw))) {
      return true;
    }
    const maxQuestionsRule = config.escalation_rules.find(
      (r) => r.condition === 'max_questions_exceeded'
    );
    if (maxQuestionsRule && questions.length > 8) {
      return true;
    }
    return false;
  },

  async processAnswer(sessionId: string, answer: string): Promise<IntakeStep> {
    const session = await this.getSessionById(sessionId);
    if (!session) throw new Error('Session not found');
    if (session.status !== 'in_progress' && session.status !== 'awaiting_slot_selection') {
      throw new Error(`Session is ${session.status}, cannot process answer`);
    }

    const config = await this.getConfigForSession(session);
    if (!config) throw new Error('Config not found for session');

    if (session.status === 'awaiting_slot_selection') {
      return this.handleSlotSelection(session, config, answer);
    }

    const questions = config.intake_questions;
    const currentQuestion = questions[session.current_question_index];
    if (!currentQuestion) {
      return {
        question: questions[0],
        message: 'Intake complete',
        isComplete: true,
        sessionId,
      };
    }

    if (this.checkEscalation(answer, questions, config)) {
      await this.updateSession(sessionId, {
        status: 'escalated',
        answers: { ...session.answers, [currentQuestion.id]: answer },
      });
      return {
        question: currentQuestion,
        message: 'I understand this may be urgent. Let me connect you with our staff right away. A team member will reach out to you shortly.',
        isComplete: true,
        sessionId,
      };
    }

    const updatedAnswers = { ...session.answers, [currentQuestion.id]: answer };
    const nextIndex = session.current_question_index + 1;

    if (currentQuestion.id === 'name') {
      updatedAnswers.name = answer;
    }

    if (nextIndex >= questions.length) {
      const slotMessage = await this.proposeSlots(session, config, updatedAnswers);
      await this.updateSession(sessionId, {
        answers: updatedAnswers,
        current_question_index: nextIndex,
        status: 'awaiting_slot_selection',
      });
      return {
        question: currentQuestion,
        message: slotMessage.message,
        isComplete: false,
        proposedSlots: slotMessage.slots,
        sessionId,
      };
    }

    const nextQuestion = questions[nextIndex];
    await this.updateSession(sessionId, {
      answers: updatedAnswers,
      current_question_index: nextIndex,
    });

    return {
      question: nextQuestion,
      message: nextQuestion.label,
      isComplete: false,
      sessionId,
    };
  },

  async proposeSlots(
    session: IntakeSession,
    config: VerticalConfig,
    answers: Record<string, string>
  ): Promise<{ message: string; slots: string[] }> {
    const slots = this.generateAvailableSlots(config.business_hours, config.appointment_durations, answers.service_type);
    const slotsLabel = slots.slice(0, 3).map((s, i) => `Option ${i + 1}: ${s}`).join(', ');
    const message = verticalTemplateService.renderTemplate(
      config.message_templates.propose_slots || 'I have the following openings: {{slots}}. Which works best?',
      {
        business_name: config.business_name,
        patient_name: answers.name || session.patient_name || 'there',
        service_type: answers.service_type || 'appointment',
        slots: slotsLabel,
      }
    );
    return { message, slots };
  },

  generateAvailableSlots(
    businessHours: BusinessHours,
    durations: AppointmentDurations,
    serviceType?: string
  ): string[] {
    const slots: string[] = [];
    const duration = (serviceType && durations[serviceType]) || 30;
    const now = new Date();
    const daysOfWeek = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

    for (let dayOffset = 1; dayOffset <= 14 && slots.length < 6; dayOffset++) {
      const date = new Date(now);
      date.setDate(now.getDate() + dayOffset);
      const dayKey = daysOfWeek[date.getDay()];
      const hours = businessHours[dayKey];

      if (!hours || !hours.open || !hours.close) continue;

      const [openH, openM] = hours.open.split(':').map(Number);
      const [closeH, closeM] = hours.close.split(':').map(Number);

      let cursor = new Date(date);
      cursor.setHours(openH, openM, 0, 0);
      const closeTime = new Date(date);
      closeTime.setHours(closeH, closeM, 0, 0);

      while (cursor < closeTime && slots.length < 6) {
        const slotEnd = new Date(cursor);
        slotEnd.setMinutes(cursor.getMinutes() + duration);
        if (slotEnd <= closeTime) {
          slots.push(cursor.toISOString());
        }
        cursor.setMinutes(cursor.getMinutes() + duration + 15);
      }
    }

    return slots;
  },

  formatSlotLabel(isoString: string): string {
    const d = new Date(isoString);
    return d.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  },

  async handleSlotSelection(
    session: IntakeSession,
    config: VerticalConfig,
    answer: string
  ): Promise<IntakeStep> {
    const slots = session.proposed_slots || [];
    const selection = parseInt(answer.trim(), 10) - 1;

    if (isNaN(selection) || selection < 0 || selection >= slots.length) {
      return {
        question: { id: 'slot', label: '', type: 'text', required: true },
        message: `Please reply with a number between 1 and ${slots.length} to select a slot.`,
        isComplete: false,
        sessionId: session.id,
      };
    }

    const confirmedSlot = slots[selection];
    const serviceType = session.answers.service_type || 'appointment';
    const patientName = session.answers.name || session.patient_name || 'there';

    await this.updateSession(session.id, {
      status: 'confirmed',
      confirmed_slot: confirmedSlot,
      service_type: serviceType,
      patient_name: patientName,
      patient_email: session.answers.email || session.patient_email,
      insurance_info: session.answers.insurance_provider || session.answers.insurance || '',
    });

    const message = verticalTemplateService.renderTemplate(
      config.message_templates.confirmation || 'Your appointment is confirmed for {{confirmed_slot}}.',
      {
        business_name: config.business_name,
        patient_name: patientName,
        service_type: serviceType,
        confirmed_slot: this.formatSlotLabel(confirmedSlot),
      }
    );

    return {
      question: { id: 'done', label: '', type: 'text', required: false },
      message,
      isComplete: true,
      sessionId: session.id,
    };
  },

  async updateSession(
    sessionId: string,
    updates: Partial<IntakeSession>
  ): Promise<void> {
    const { error } = await supabase
      .from('intake_sessions')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', sessionId);
    if (error) {
      console.error('Error updating intake session:', error);
      throw error;
    }
  },

  async cancelSession(sessionId: string): Promise<void> {
    await this.updateSession(sessionId, { status: 'cancelled' });
  },

  async getGreetingMessage(config: VerticalConfig): Promise<string> {
    const greeting = config.message_templates.greeting || 'Hello! How can I help you today?';
    return verticalTemplateService.renderTemplate(greeting, {
      business_name: config.business_name,
    });
  },

  async getFirstQuestion(config: VerticalConfig): Promise<IntakeStep> {
    const session = await this.startSession({
      config_id: config.id,
      channel: 'sms',
    });
    if (!session) throw new Error('Failed to start intake session');

    const firstQuestion = config.intake_questions[0];
    return {
      question: firstQuestion,
      message: firstQuestion.label,
      isComplete: false,
      sessionId: session.id,
    };
  },

  async getIntakeMetrics(configId: string): Promise<{
    total: number;
    confirmed: number;
    escalated: number;
    inProgress: number;
    cancelled: number;
    bookingRate: number;
  }> {
    const sessions = await this.getSessionsByConfig(configId);
    const total = sessions.length;
    const confirmed = sessions.filter((s) => s.status === 'confirmed').length;
    const escalated = sessions.filter((s) => s.status === 'escalated').length;
    const inProgress = sessions.filter((s) => s.status === 'in_progress' || s.status === 'awaiting_slot_selection').length;
    const cancelled = sessions.filter((s) => s.status === 'cancelled').length;
    const bookingRate = total > 0 ? Math.round((confirmed / total) * 100) : 0;
    return { total, confirmed, escalated, inProgress, cancelled, bookingRate };
  },
};

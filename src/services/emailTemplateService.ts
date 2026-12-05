import { supabase, EmailTemplate } from '../lib/supabaseClient';

export interface CreateTemplateData {
  name: string;
  subject: string;
  body: string;
  category: string;
  ai_optimized?: boolean;
}

export const emailTemplateService = {
  async getAllTemplates(): Promise<EmailTemplate[]> {
    const { data, error } = await supabase
      .from('email_templates')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching templates:', error);
      throw error;
    }

    return data || [];
  },

  async getTemplateById(id: string): Promise<EmailTemplate | null> {
    const { data, error } = await supabase
      .from('email_templates')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      console.error('Error fetching template:', error);
      throw error;
    }

    return data;
  },

  async getTemplatesByCategory(category: string): Promise<EmailTemplate[]> {
    const { data, error } = await supabase
      .from('email_templates')
      .select('*')
      .eq('category', category)
      .eq('is_active', true)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching templates by category:', error);
      throw error;
    }

    return data || [];
  },

  async createTemplate(templateData: CreateTemplateData): Promise<EmailTemplate> {
    const { data: userData } = await supabase.auth.getUser();

    const { data, error } = await supabase
      .from('email_templates')
      .insert([{
        ...templateData,
        user_id: userData.user?.id,
        open_rate: 0,
        reply_rate: 0,
        ai_optimized: templateData.ai_optimized ?? false
      }])
      .select()
      .single();

    if (error) {
      console.error('Error creating template:', error);
      throw error;
    }

    return data;
  },

  async updateTemplate(id: string, updates: Partial<CreateTemplateData>): Promise<EmailTemplate> {
    const { data, error } = await supabase
      .from('email_templates')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Error updating template:', error);
      throw error;
    }

    return data;
  },

  async deleteTemplate(id: string): Promise<void> {
    const { error } = await supabase
      .from('email_templates')
      .update({ is_active: false })
      .eq('id', id);

    if (error) {
      console.error('Error deleting template:', error);
      throw error;
    }
  },

  async updateTemplateMetrics(
    id: string,
    metrics: {
      open_rate?: number;
      reply_rate?: number;
    }
  ): Promise<EmailTemplate> {
    const { data, error } = await supabase
      .from('email_templates')
      .update(metrics)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Error updating template metrics:', error);
      throw error;
    }

    return data;
  }
};

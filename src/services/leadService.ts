/**
 * Lead Service - Real Supabase CRUD
 */

import { supabase } from '../lib/supabaseClient';

export interface Lead {
  id: string;
  user_id?: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  company: string;
  job_title?: string;
  industry?: string;
  company_size?: string;
  location?: string;
  website?: string;
  source: string;
  status: 'hot' | 'warm' | 'medium' | 'cold' | 'new';
  score: number;
  engagement: number;
  deal_probability: number;
  annual_revenue?: string;
  enriched: boolean;
  ai_engaged: boolean;
  last_activity: string;
  next_action: string;
  tags: string[];
  pain_points: string[];
  linkedin_url?: string;
  notes?: string;
  crm_id?: string;
  crm_type?: string;
  created_at?: string;
  updated_at?: string;
  // Computed display helpers
  name?: string;
  avatar?: string;
}

export interface CreateLeadData {
  first_name: string;
  last_name: string;
  email: string;
  company: string;
  phone?: string;
  job_title?: string;
  industry?: string;
  company_size?: string;
  source?: string;
  notes?: string;
}

export interface LeadFilters {
  status?: string;
  source?: string;
  enriched?: boolean;
  ai_engaged?: boolean;
  search?: string;
  min_score?: number;
}

// Map DB row to Lead type with computed fields
function mapRow(row: Record<string, unknown>): Lead {
  const first = String(row.first_name || '');
  const last = String(row.last_name || '');
  return {
    ...(row as unknown as Lead),
    name: `${first} ${last}`.trim(),
    avatar: `${first[0] || ''}${last[0] || ''}`.toUpperCase(),
    status: (row.status as Lead['status']) || 'new',
    score: Number(row.score) || 0,
    engagement: Number(row.engagement) || 0,
    deal_probability: Number(row.deal_probability) || 0,
    enriched: Boolean(row.enriched),
    ai_engaged: Boolean(row.ai_engaged),
    tags: (row.tags as string[]) || [],
    pain_points: (row.pain_points as string[]) || [],
    last_activity: String(row.last_activity || ''),
    next_action: String(row.next_action || ''),
  };
}

export const leadService = {
  async getLeads(filters?: LeadFilters): Promise<Lead[]> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    let query = supabase
      .from('leads')
      .select('*')
      .eq('user_id', user.id)
      .order('score', { ascending: false })
      .order('created_at', { ascending: false });

    if (filters?.status) query = query.eq('status', filters.status);
    if (filters?.source) query = query.eq('source', filters.source);
    if (filters?.enriched !== undefined) query = query.eq('enriched', filters.enriched);
    if (filters?.ai_engaged !== undefined) query = query.eq('ai_engaged', filters.ai_engaged);
    if (filters?.min_score !== undefined) query = query.gte('score', filters.min_score);
    if (filters?.search) {
      query = query.or(
        `first_name.ilike.%${filters.search}%,last_name.ilike.%${filters.search}%,email.ilike.%${filters.search}%,company.ilike.%${filters.search}%`
      );
    }

    const { data, error } = await query;
    if (error) { console.error('Error fetching leads:', error); return []; }
    return (data || []).map(mapRow);
  },

  async createLead(leadData: CreateLeadData): Promise<Lead | null> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const score = calculateInitialScore(leadData);
    const status = scoreToStatus(score);

    const { data, error } = await supabase
      .from('leads')
      .insert([{
        user_id: user.id,
        first_name: leadData.first_name,
        last_name: leadData.last_name,
        email: leadData.email,
        phone: leadData.phone || '',
        company: leadData.company,
        job_title: leadData.job_title || '',
        industry: leadData.industry || '',
        company_size: leadData.company_size || '',
        source: leadData.source || 'manual',
        notes: leadData.notes || '',
        score,
        status,
        engagement: 0,
        deal_probability: score * 0.4,
        enriched: false,
        ai_engaged: false,
        last_activity: 'Lead created',
        next_action: 'Initial outreach',
        tags: ['New Lead'],
      }])
      .select()
      .single();

    if (error) throw error;
    return data ? mapRow(data as unknown as Record<string, unknown>) : null;
  },

  async updateLead(leadId: string, updates: Partial<Lead>): Promise<Lead | null> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    // Recalculate status if score changes
    if (updates.score !== undefined) {
      updates.status = scoreToStatus(updates.score);
    }

    const { data, error } = await supabase
      .from('leads')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', leadId)
      .eq('user_id', user.id)
      .select()
      .single();

    if (error) throw error;
    return data ? mapRow(data as unknown as Record<string, unknown>) : null;
  },

  async deleteLead(leadId: string): Promise<void> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { error } = await supabase
      .from('leads')
      .delete()
      .eq('id', leadId)
      .eq('user_id', user.id);

    if (error) throw error;
  },

  async updateScore(leadId: string, score: number, features: Record<string, unknown> = {}): Promise<void> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // Get current score for delta
    const { data: current } = await supabase
      .from('leads')
      .select('score')
      .eq('id', leadId)
      .single();

    const previousScore = current?.score || 0;
    const status = scoreToStatus(score);

    // Update lead
    await supabase
      .from('leads')
      .update({ score, status, updated_at: new Date().toISOString() })
      .eq('id', leadId)
      .eq('user_id', user.id);

    // Log score history
    await supabase
      .from('lead_score_history')
      .insert([{
        user_id: user.id,
        lead_id: leadId,
        score,
        previous_score: previousScore,
        features,
        model_version: 'v1',
      }]);
  },

  async markEnriched(leadId: string, enrichmentData: Partial<Lead>): Promise<void> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    await supabase
      .from('leads')
      .update({
        enriched: true,
        ...enrichmentData,
        updated_at: new Date().toISOString(),
      })
      .eq('id', leadId)
      .eq('user_id', user.id);
  },

  async getDashboardKPIs(): Promise<Record<string, number>> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return {};

    const [leadsResult, dealsResult, emailResult] = await Promise.all([
      supabase
        .from('leads')
        .select('id, status, score')
        .eq('user_id', user.id),
      supabase
        .from('deals')
        .select('id, stage, deal_value')
        .eq('user_id', user.id),
      supabase
        .from('campaigns')
        .select('sent, opened, replied, reply_rate, open_rate')
        .eq('user_id', user.id)
        .gt('sent', 0),
    ]);

    const leads = leadsResult.data || [];
    const deals = dealsResult.data || [];
    const campaigns = emailResult.data || [];

    const totalLeads = leads.length;
    const hotLeads = leads.filter(l => l.status === 'hot').length;
    const avgScore = totalLeads > 0 ? leads.reduce((sum, l) => sum + (l.score || 0), 0) / totalLeads : 0;

    const totalPipeline = deals.reduce((sum, d) => sum + (d.deal_value || 0), 0);
    const closedWon = deals.filter(d => d.stage === 'Closed Won');
    const revenueClosed = closedWon.reduce((sum, d) => sum + (d.deal_value || 0), 0);
    const conversionRate = deals.length > 0 ? (closedWon.length / deals.length) * 100 : 0;

    const avgOpenRate = campaigns.length > 0
      ? campaigns.reduce((sum, c) => sum + (c.open_rate || 0), 0) / campaigns.length : 0;
    const avgReplyRate = campaigns.length > 0
      ? campaigns.reduce((sum, c) => sum + (c.reply_rate || 0), 0) / campaigns.length : 0;

    return {
      totalLeads,
      hotLeads,
      avgScore: Math.round(avgScore),
      totalPipeline,
      closedWon: closedWon.length,
      revenueClosed,
      conversionRate: Math.round(conversionRate * 10) / 10,
      totalDeals: deals.length,
      avgOpenRate: Math.round(avgOpenRate * 10) / 10,
      avgReplyRate: Math.round(avgReplyRate * 10) / 10,
    };
  },

  async getLeadsByScoreDistribution(): Promise<Array<{ range: string; count: number; color: string }>> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const { data } = await supabase
      .from('leads')
      .select('score')
      .eq('user_id', user.id);

    if (!data?.length) return [];

    const buckets = [
      { range: '0-24', min: 0, max: 24, color: '#ef4444' },
      { range: '25-49', min: 25, max: 49, color: '#f97316' },
      { range: '50-74', min: 50, max: 74, color: '#eab308' },
      { range: '75-89', min: 75, max: 89, color: '#22c55e' },
      { range: '90-100', min: 90, max: 100, color: '#06b6d4' },
    ];

    return buckets.map(b => ({
      range: b.range,
      count: data.filter(l => l.score >= b.min && l.score <= b.max).length,
      color: b.color,
    }));
  },

  calculateScore: calculateInitialScore,
  scoreToStatus,
};

function calculateInitialScore(data: Partial<CreateLeadData>): number {
  let score = 40;
  const highValueIndustries = ['technology', 'saas', 'finance', 'healthcare'];
  if (data.industry && highValueIndustries.includes(data.industry.toLowerCase())) score += 15;
  const sourceBonuses: Record<string, number> = { referral: 20, website: 12, linkedin: 10, conference: 10, cold_outreach: 3 };
  score += sourceBonuses[data.source?.toLowerCase() || ''] || 0;
  if (data.job_title) {
    const senior = ['vp', 'director', 'head of', 'chief', 'ceo', 'cto', 'president', 'founder', 'owner'];
    if (senior.some(s => data.job_title!.toLowerCase().includes(s))) score += 12;
  }
  if (data.company_size) {
    const large = ['201-1000', '1000+', '201-500', '501-1000'];
    if (large.includes(data.company_size)) score += 8;
  }
  return Math.min(100, score);
}

function scoreToStatus(score: number): Lead['status'] {
  if (score >= 80) return 'hot';
  if (score >= 65) return 'warm';
  if (score >= 45) return 'medium';
  return 'cold';
}

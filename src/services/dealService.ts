import { supabase, Deal, DealNegotiationPoint, DealActivity, NegotiationStrategy } from '../lib/supabaseClient';

export interface CreateDealData {
  deal_name: string;
  deal_value: number;
  stage: string;
  close_date: string;
  probability?: number;
  company?: string;
  contact?: string;
  owner?: string;
  ai_managed?: boolean;
}

export interface UpdateDealData extends Partial<CreateDealData> {
  id: string;
}

export const dealService = {
  async getAllDeals(): Promise<Deal[]> {
    const { data, error } = await supabase
      .from('deals')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching deals:', error);
      throw error;
    }

    return data || [];
  },

  async getDealById(id: string): Promise<Deal | null> {
    const { data, error } = await supabase
      .from('deals')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      console.error('Error fetching deal:', error);
      throw error;
    }

    return data;
  },

  async getDealsByStage(stage: string): Promise<Deal[]> {
    const { data, error } = await supabase
      .from('deals')
      .select('*')
      .eq('stage', stage)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching deals by stage:', error);
      throw error;
    }

    return data || [];
  },

  async createDeal(dealData: CreateDealData): Promise<Deal> {
    const { data: { user } } = await supabase.auth.getUser();

    const { data, error } = await supabase
      .from('deals')
      .insert([{ ...dealData, user_id: user?.id }])
      .select()
      .single();

    if (error) {
      console.error('Error creating deal:', error);
      throw error;
    }

    return data;
  },

  async updateDeal(updateData: UpdateDealData): Promise<Deal> {
    const { id, ...updates } = updateData;

    const { data, error } = await supabase
      .from('deals')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Error updating deal:', error);
      throw error;
    }

    return data;
  },

  async deleteDeal(id: string): Promise<void> {
    const { error } = await supabase
      .from('deals')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting deal:', error);
      throw error;
    }
  },

  async getPipelineMetrics() {
    const deals = await this.getAllDeals();

    const totalValue = deals.reduce((sum, deal) => sum + Number(deal.deal_value), 0);
    const weightedValue = deals.reduce(
      (sum, deal) => sum + (Number(deal.deal_value) * deal.probability) / 100,
      0
    );
    const averageDealSize = deals.length > 0 ? totalValue / deals.length : 0;

    const closedDeals = deals.filter(d => d.stage === 'Closed Won' || d.stage === 'Closed Lost');
    const avgDaysToClose = closedDeals.length > 0
      ? closedDeals.reduce((sum, deal) => {
          const created = new Date(deal.created_at);
          const closed = new Date(deal.close_date);
          const days = Math.max(1, Math.floor((closed.getTime() - created.getTime()) / (1000 * 60 * 60 * 24)));
          return sum + days;
        }, 0) / closedDeals.length
      : 0;

    const stageGroups = deals.reduce((acc, deal) => {
      acc[deal.stage] = (acc[deal.stage] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return {
      totalPipelineValue: totalValue,
      weightedPipeline: weightedValue,
      averageDealSize,
      salesVelocity: Math.round(avgDaysToClose),
      dealsByStage: stageGroups,
      totalDeals: deals.length
    };
  },

  async getNegotiationPoints(dealId: string): Promise<DealNegotiationPoint[]> {
    const { data, error } = await supabase
      .from('deal_negotiation_points')
      .select('*')
      .eq('deal_id', dealId)
      .order('created_at', { ascending: true });

    if (error) {
      console.error('Error fetching negotiation points:', error);
      throw error;
    }

    return data || [];
  },

  async updateNegotiationPoint(pointId: string, updates: Partial<Pick<DealNegotiationPoint, 'status' | 'ai_suggestion'>>): Promise<DealNegotiationPoint> {
    const { data, error } = await supabase
      .from('deal_negotiation_points')
      .update(updates)
      .eq('id', pointId)
      .select()
      .single();

    if (error) {
      console.error('Error updating negotiation point:', error);
      throw error;
    }

    return data;
  },

  async addNegotiationPoint(dealId: string, pointName: string, aiSuggestion?: string): Promise<DealNegotiationPoint> {
    const { data, error } = await supabase
      .from('deal_negotiation_points')
      .insert([{ deal_id: dealId, point_name: pointName, ai_suggestion: aiSuggestion }])
      .select()
      .single();

    if (error) {
      console.error('Error adding negotiation point:', error);
      throw error;
    }

    return data;
  },

  async getDealActivity(dealId: string): Promise<DealActivity[]> {
    const { data, error } = await supabase
      .from('deal_activity')
      .select('*')
      .eq('deal_id', dealId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching deal activity:', error);
      throw error;
    }

    return data || [];
  },

  async logDealActivity(dealId: string, action: string, actor: string = 'AI Agent', metadata?: Record<string, any>): Promise<DealActivity> {
    const { data, error } = await supabase
      .from('deal_activity')
      .insert([{ deal_id: dealId, action, actor, metadata: metadata || {} }])
      .select()
      .single();

    if (error) {
      console.error('Error logging deal activity:', error);
      throw error;
    }

    return data;
  },

  async getStrategiesForDeal(dealId: string): Promise<NegotiationStrategy[]> {
    const { data, error } = await supabase
      .from('negotiation_strategies')
      .select('*')
      .eq('deal_id', dealId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching strategies:', error);
      throw error;
    }

    return data || [];
  },

  async applyStrategy(dealId: string, strategyType: string, confidenceScore: number, strategyData?: Record<string, any>): Promise<NegotiationStrategy> {
    const { data, error } = await supabase
      .from('negotiation_strategies')
      .insert([{
        deal_id: dealId,
        strategy_type: strategyType,
        confidence_score: confidenceScore,
        strategy_data: strategyData || {},
        status: 'applied',
      }])
      .select()
      .single();

    if (error) {
      console.error('Error applying strategy:', error);
      throw error;
    }

    return data;
  },

  async updateDealStage(dealId: string, stage: string): Promise<Deal> {
    const { data, error } = await supabase
      .from('deals')
      .update({ stage })
      .eq('id', dealId)
      .select()
      .single();

    if (error) {
      console.error('Error updating deal stage:', error);
      throw error;
    }

    return data;
  },

  async subscribeToDealActivity(dealId: string, callback: (activity: DealActivity) => void) {
    return supabase
      .channel(`deal_activity_${dealId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'deal_activity',
          filter: `deal_id=eq.${dealId}`,
        },
        (payload) => {
          callback(payload.new as DealActivity);
        }
      )
      .subscribe();
  }
};

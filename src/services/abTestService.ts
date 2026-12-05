/**
 * A/B Test Service
 * CRUD for A/B tests and statistical confidence calculation
 */

import { supabase } from '../lib/supabaseClient';

export type TestType = 'subject_line' | 'send_time' | 'personalization' | 'body_content' | 'from_name';
export type TestStatus = 'draft' | 'running' | 'completed' | 'paused';

export interface ABTest {
  id: string;
  user_id: string;
  campaign_id: string | null;
  name: string;
  test_type: TestType;
  status: TestStatus;
  variant_a: Record<string, unknown>;
  variant_b: Record<string, unknown>;
  variant_a_sends: number;
  variant_b_sends: number;
  variant_a_opens: number;
  variant_b_opens: number;
  variant_a_clicks: number;
  variant_b_clicks: number;
  variant_a_replies: number;
  variant_b_replies: number;
  variant_a_unsubscribes: number;
  variant_b_unsubscribes: number;
  traffic_split: number;
  confidence_level: number;
  winner: string;
  started_at: string | null;
  ended_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateABTestData {
  name: string;
  test_type: TestType;
  campaign_id?: string;
  variant_a: Record<string, unknown>;
  variant_b: Record<string, unknown>;
  traffic_split?: number;
}

function computeConfidence(aSends: number, aOpens: number, bSends: number, bOpens: number): number {
  if (aSends < 10 || bSends < 10) return 0;
  const pA = aOpens / aSends;
  const pB = bOpens / bSends;
  const seA = Math.sqrt((pA * (1 - pA)) / aSends);
  const seB = Math.sqrt((pB * (1 - pB)) / bSends);
  const seDiff = Math.sqrt(seA * seA + seB * seB);
  if (seDiff === 0) return 0;
  const z = Math.abs(pA - pB) / seDiff;
  return Math.min(99.9, z * 33.3);
}

export const abTestService = {
  async getAllTests(): Promise<ABTest[]> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const { data, error } = await supabase
      .from('ab_tests')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching A/B tests:', error);
      return [];
    }

    return data || [];
  },

  async getRunningTests(): Promise<ABTest[]> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const { data, error } = await supabase
      .from('ab_tests')
      .select('*')
      .eq('user_id', user.id)
      .eq('status', 'running');

    if (error) {
      console.error('Error fetching running A/B tests:', error);
      return [];
    }

    return data || [];
  },

  async createTest(testData: CreateABTestData): Promise<ABTest | null> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    const { data, error } = await supabase
      .from('ab_tests')
      .insert({
        user_id: user.id,
        campaign_id: testData.campaign_id || null,
        name: testData.name,
        test_type: testData.test_type,
        variant_a: testData.variant_a,
        variant_b: testData.variant_b,
        traffic_split: testData.traffic_split ?? 50,
        status: 'draft',
      })
      .select()
      .maybeSingle();

    if (error) {
      console.error('Error creating A/B test:', error);
      return null;
    }

    return data;
  },

  async startTest(id: string): Promise<ABTest | null> {
    const { data, error } = await supabase
      .from('ab_tests')
      .update({
        status: 'running',
        started_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .maybeSingle();

    if (error) {
      console.error('Error starting A/B test:', error);
      return null;
    }

    return data;
  },

  async pauseTest(id: string): Promise<ABTest | null> {
    return this.updateTest(id, { status: 'paused' } as Partial<ABTest>);
  },

  async updateTest(id: string, updates: Partial<ABTest>): Promise<ABTest | null> {
    const { data, error } = await supabase
      .from('ab_tests')
      .update(updates)
      .eq('id', id)
      .select()
      .maybeSingle();

    if (error) {
      console.error('Error updating A/B test:', error);
      return null;
    }

    return data;
  },

  async deleteTest(id: string): Promise<boolean> {
    const { error } = await supabase
      .from('ab_tests')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting A/B test:', error);
      return false;
    }

    return true;
  },

  async recordEvent(
    testId: string,
    variant: 'a' | 'b',
    eventType: 'open' | 'click' | 'reply' | 'unsubscribe'
  ): Promise<void> {
    const test = await this.getTestById(testId);
    if (!test) return;

    const field = `variant_${variant}_${eventType}s` as keyof ABTest;
    const currentValue = (test[field] as number) || 0;
    const updates: Record<string, unknown> = { [field]: currentValue + 1 };

    const aSends = test.variant_a_sends;
    const bSends = test.variant_b_sends;
    const aOpens = test.variant_a_opens;
    const bOpens = test.variant_b_opens;

    updates.confidence_level = computeConfidence(aSends, aOpens, bSends, bOpens);

    const pA = aSends > 0 ? aOpens / aSends : 0;
    const pB = bSends > 0 ? bOpens / bSends : 0;

    if (updates.confidence_level as number >= 95) {
      updates.winner = pA > pB ? 'A' : pB > pA ? 'B' : '';
      if (!test.ended_at) {
        updates.status = 'completed';
        updates.ended_at = new Date().toISOString();
      }
    }

    await this.updateTest(testId, updates as Partial<ABTest>);
  },

  async getTestById(id: string): Promise<ABTest | null> {
    const { data, error } = await supabase
      .from('ab_tests')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      console.error('Error fetching A/B test:', error);
      return null;
    }

    return data;
  },
};

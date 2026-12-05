/**
 * Lead Enrichment Service
 * Fetches real company data (website, description, industry, social profiles)
 * via the lead-enrichment edge function, which crawls the company's website.
 */

import { supabase } from '../lib/supabaseClient';

export interface EnrichmentResult {
  leadId: string | number;
  success: boolean;
  enrichedFields: string[];
  confidence: number;
  newData?: {
    industry?: string;
    companySize?: number;
    revenue?: string;
    technology?: string[];
    socialProfiles?: {
      linkedin?: string;
      twitter?: string;
    };
    companyInfo?: {
      description?: string;
      founded?: number;
      headquarters?: string;
      website?: string;
    };
  };
  error?: string;
}

export interface EnrichmentProgress {
  total: number;
  processed: number;
  enriched: number;
  failed: number;
  skipped: number;
  currentLead?: string;
}

interface EdgeEnrichmentResponse {
  found?: boolean;
  website?: string;
  companyInfo?: { description?: string; headquarters?: string; founded?: number };
  industry?: string;
  socialProfiles?: { linkedin?: string; twitter?: string };
  error?: string;
}

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;

async function callEnrichmentFunction(company: string, website?: string): Promise<EdgeEnrichmentResponse> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) {
    throw new Error('Not signed in');
  }

  const response = await fetch(`${supabaseUrl}/functions/v1/lead-enrichment`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${session.access_token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ company, website }),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error(`Enrichment request failed (${response.status})${body ? `: ${body}` : ''}`);
  }

  const data: unknown = await response.json();
  if (!data || typeof data !== 'object') {
    throw new Error('Unexpected enrichment response');
  }
  return data as EdgeEnrichmentResponse;
}

export class LeadEnrichmentService {
  async enrichLead(leadData: {
    id: string | number;
    company?: string;
    website?: string;
    industry?: string;
  }): Promise<EnrichmentResult> {
    const company = leadData.company;
    if (!company) {
      return {
        leadId: leadData.id,
        success: false,
        enrichedFields: [],
        confidence: 0,
        error: 'Company name is required for enrichment',
      };
    }

    try {
      const response = await callEnrichmentFunction(company, leadData.website);

      if (response.error || !response.found) {
        return {
          leadId: leadData.id,
          success: false,
          enrichedFields: [],
          confidence: 0,
          error: response.error || 'Unable to find additional data for this lead',
        };
      }

      const newData: EnrichmentResult['newData'] = {
        companyInfo: {
          description: response.companyInfo?.description,
          founded: response.companyInfo?.founded,
          headquarters: response.companyInfo?.headquarters,
          website: response.website,
        },
        socialProfiles: response.socialProfiles,
      };
      if (response.industry && !leadData.industry) {
        newData.industry = response.industry;
      }

      const enrichedFields = Object.entries({
        industry: newData.industry,
        description: newData.companyInfo?.description,
        website: newData.companyInfo?.website,
        linkedin: newData.socialProfiles?.linkedin,
        twitter: newData.socialProfiles?.twitter,
      })
        .filter(([, v]) => Boolean(v))
        .map(([k]) => k);

      return {
        leadId: leadData.id,
        success: true,
        enrichedFields,
        confidence: enrichedFields.length >= 3 ? 90 : enrichedFields.length >= 1 ? 75 : 50,
        newData,
      };
    } catch (error) {
      return {
        leadId: leadData.id,
        success: false,
        enrichedFields: [],
        confidence: 0,
        error: error instanceof Error ? error.message : 'Enrichment failed',
      };
    }
  }

  async enrichLeadsBatch(
    leads: Array<{ id: string | number; company?: string; website?: string; industry?: string; name?: string }>,
    onProgress?: (progress: EnrichmentProgress) => void
  ): Promise<EnrichmentResult[]> {
    const results: EnrichmentResult[] = [];
    const progress: EnrichmentProgress = {
      total: leads.length,
      processed: 0,
      enriched: 0,
      failed: 0,
      skipped: 0,
    };

    for (const lead of leads) {
      progress.currentLead = lead.name
        ? `${lead.name}${lead.company ? ` (${lead.company})` : ''}`
        : lead.company;

      if (onProgress) onProgress({ ...progress });

      const result = await this.enrichLead(lead);
      results.push(result);
      if (result.success) {
        progress.enriched++;
      } else {
        progress.failed++;
      }
      progress.processed++;
    }

    return results;
  }

  validateLeadData(leadData: { email?: string; company?: string }): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!leadData.company) {
      errors.push('Company name is required for enrichment');
    }

    if (leadData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(leadData.email)) {
      errors.push('Invalid email format');
    }

    return { valid: errors.length === 0, errors };
  }
}

export const leadEnrichmentService = new LeadEnrichmentService();

import { supabase } from '../lib/supabaseClient';
import { leadService, CreateLeadData, Lead } from './leadService';

export interface CsvImportResult {
  imported: number;
  failed: number;
  errors: string[];
}

const REQUIRED_FIELDS = ['first_name', 'last_name', 'email', 'company'] as const;

// Accepts common header spellings so real-world exports (HubSpot, Salesforce,
// Excel) map without editing: "First Name", "first_name", "firstname", etc.
const HEADER_ALIASES: Record<string, string> = {
  first_name: 'first_name',
  firstname: 'first_name',
  'first name': 'first_name',
  fname: 'first_name',
  last_name: 'last_name',
  lastname: 'last_name',
  'last name': 'last_name',
  lname: 'last_name',
  surname: 'last_name',
  email: 'email',
  'email address': 'email',
  'e-mail': 'email',
  company: 'company',
  'company name': 'company',
  organization: 'company',
  organisation: 'company',
  phone: 'phone',
  'phone number': 'phone',
  job_title: 'job_title',
  'job title': 'job_title',
  title: 'job_title',
  role: 'job_title',
  position: 'job_title',
  industry: 'industry',
  source: 'source',
  notes: 'notes',
};

/** Parse a CSV file into records. Only first_name, last_name, email, company required. */
export async function importLeadsFromCsv(
  file: File,
  onProgress?: (done: number, total: number) => void
): Promise<CsvImportResult> {
  const text = await file.text();
  const rows = parseCsv(text.trim());
  const result: CsvImportResult = { imported: 0, failed: 0, errors: [] };

  if (rows.length < 2) {
    throw new Error('The file appears to be empty or missing data rows');
  }

  const headers = rows[0].map(h => HEADER_ALIASES[h.trim().toLowerCase()] ?? h.trim().toLowerCase());

  const missing = REQUIRED_FIELDS.filter(f => !headers.includes(f));
  if (missing.length) {
    throw new Error(`Missing required columns: ${missing.join(', ')}`);
  }

  const emailIdx = headers.indexOf('email');
  const firstNameIdx = headers.indexOf('first_name');
  const lastNameIdx = headers.indexOf('last_name');
  const companyIdx = headers.indexOf('company');
  const phoneIdx = headers.indexOf('phone');
  const jobTitleIdx = headers.indexOf('job_title');
  const industryIdx = headers.indexOf('industry');
  const sourceIdx = headers.indexOf('source');
  const notesIdx = headers.indexOf('notes');

  const seenEmails = new Set<string>();
  const records: CreateLeadData[] = [];

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.every(c => !c.trim())) continue;

    const email = row[emailIdx]?.trim() ?? '';
    const firstName = row[firstNameIdx]?.trim() ?? '';
    const lastName = row[lastNameIdx]?.trim() ?? '';
    const company = row[companyIdx]?.trim() ?? '';

    if (!email || !firstName || !company) {
      result.failed++;
      result.errors.push(`Row ${i + 1}: first name, email, and company are required`);
      continue;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      result.failed++;
      result.errors.push(`Row ${i + 1}: invalid email "${email}"`);
      continue;
    }
    const emailKey = email.toLowerCase();
    if (seenEmails.has(emailKey)) {
      result.failed++;
      result.errors.push(`Row ${i + 1}: duplicate email "${email}" in file`);
      continue;
    }
    seenEmails.add(emailKey);

    records.push({
      first_name: firstName,
      last_name: lastName,
      email,
      company,
      phone: phoneIdx >= 0 ? row[phoneIdx]?.trim() : undefined,
      job_title: jobTitleIdx >= 0 ? row[jobTitleIdx]?.trim() : undefined,
      industry: industryIdx >= 0 ? row[industryIdx]?.trim() : undefined,
      source: (sourceIdx >= 0 ? row[sourceIdx]?.trim() : '') || 'csv_import',
      notes: notesIdx >= 0 ? row[notesIdx]?.trim() : undefined,
    });
  }

  const total = records.length;
  const batchSize = 50;
  for (let i = 0; i < total; i += batchSize) {
    const batch = records.slice(i, i + batchSize);
    const created = await bulkInsertBatch(batch);
    result.imported += created;
    result.failed += batch.length - created;
    onProgress?.(result.imported, total);
  }

  return result;
}

async function bulkInsertBatch(batch: CreateLeadData[]): Promise<number> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const rows = batch.map(data => {
    const score = leadService.calculateScore(data);
    return {
      user_id: user.id,
      first_name: data.first_name,
      last_name: data.last_name,
      email: data.email,
      phone: data.phone || '',
      company: data.company,
      job_title: data.job_title || '',
      industry: data.industry || '',
      company_size: '',
      source: data.source || 'csv_import',
      notes: data.notes || '',
      score,
      status: leadService.scoreToStatus(score),
      engagement: 0,
      deal_probability: score * 0.4,
      enriched: false,
      ai_engaged: false,
      last_activity: 'Imported from CSV',
      next_action: 'Initial outreach',
      tags: ['CSV Import'],
    };
  });

  const { data, error } = await supabase
    .from('leads')
    .insert(rows)
    .select('id');

  if (error) throw new Error(error.message);
  return data?.length ?? 0;
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];

    if (inQuotes) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          currentField += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        currentField += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ',') {
      currentRow.push(currentField);
      currentField = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[i + 1] === '\n') i++;
      currentRow.push(currentField);
      currentField = '';
      if (currentRow.some(c => c.trim() !== '')) {
        rows.push(currentRow);
      }
      currentRow = [];
    } else {
      currentField += char;
    }
  }

  if (currentField || currentRow.length) {
    currentRow.push(currentField);
    if (currentRow.some(c => c.trim() !== '')) rows.push(currentRow);
  }

  return rows;
}

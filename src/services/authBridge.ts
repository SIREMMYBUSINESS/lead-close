import { supabase } from '../lib/supabaseClient';
import { envConfig } from '../utils/env';

interface ExchangeResponse {
  supabaseUserId: string;
  access_token: string;
  refresh_token: string;
  expires_at: number;
}

let inFlight: Promise<void> | null = null;

async function exchangeToken(auth0Token: string): Promise<ExchangeResponse> {
  const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/auth0-token-exchange`;
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${auth0Token}`,
      'Content-Type': 'application/json'
    }
  });

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error(`Token exchange failed (${response.status})${body ? `: ${body}` : ''}`);
  }

  const data: unknown = await response.json();
  if (
    !data ||
    typeof data !== 'object' ||
    !('access_token' in data) ||
    !('refresh_token' in data) ||
    typeof (data as ExchangeResponse).access_token !== 'string' ||
    typeof (data as ExchangeResponse).refresh_token !== 'string'
  ) {
    throw new Error('Unexpected token exchange response');
  }

  return data as ExchangeResponse;
}

async function syncSession(getAccessTokenSilently: () => Promise<string>): Promise<void> {
  const { data: { session } } = await supabase.auth.getSession();
  if (session) return;

  const auth0Token = await getAccessTokenSilently();
  const result = await exchangeToken(auth0Token);

  const { error } = await supabase.auth.setSession({
    access_token: result.access_token,
    refresh_token: result.refresh_token
  });

  if (error) {
    throw new Error(error.message);
  }
}

export function ensureSupabaseSession(
  getAccessTokenSilently: () => Promise<string>,
  isAuthenticated: boolean
): void {
  if (!isAuthenticated) {
    inFlight = null;
    return;
  }

  if (!inFlight) {
    inFlight = syncSession(getAccessTokenSilently)
      .catch((err) => {
        console.error('Supabase session sync failed:', err);
      })
      .finally(() => {
        inFlight = null;
      });
  }
}

export const bridgeConfigured = Boolean(
  import.meta.env.VITE_SUPABASE_URL && envConfig.AUTH0_AUDIENCE
);

/**
 * Flexible API client for Auth0-secured backend and external APIs
 */

import { useAuth } from '../components/AuthProvider';
import { getApiBaseUrl } from './env';

export type ApiAuthMode =
  | { type: 'auth0' } // Use Auth0 access token (your backend)
  | { type: 'custom'; token: string; scheme?: string } // Use external token (GitHub, Salesforce)
  | { type: 'none' }; // No auth

class ApiClient {
  private getAccessToken: (() => Promise<string>) | null;
  private baseUrl: string | null;
  private authMode: ApiAuthMode;

  constructor(authMode: ApiAuthMode, getAccessToken?: () => Promise<string>, baseUrl?: string) {
    this.authMode = authMode;
    this.getAccessToken = getAccessToken ?? null;
    this.baseUrl = baseUrl ?? null;
  }

  private async makeRequest(url: string, options: RequestInit = {}, retry = true): Promise<Response> {
    let headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };

    // Pick auth mode
    if (this.authMode.type === 'auth0' && this.getAccessToken) {
      const token = await this.getAccessToken();
      headers['Authorization'] = `Bearer ${token}`;
    } else if (this.authMode.type === 'custom') {
      headers['Authorization'] = `${this.authMode.scheme ?? 'Bearer'} ${this.authMode.token}`;
    }

    // Construct full URL
    const fullUrl =
      url.startsWith('http') || !this.baseUrl ? url : `${this.baseUrl}${url}`;

    const response = await fetch(fullUrl, {
      ...options,
      headers,
    });

    // Handle expired Auth0 token
    if (response.status === 401 && retry && this.authMode.type === 'auth0' && this.getAccessToken) {
      const token = await this.getAccessToken({ ignoreCache: true } as any);
      headers['Authorization'] = `Bearer ${token}`;
      return this.makeRequest(url, { ...options, headers }, false);
    }

    if (!response.ok) {
      let errorMsg = `HTTP ${response.status}: ${response.statusText}`;
      try {
        const body = await response.json();
        errorMsg += ` - ${body.message || JSON.stringify(body)}`;
      } catch {
        // ignore non-JSON
      }
      throw new Error(errorMsg);
    }

    return response;
  }

  async get<T>(url: string): Promise<T> {
    const res = await this.makeRequest(url, { method: 'GET' });
    return res.json();
  }

  async post<T>(url: string, data: any): Promise<T> {
    const res = await this.makeRequest(url, {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return res.json();
  }

  async put<T>(url: string, data: any): Promise<T> {
    const res = await this.makeRequest(url, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    return res.json();
  }

  async delete<T>(url: string): Promise<T> {
    const res = await this.makeRequest(url, { method: 'DELETE' });
    return res.json();
  }
}

// --- Hooks / Factories ---

// For your backend (FastAPI + Auth0)
export const useBackendApi = () => {
  const { getAccessTokenSilently } = useAuth();
  return new ApiClient({ type: 'auth0' }, getAccessTokenSilently, getApiBaseUrl());
};

// For GitHub API
export const useGitHubApi = (token: string) => {
  return new ApiClient({ type: 'custom', token }, undefined, 'https://api.github.com');
};

// For Salesforce API
export const useSalesforceApi = (token: string, instanceUrl: string) => {
  return new ApiClient(
    { type: 'custom', token },
    undefined,
    instanceUrl
  );
};

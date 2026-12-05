/**
 * Secure Cookie Management Utility
 * Implements best practices for cookie security including:
 * - httpOnly flag for sensitive tokens (prevents XSS)
 * - Secure flag for HTTPS-only transmission
 * - SameSite attribute for CSRF prevention
 * - Proper expiration handling
 */

interface CookieOptions {
  maxAge?: number;
  path?: string;
  domain?: string;
  secure?: boolean;
  sameSite?: 'Strict' | 'Lax' | 'None';
  httpOnly?: boolean;
}

/**
 * Secure defaults for sensitive cookies
 */
export const SECURE_COOKIE_DEFAULTS: CookieOptions = {
  secure: true, // HTTPS only
  sameSite: 'Strict', // CSRF protection
  path: '/',
  httpOnly: true, // JavaScript cannot access
};

/**
 * Defaults for non-sensitive preference cookies
 */
export const PREFERENCE_COOKIE_DEFAULTS: CookieOptions = {
  secure: true,
  sameSite: 'Lax',
  path: '/',
  httpOnly: false, // Can be read by JavaScript for preferences
};

/**
 * Set a cookie with security best practices
 * NOTE: httpOnly cookies cannot be set from client-side JavaScript
 * These must be set from the server or Edge Function
 * @param name Cookie name
 * @param value Cookie value
 * @param options Cookie options
 */
export const setCookie = (name: string, value: string, options: CookieOptions = {}): void => {
  // Client-side can only set non-httpOnly cookies
  const finalOptions = {
    ...PREFERENCE_COOKIE_DEFAULTS,
    ...options,
    httpOnly: false, // Force false for client-side
  };

  const cookieString = buildCookieString(name, value, finalOptions);
  document.cookie = cookieString;
};

/**
 * Get a cookie value (only for non-httpOnly cookies)
 * @param name Cookie name
 * @returns Cookie value or null if not found
 */
export const getCookie = (name: string): string | null => {
  const nameEQ = name + '=';
  const cookies = document.cookie.split(';');

  for (let cookie of cookies) {
    cookie = cookie.trim();
    if (cookie.indexOf(nameEQ) === 0) {
      return decodeURIComponent(cookie.substring(nameEQ.length));
    }
  }

  return null;
};

/**
 * Delete a cookie
 * @param name Cookie name
 */
export const deleteCookie = (name: string, path: string = '/'): void => {
  document.cookie = `${name}=; path=${path}; expires=Thu, 01 Jan 1970 00:00:00 UTC; SameSite=Strict; Secure`;
};

/**
 * Clear all non-essential cookies
 */
export const clearNonEssentialCookies = (): void => {
  const cookiesToDelete = [
    'leadclose_analytics',
    'leadclose_preferences',
    'leadclose_marketing',
  ];

  cookiesToDelete.forEach((cookie) => {
    deleteCookie(cookie);
  });
};

/**
 * Get current cookie preferences from localStorage
 */
export const getCookiePreferences = () => {
  try {
    const prefs = localStorage.getItem('leadclose_cookie_preferences');
    return prefs ? JSON.parse(prefs) : null;
  } catch (e) {
    console.error('Error parsing cookie preferences:', e);
    return null;
  }
};

/**
 * Check if a specific cookie category is enabled
 */
export const isCookieCategoryEnabled = (category: 'essential' | 'performance' | 'preferences' | 'marketing'): boolean => {
  const prefs = getCookiePreferences();
  return prefs ? prefs[category] === true : category === 'essential';
};

/**
 * Helper function to build cookie string with proper formatting
 */
const buildCookieString = (name: string, value: string, options: CookieOptions): string => {
  let cookieString = `${encodeURIComponent(name)}=${encodeURIComponent(value)}`;

  if (options.maxAge) {
    cookieString += `; Max-Age=${options.maxAge}`;
  }

  if (options.path) {
    cookieString += `; Path=${options.path}`;
  }

  if (options.domain) {
    cookieString += `; Domain=${options.domain}`;
  }

  if (options.secure) {
    cookieString += '; Secure';
  }

  if (options.sameSite) {
    cookieString += `; SameSite=${options.sameSite}`;
  }

  // Note: httpOnly cannot be set from client-side
  // This is enforced by removing it from the final string
  if (options.httpOnly) {
    console.warn('httpOnly flag cannot be set from client-side. Use server-side Edge Functions for secure token storage.');
  }

  return cookieString;
};

/**
 * Request secure token storage via Edge Function
 * The actual httpOnly cookie is set server-side
 */
export const requestSecureTokenStorage = async (tokenName: string, tokenValue: string): Promise<void> => {
  try {
    const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/set-secure-cookie`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
      },
      body: JSON.stringify({
        tokenName,
        tokenValue,
        maxAge: 3600, // 1 hour
      }),
      credentials: 'include', // Include cookies in request
    });

    if (!response.ok) {
      throw new Error(`Failed to store secure token: ${response.statusText}`);
    }
  } catch (error) {
    console.error('Error storing secure token:', error);
    throw error;
  }
};

/**
 * Initialize analytics tracking based on cookie preferences
 */
export const initializeTracking = (preferences: { performance?: boolean; marketing?: boolean }): void => {
  // This would initialize analytics libraries based on preferences
  // Implementation depends on which analytics service is used

  if (preferences.performance && window.gtag) {
    window.gtag('consent', 'update', {
      analytics_storage: 'granted',
    });
  }

  if (preferences.marketing && window.gtag) {
    window.gtag('consent', 'update', {
      ad_storage: 'granted',
      ad_user_data: 'granted',
      ad_personalization: 'granted',
    });
  }
};

/**
 * Check if DNT (Do Not Track) is enabled
 */
export const isDoNotTrackEnabled = (): boolean => {
  return navigator.doNotTrack === '1' || window.navigator.doNotTrack === '1' || (navigator as any).msDoNotTrack === '1';
};

/**
 * Extended window interface for gtag
 */
declare global {
  interface Window {
    gtag?: (command: string, action: string, config: any) => void;
  }
}

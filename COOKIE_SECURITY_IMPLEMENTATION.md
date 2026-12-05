# Cookie Security Implementation Guide

## Overview

LeadClose AI implements enterprise-grade cookie security following OWASP and industry best practices. This document details the implementation of secure cookie handling, including httpOnly flags, CSRF protection, and user consent management.

## Security Features Implemented

### 1. httpOnly Cookies for Sensitive Tokens

**Purpose:** Prevent XSS (Cross-Site Scripting) attacks from accessing authentication tokens.

**Implementation:**
- Sensitive tokens (authentication, session) are stored in httpOnly cookies
- These cookies cannot be accessed via JavaScript (`document.cookie`)
- Set via server-side Edge Function: `set-secure-cookie`
- Prevents attackers from stealing tokens even if they inject malicious scripts

**Files:**
- `supabase/functions/set-secure-cookie/index.ts` - Edge Function for setting secure cookies
- `src/utils/cookies.ts` - `requestSecureTokenStorage()` function

**Usage:**
```typescript
import { requestSecureTokenStorage } from '@/utils/cookies';

// Store sensitive token with httpOnly flag
await requestSecureTokenStorage('auth_token', tokenValue);
```

### 2. Secure Flag

**Purpose:** Ensure cookies are only transmitted over HTTPS.

**Implementation:**
- All cookies use `Secure` flag in production
- Browser automatically strips Secure cookies if transmitted over HTTP
- Prevents interception on insecure connections

**Configuration:**
```typescript
const SECURE_COOKIE_DEFAULTS = {
  secure: true,  // HTTPS only
  // ...
};
```

### 3. SameSite Attribute

**Purpose:** Prevent CSRF (Cross-Site Request Forgery) attacks.

**Implementation:**
- **Strict Mode** for sensitive operations (authentication, payments)
  - Cookie only sent with same-site requests
  - Not sent with cross-site requests

- **Lax Mode** for preference cookies
  - Cookie sent with same-site requests and top-level navigation
  - Not sent with cross-site forms/scripts

**Configuration:**
```typescript
const SECURE_COOKIE_DEFAULTS = {
  sameSite: 'Strict',  // CSRF protection
  // ...
};

const PREFERENCE_COOKIE_DEFAULTS = {
  sameSite: 'Lax',  // Less restrictive for preferences
  // ...
};
```

### 4. Cookie Consent Banner

**Features:**
- Displays on first visit (not after consent saved)
- Categorizes cookies by purpose
- Allows granular opt-in/opt-out
- Respects Do Not Track (DNT) signals
- Persistent preference storage in localStorage

**Components:**
- `src/components/CookieConsentBanner.tsx` - Full-featured consent UI
- Integrated into main App component
- Accessible via "Cookie Settings" button

**Cookie Categories:**
1. **Essential** (Required)
   - Authentication and session management
   - Security and fraud prevention
   - Load balancing
   - Cannot be disabled

2. **Performance** (Optional)
   - Analytics and usage statistics
   - Error tracking and debugging
   - Service optimization

3. **Preferences** (Optional)
   - User settings and customizations
   - Language and display settings
   - Feature personalization

4. **Marketing** (Optional)
   - Targeted advertising
   - Marketing campaign tracking
   - Conversion tracking

### 5. Cookie Utility Functions

**File:** `src/utils/cookies.ts`

**Key Functions:**

#### `setCookie(name, value, options)`
- Client-side cookie storage (non-httpOnly)
- Automatically applies security defaults
- Used for preference cookies

```typescript
import { setCookie } from '@/utils/cookies';

setCookie('theme_preference', 'dark');
```

#### `getCookie(name)`
- Retrieve non-httpOnly cookie values
- Returns null if not found

```typescript
const theme = getCookie('theme_preference');
```

#### `deleteCookie(name, path)`
- Securely delete cookies
- Sets expiration to past date

```typescript
deleteCookie('tracking_id');
```

#### `getCookiePreferences()`
- Retrieve user consent preferences from localStorage
- Returns parsed cookie categories

```typescript
const prefs = getCookiePreferences();
if (prefs.performance) {
  initializeAnalytics();
}
```

#### `requestSecureTokenStorage(tokenName, tokenValue)`
- Request secure httpOnly cookie storage via Edge Function
- Tokens stored server-side only

```typescript
await requestSecureTokenStorage('session_token', token);
```

#### `isDoNotTrackEnabled()`
- Check if user has DNT signal enabled
- Respects user privacy preference

```typescript
if (isDoNotTrackEnabled()) {
  skipTracking = true;
}
```

## Edge Function: set-secure-cookie

**Location:** `supabase/functions/set-secure-cookie/index.ts`

**Purpose:** Server-side cookie setting with httpOnly flag

**Security Features:**
- Validates token name and value
- Sanitizes cookie names (alphanumeric, hyphen, underscore only)
- Sets httpOnly, Secure, SameSite=Strict
- Sets Max-Age and Expires headers
- Returns proper CORS headers

**API Endpoint:**
```
POST {VITE_SUPABASE_URL}/functions/v1/set-secure-cookie
```

**Request:**
```json
{
  "tokenName": "auth_token",
  "tokenValue": "eyJhbGciOiJIUzI1NiIs...",
  "maxAge": 3600
}
```

**Response:**
```json
{
  "success": true,
  "message": "Secure cookie set successfully",
  "cookieName": "auth_token"
}
```

**Usage:**
```typescript
const response = await fetch(
  `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/set-secure-cookie`,
  {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
    },
    body: JSON.stringify({
      tokenName: 'session_token',
      tokenValue: token,
      maxAge: 3600,
    }),
    credentials: 'include',
  }
);
```

## Privacy Policy Integration

The Privacy Policy (`/privacy-policy.html`) includes comprehensive cookie documentation:

**Section 9: Cookies and Tracking Technologies**
- Lists all cookies and their purposes
- Explains security attributes
- Details user control options

**Key Points:**
- Essential cookies cannot be disabled
- Users can manage preferences
- Browser controls for cookie management
- Privacy impact for each category

## Implementation Checklist

- [x] httpOnly cookies for sensitive tokens
- [x] Secure flag for HTTPS-only transmission
- [x] SameSite attribute for CSRF protection
- [x] Cookie consent banner with granular controls
- [x] Preference storage in localStorage
- [x] Cookie utility functions
- [x] Edge Function for secure token storage
- [x] Privacy Policy documentation
- [x] DNT signal respect
- [x] Cookie deletion/management

## Testing and Verification

### Browser DevTools Verification

1. **Open Developer Tools** (F12)
2. **Application Tab** → Cookies
3. **Inspect Attributes:**
   - httpOnly: No check mark for JavaScript-inaccessible cookies
   - Secure: Should be checked for production
   - SameSite: Should show "Strict" or "Lax"
   - Expires/Max-Age: Should have future date

### Testing Cookie Security

```bash
# Test HTTPS enforcement
curl -i https://leadclose.ai/
# Look for Secure flag in Set-Cookie header

# Test SameSite enforcement
# Create cross-site request and verify cookie not sent

# Test httpOnly enforcement
# Open console and try: document.cookie
# Should not show auth tokens
```

### Testing Consent Banner

1. Clear localStorage and cookies
2. Refresh page
3. Cookie consent banner should appear
4. Test all buttons:
   - "Accept All" → All categories enabled
   - "Reject All" → Only essential enabled
   - "Save Preferences" → Custom selection saved
5. Verify localStorage has preferences

## GDPR and CCPA Compliance

### GDPR Requirements
- [x] Explicit consent before non-essential cookies
- [x] Clear information about cookie purposes
- [x] Easy opt-out mechanism
- [x] Separate from essential cookies
- [x] Detailed privacy documentation

### CCPA Requirements
- [x] Clear disclosure of data practices
- [x] Right to know what data is collected
- [x] Right to delete personal information
- [x] Right to opt-out of cookie tracking
- [x] Non-discrimination for opt-outs

## Best Practices

### For Developers

1. **Always use httpOnly for sensitive tokens:**
   ```typescript
   await requestSecureTokenStorage('token', value);
   ```

2. **Never store secrets in localStorage/sessionStorage:**
   ```typescript
   // BAD
   localStorage.setItem('auth_token', token);

   // GOOD
   await requestSecureTokenStorage('auth_token', token);
   ```

3. **Check user preferences before tracking:**
   ```typescript
   if (isCookieCategoryEnabled('performance')) {
     initializeAnalytics();
   }
   ```

4. **Respect DNT signals:**
   ```typescript
   if (!isDoNotTrackEnabled()) {
     enableTracking();
   }
   ```

### For Users

1. **Manage Cookie Settings:** Click "Cookie Settings" button
2. **Review Privacy Policy:** Learn what data is collected
3. **Use Browser Controls:** Disable cookies per domain
4. **Enable DNT:** Browser settings for privacy

## Troubleshooting

### Issue: httpOnly Cookie Not Working
- **Cause:** Set from client-side JavaScript
- **Solution:** Use Edge Function `set-secure-cookie` instead

### Issue: Cookie Lost After Page Refresh
- **Cause:** Path or Domain mismatch
- **Solution:** Verify cookie path is "/" and domain is correct

### Issue: Cookie Consent Banner Not Appearing
- **Cause:** localStorage already has consent
- **Solution:** Clear localStorage or use incognito mode

### Issue: Secure Cookies on HTTP
- **Cause:** Testing without HTTPS
- **Solution:** Use HTTPS in production; browsers allow Secure=false in development

## References

- [OWASP: Session Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)
- [MDN: HTTP Set-Cookie](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Set-Cookie)
- [GDPR Cookie Compliance Guide](https://gdpr-info.eu/)
- [CCPA Compliance](https://oag.ca.gov/privacy/ccpa)
- [SameSite Cookie Explained](https://web.dev/samesite-cookies-explained/)

## Support

For cookie security questions or issues:
- Email: `privacy@leadclose.ai`
- Privacy Policy: `/privacy-policy.html`
- Terms of Service: `/terms-of-service.html`

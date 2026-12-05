# Auth0 Configuration Instructions

Based on your Auth0 application screenshot, here's exactly what you need to configure:

## 1. Application URIs Configuration

In your Auth0 Dashboard, go to **Applications** > **LeadCloseAI Frontend** > **Settings** and update these fields:

### Allowed Callback URLs
Copy and paste this exact text:
```
http://localhost:5173, http://localhost:5173/callback, http://127.0.0.1:5173, http://127.0.0.1:5173/callback, https://startling-vacherin-1cbe0f.netlify.app, https://startling-vacherin-1cbe0f.netlify.app/callback
```

### Allowed Logout URLs
Copy and paste this exact text:
```
http://localhost:5173, http://127.0.0.1:5173, https://startling-vacherin-1cbe0f.netlify.app
```

### Allowed Web Origins
Copy and paste this exact text:
```
http://localhost:5173, http://127.0.0.1:5173, https://startling-vacherin-1cbe0f.netlify.app
```

### Allowed Origins (CORS)
Copy and paste this exact text:
```
http://localhost:5173, http://127.0.0.1:5173, https://startling-vacherin-1cbe0f.netlify.app
```

## 2. Advanced Settings

Scroll down to **Advanced Settings** and ensure:

### Grant Types
- ✅ **Authorization Code** (must be checked)
- ✅ **Refresh Token** (must be checked)
- ✅ **Implicit** (can be checked for development)

### Other Settings
- **OIDC Conformant**: ✅ **Enabled**
- **JsonWebToken Signature Algorithm**: **RS256**

## 3. Save Changes

1. Click **Save Changes** at the bottom
2. Wait 1-2 minutes for changes to propagate

## 4. Your Application Credentials

From your screenshot, I can see:
- **Domain**: `dev-0xjbxjcxahd1fxhq.us.auth0.com`
- **Client ID**: `DNoWzDvO9bDUUDLqbxNB8xza0bSbOnMI`

These are already configured in your `.env` file.

## 5. Test the Configuration

1. Restart your development server:
   ```bash
   npm run dev
   ```

2. Open `http://localhost:5173`
3. Click "Sign In with Auth0"
4. You should be redirected to Auth0 login
5. After login, you should return to your app successfully

## Troubleshooting

If you still get callback URL errors:

1. **Double-check the URLs**: Make sure there are no extra spaces or characters
2. **Clear browser cache**: Hard refresh with Ctrl+Shift+R (or Cmd+Shift+R on Mac)
3. **Wait for propagation**: Auth0 changes can take 1-2 minutes to take effect
4. **Check the exact error URL**: Note the exact `redirect_uri` in the error message

## Common Issues

- **Trailing slashes**: Don't add trailing slashes to URLs
- **HTTP vs HTTPS**: Use HTTP for localhost, HTTPS for production
- **Case sensitivity**: URLs are case-sensitive
- **Spaces**: No spaces around commas in the URL lists

## Success Indicators

You'll know it's working when:
- ✅ No callback URL mismatch errors
- ✅ Auth0 login page appears
- ✅ After login, you return to your app
- ✅ You see the main dashboard with your user info
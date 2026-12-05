# Auth0 Setup Guide for LeadClose AI

This guide will help you configure Auth0 properly to avoid callback URL mismatch errors.

## Step 1: Create Auth0 Application

1. Go to [Auth0 Dashboard](https://manage.auth0.com/)
2. Navigate to **Applications** > **Create Application**
3. Choose **Single Page Web Applications**
4. Name it "LeadClose AI" or similar

## Step 2: Configure Application Settings

### Basic Information
- **Name**: LeadClose AI
- **Type**: Single Page Application
- **Token Endpoint Authentication Method**: None

### Application URIs

Copy and paste these exact URLs into your Auth0 application settings:

#### Allowed Callback URLs
```
http://localhost:5173,http://localhost:5173/callback,http://127.0.0.1:5173,http://127.0.0.1:5173/callback,https://yourdomain.com,https://yourdomain.com/callback
```

#### Allowed Logout URLs
```
http://localhost:5173,http://127.0.0.1:5173,https://yourdomain.com
```

#### Allowed Web Origins
```
http://localhost:5173,http://127.0.0.1:5173,https://yourdomain.com
```

#### Allowed Origins (CORS)
```
http://localhost:5173,http://127.0.0.1:5173,https://yourdomain.com
```

### Advanced Settings

#### Grant Types
Enable these grant types:
- ✅ **Authorization Code**
- ✅ **Refresh Token**
- ✅ **Implicit** (for development only)

#### Other Settings
- **OIDC Conformant**: ✅ Enabled
- **JsonWebToken Signature Algorithm**: RS256

## Step 3: Get Your Credentials

From the **Settings** tab, copy these values:

- **Domain**: `your-domain.auth0.com` (without https://)
- **Client ID**: Your application's client ID
- **Client Secret**: Not needed for SPA

## Step 4: Update Environment Variables

Update your `.env` file:

```env
VITE_AUTH0_DOMAIN=your-domain.auth0.com
VITE_AUTH0_CLIENT_ID=your_client_id_here
VITE_AUTH0_AUDIENCE=https://api.leadtoclose.ai
```

## Step 5: Create API (Optional)

If you want to use the audience parameter:

1. Go to **APIs** > **Create API**
2. **Name**: LeadClose AI API
3. **Identifier**: `https://api.leadtoclose.ai`
4. **Signing Algorithm**: RS256

## Step 6: Set Up Custom Claims (Advanced)

### Create Post-Login Action

1. Go to **Actions** > **Flows** > **Login**
2. Click **+** to add a custom action
3. **Name**: Add Custom Claims
4. **Trigger**: Login / Post Login
5. Use the code from `auth0/actions/post-login.js`

### Deploy the Action

1. Click **Deploy**
2. Drag the action into your Login flow
3. Click **Apply**

## Step 7: Test the Configuration

1. Restart your development server:
   ```bash
   npm run dev
   ```

2. Navigate to `http://localhost:5173`
3. Click "Sign In with Auth0"
4. You should be redirected to Auth0 login
5. After login, you should be redirected back to your app

## Troubleshooting

### Callback URL Mismatch Error

If you still get the error:

1. **Double-check URLs**: Ensure no trailing slashes or extra characters
2. **Wait for propagation**: Changes can take 1-2 minutes
3. **Clear browser cache**: Hard refresh (Ctrl+Shift+R)
4. **Check exact error URL**: Copy the exact redirect_uri from the error

### Common Issues

1. **Domain format**: Use `domain.auth0.com` not `https://domain.auth0.com`
2. **Application type**: Must be "Single Page Application"
3. **Missing URLs**: Include both with and without `/callback`
4. **Case sensitivity**: URLs are case-sensitive

### Verification Checklist

- [ ] Application type is "Single Page Application"
- [ ] All callback URLs are added (including localhost variants)
- [ ] Domain format is correct (no https://)
- [ ] OIDC Conformant is enabled
- [ ] Grant types include Authorization Code and Refresh Token
- [ ] Environment variables are set correctly
- [ ] Development server is restarted

## Production Deployment

When deploying to production:

1. **Update callback URLs** with your production domain
2. **Remove localhost URLs** from production settings
3. **Enable HTTPS only** in production
4. **Set up custom domain** (optional)
5. **Configure monitoring** and logging

### Production URLs Example

```
Allowed Callback URLs: https://app.leadtoclose.ai,https://app.leadtoclose.ai/callback
Allowed Logout URLs: https://app.leadtoclose.ai
Allowed Web Origins: https://app.leadtoclose.ai
```

## Security Best Practices

1. **Use HTTPS in production**
2. **Enable MFA** for admin users
3. **Set up monitoring** and alerts
4. **Regular security reviews**
5. **Implement proper RBAC**
6. **Use refresh tokens**
7. **Set appropriate token expiration**

## Support

If you continue to have issues:

1. Check the [Auth0 Community](https://community.auth0.com/)
2. Review [Auth0 Documentation](https://auth0.com/docs)
3. Contact Auth0 support if you have a paid plan
4. Create an issue in this repository

## Quick Reference

### Development URLs
```
http://localhost:5173
http://localhost:5173/callback
http://127.0.0.1:5173
http://127.0.0.1:5173/callback
```

### Environment Variables
```env
VITE_AUTH0_DOMAIN=your-domain.auth0.com
VITE_AUTH0_CLIENT_ID=your_client_id
VITE_AUTH0_AUDIENCE=https://api.leadtoclose.ai
```

### Auth0 Application Type
- **Single Page Application** (SPA)
- **Token Endpoint Authentication Method**: None
- **OIDC Conformant**: Enabled
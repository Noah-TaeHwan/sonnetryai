# Google OAuth Setup Guide for SonnetryAI

This guide walks you through setting up Google OAuth authentication for SonnetryAI in both staging and production environments.

## Prerequisites

- Google Cloud Console access
- Domain ownership verification (for production)
- Supabase project configured

## Step 1: Create Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Click "Select a project" → "New Project"
3. Enter project details:
   - **Project name**: `SonnetryAI` (or your preferred name)
   - **Organization**: Your organization (if applicable)
4. Click "Create"

## Step 2: Enable Google+ API

1. In the Google Cloud Console, go to "APIs & Services" → "Library"
2. Search for "Google+ API"
3. Click on "Google+ API" and click "Enable"
4. Also enable "Google Identity" if not already enabled

## Step 3: Configure OAuth Consent Screen

1. Go to "APIs & Services" → "OAuth consent screen"
2. Choose "External" user type (unless you have Google Workspace)
3. Fill in the required information:

### Basic Information
```
App name: SonnetryAI
User support email: support@yourdomain.com (your email)
Developer contact information: your-email@domain.com
```

### App Domain (Production Only)
```
Application home page: https://sonnetryai.com
Application privacy policy link: https://sonnetryai.com/privacy
Application terms of service link: https://sonnetryai.com/terms
```

### Authorized Domains
Add your domains:
- `sonnetryai.com` (production)
- `staging.sonnetryai.com` (staging)
- `localhost` (development)

### Scopes
Add the following scopes:
- `email`
- `profile`
- `openid`

4. Click "Save and Continue"

## Step 4: Create OAuth 2.0 Credentials

1. Go to "APIs & Services" → "Credentials"
2. Click "Create Credentials" → "OAuth 2.0 Client IDs"
3. Choose "Web application"
4. Configure the client:

### Application Name
```
Name: SonnetryAI Web Client
```

### Authorized JavaScript Origins
Add these origins:
```
# Development
http://localhost:3000
http://localhost:5173

# Staging
https://staging.sonnetryai.com

# Production
https://sonnetryai.com
https://www.sonnetryai.com
```

### Authorized Redirect URIs
Add these redirect URIs:
```
# Development
http://localhost:3000/auth/callback
http://localhost:5173/auth/callback

# Staging
https://staging.sonnetryai.com/auth/callback

# Production
https://sonnetryai.com/auth/callback
https://www.sonnetryai.com/auth/callback
```

5. Click "Create"
6. Copy the **Client ID** and **Client Secret**

## Step 5: Configure Supabase Authentication

1. Go to your Supabase project dashboard
2. Navigate to "Authentication" → "Providers"
3. Find "Google" and click to configure
4. Enable Google provider
5. Enter your credentials:
   - **Client ID**: Your Google OAuth Client ID
   - **Client Secret**: Your Google OAuth Client Secret
6. Set the redirect URL (this should be auto-filled):
   ```
   https://your-project-ref.supabase.co/auth/v1/callback
   ```
7. Click "Save"

## Step 6: Update Environment Variables

Add the Google OAuth credentials to your environment files:

### .env.development
```bash
GOOGLE_CLIENT_ID=your_development_client_id
GOOGLE_CLIENT_SECRET=your_development_client_secret
```

### .env.staging
```bash
GOOGLE_CLIENT_ID=your_staging_client_id
GOOGLE_CLIENT_SECRET=your_staging_client_secret
```

### .env.production
```bash
GOOGLE_CLIENT_ID=your_production_client_id
GOOGLE_CLIENT_SECRET=your_production_client_secret
```

## Step 7: Test OAuth Flow

### Development Testing
1. Start your development server
2. Navigate to the login page
3. Click "Continue with Google"
4. Complete the OAuth flow
5. Verify user is created in Supabase

### Staging Testing
1. Deploy to staging environment
2. Test OAuth flow on staging domain
3. Verify all redirect URIs work correctly

### Production Testing
1. Deploy to production
2. Test OAuth flow on production domain
3. Verify SSL certificates are working
4. Test both www and non-www domains

## Step 8: Domain Verification (Production)

For production deployment, you need to verify domain ownership:

1. Go to [Google Search Console](https://search.google.com/search-console)
2. Add your domain property
3. Verify ownership using one of these methods:
   - HTML file upload
   - HTML tag
   - DNS record
   - Google Analytics
   - Google Tag Manager

## Step 9: Security Configuration

### Restrict API Keys (Recommended)
1. Go to "APIs & Services" → "Credentials"
2. Click on your OAuth 2.0 Client ID
3. Under "Application restrictions":
   - Select "HTTP referrers (web sites)"
   - Add your authorized domains:
     ```
     https://sonnetryai.com/*
     https://www.sonnetryai.com/*
     https://staging.sonnetryai.com/*
     ```

### Monitor Usage
1. Go to "APIs & Services" → "Dashboard"
2. Monitor API usage and quotas
3. Set up alerts for unusual activity

## Step 10: Compliance and Privacy

### Privacy Policy Requirements
Your privacy policy must include:
- What data you collect from Google
- How you use the data
- How users can revoke access
- Data retention policies

### Terms of Service
Include information about:
- Google OAuth integration
- User account management
- Data usage and storage

## Troubleshooting

### Common Issues

#### "redirect_uri_mismatch" Error
- Verify redirect URIs match exactly (including trailing slashes)
- Check that the domain is added to authorized origins
- Ensure HTTPS is used for production domains

#### "access_denied" Error
- Check OAuth consent screen configuration
- Verify app is not in testing mode for production
- Ensure user email domain is allowed

#### "invalid_client" Error
- Verify Client ID and Client Secret are correct
- Check that the OAuth client is enabled
- Ensure API quotas are not exceeded

### Testing Checklist

- [ ] Development OAuth flow works
- [ ] Staging OAuth flow works
- [ ] Production OAuth flow works
- [ ] User data is correctly stored in Supabase
- [ ] User can sign out and sign back in
- [ ] Error handling works for denied permissions
- [ ] Privacy policy and terms links work
- [ ] Domain verification is complete (production)

## Security Best Practices

1. **Rotate Secrets Regularly**: Change OAuth secrets periodically
2. **Monitor Access**: Regularly review OAuth access logs
3. **Limit Scopes**: Only request necessary permissions
4. **Secure Storage**: Never expose client secrets in frontend code
5. **HTTPS Only**: Always use HTTPS for production OAuth flows
6. **Validate Tokens**: Always validate OAuth tokens server-side

## Maintenance

### Regular Tasks
- Monitor API usage and quotas
- Review OAuth consent screen for accuracy
- Update redirect URIs when domains change
- Rotate client secrets annually
- Review and update privacy policy as needed

### Monitoring
Set up monitoring for:
- OAuth success/failure rates
- API quota usage
- Unusual authentication patterns
- User consent revocations

## Support

If you encounter issues:
1. Check Google Cloud Console error logs
2. Review Supabase authentication logs
3. Verify all configuration steps
4. Test with different browsers/devices
5. Contact Google Cloud Support if needed

---

## Quick Setup Commands

```bash
# Validate environment variables
npm run env:validate production

# Test OAuth configuration
npm run auth:test

# Deploy with OAuth enabled
npm run deploy:production
```

This completes the Google OAuth setup for SonnetryAI. Make sure to test thoroughly in each environment before going live.
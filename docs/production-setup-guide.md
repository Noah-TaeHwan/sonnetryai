# SonnetryAI Production Setup Guide

This guide walks you through setting up SonnetryAI for production deployment with all required external services and API keys.

## Prerequisites

- Node.js 18+ installed
- Vercel CLI installed (`npm i -g vercel`)
- Supabase CLI installed
- Access to required service accounts

## 1. Environment Variables Setup

### 1.1 Required API Keys

You'll need to obtain the following API keys before deployment:

#### Anthropic Claude API
1. Visit [Anthropic Console](https://console.anthropic.com/)
2. Create an account or sign in
3. Navigate to API Keys section
4. Generate a new API key
5. Copy the key (format: `sk-ant-api03-...`)

#### Google OAuth
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing one
3. Enable Google+ API
4. Go to Credentials → Create Credentials → OAuth 2.0 Client IDs
5. Configure OAuth consent screen
6. Set authorized redirect URIs:
   - Production: `https://yourdomain.com/auth/callback/google`
   - Staging: `https://staging.yourdomain.com/auth/callback/google`
7. Copy Client ID and Client Secret

#### Lemon Squeezy Payment
1. Sign up at [Lemon Squeezy](https://lemonsqueezy.com/)
2. Create a store
3. Set up your product (SonnetryAI Pro - $10/month)
4. Go to Settings → API
5. Generate API key
6. Copy Store ID, Product ID, and Variant ID
7. Set up webhook endpoint: `https://yourdomain.com/api/webhooks/lemon-squeezy`
8. Copy webhook secret

#### Redis Cache
1. Sign up at [Upstash](https://upstash.com/) (recommended)
2. Create a Redis database
3. Copy the Redis URL

#### Monitoring (Optional but Recommended)
1. **Sentry**: Sign up at [Sentry.io](https://sentry.io/), create project, copy DSN
2. **Vercel Analytics**: Available in Vercel dashboard

### 1.2 Environment Configuration

1. **Copy environment templates:**
   ```bash
   # Generate templates for each environment
   npm run env:template development
   npm run env:template staging  
   npm run env:template production
   ```

2. **Fill in your actual values in each `.env.*` file:**
   - `.env.development` - for local development
   - `.env.staging` - for staging deployment
   - `.env.production` - for production deployment

3. **Validate configuration:**
   ```bash
   npm run env:validate production
   npm run env:validate staging
   ```

### 1.3 Vercel Environment Setup

1. **Link your Vercel project:**
   ```bash
   vercel link
   ```

2. **Set up environment variables:**
   ```bash
   # For production
   npm run vercel:env setup production

   # For staging (preview)
   npm run vercel:env setup staging
   ```

3. **Verify setup:**
   ```bash
   npm run vercel:env list
   ```

## 2. Supabase Production Setup

### 2.1 Create Production Project

1. Go to [Supabase Dashboard](https://supabase.com/dashboard)
2. Create a new project for production
3. Choose a strong database password
4. Select a region close to your users
5. Wait for project initialization

### 2.2 Configure Database

1. **Run migrations:**
   ```bash
   # Set production Supabase URL and key in .env.production
   supabase db push --db-url "postgresql://postgres:[password]@[host]:5432/postgres"
   ```

2. **Set up Row Level Security (RLS):**
   - All tables should have RLS enabled
   - Policies should restrict access to authenticated users
   - Review and test all policies

3. **Configure Storage:**
   ```sql
   -- Create storage bucket for file uploads
   INSERT INTO storage.buckets (id, name, public) 
   VALUES ('uploads', 'uploads', false);

   -- Set up storage policies
   CREATE POLICY "Users can upload files" ON storage.objects
   FOR INSERT WITH CHECK (auth.uid()::text = (storage.foldername(name))[1]);
   ```

### 2.3 Edge Functions Deployment

1. **Deploy Smart Import function:**
   ```bash
   supabase functions deploy smart-import --project-ref [your-project-ref]
   ```

2. **Deploy AI proxy function:**
   ```bash
   supabase functions deploy ai-proxy --project-ref [your-project-ref]
   ```

3. **Set function secrets:**
   ```bash
   supabase secrets set ANTHROPIC_API_KEY=[your-key] --project-ref [your-project-ref]
   ```

## 3. Domain and SSL Setup

### 3.1 Domain Configuration

1. **Purchase domain** (recommended: sonnetryai.com)
2. **Configure DNS:**
   - Point A record to Vercel's IP
   - Set up CNAME for www subdomain
   - Configure staging subdomain (staging.sonnetryai.com)

### 3.2 Vercel Domain Setup

1. **Add custom domain in Vercel:**
   ```bash
   vercel domains add sonnetryai.com
   vercel domains add www.sonnetryai.com
   vercel domains add staging.sonnetryai.com
   ```

2. **SSL certificates are automatically provisioned by Vercel**

## 4. Security Configuration

### 4.1 Security Headers

Update `vercel.json` with security headers:

```json
{
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        {
          "key": "X-Frame-Options",
          "value": "DENY"
        },
        {
          "key": "X-Content-Type-Options", 
          "value": "nosniff"
        },
        {
          "key": "Referrer-Policy",
          "value": "strict-origin-when-cross-origin"
        },
        {
          "key": "Strict-Transport-Security",
          "value": "max-age=31536000; includeSubDomains"
        }
      ]
    }
  ]
}
```

### 4.2 Content Security Policy

Configure CSP in your environment:
```bash
ENABLE_CSP=true
ENABLE_HSTS=true
ENABLE_SECURITY_HEADERS=true
```

## 5. Monitoring Setup

### 5.1 Sentry Error Tracking

1. **Install Sentry:**
   ```bash
   npm install @sentry/remix
   ```

2. **Configure in app/entry.client.tsx and app/entry.server.tsx**

3. **Set environment variable:**
   ```bash
   SENTRY_DSN=https://[key]@[org].ingest.sentry.io/[project]
   ```

### 5.2 Performance Monitoring

1. **Enable Vercel Analytics:**
   ```bash
   VERCEL_ANALYTICS_ID=your_analytics_id
   ```

2. **Set up custom metrics in your app**

## 6. Testing Production Setup

### 6.1 Pre-deployment Checklist

- [ ] All environment variables set and validated
- [ ] Supabase production database configured
- [ ] Domain and SSL certificates working
- [ ] Security headers configured
- [ ] Monitoring systems active
- [ ] Payment system tested in sandbox mode

### 6.2 Deployment Testing

1. **Deploy to staging first:**
   ```bash
   npm run deploy:staging
   ```

2. **Run end-to-end tests:**
   ```bash
   npm run test:e2e
   ```

3. **Manual testing checklist:**
   - [ ] User registration/login works
   - [ ] Smart Import processes files correctly
   - [ ] Ghost Text generates suggestions
   - [ ] AI Chat responds appropriately
   - [ ] Payment flow completes successfully
   - [ ] All features work in Korean and English

### 6.3 Production Deployment

1. **Final validation:**
   ```bash
   npm run env:validate production
   npm run security:check
   ```

2. **Deploy to production:**
   ```bash
   npm run deploy:production
   ```

3. **Post-deployment verification:**
   - [ ] Site loads correctly
   - [ ] All API endpoints respond
   - [ ] Database connections work
   - [ ] Payment webhooks receive events
   - [ ] Error tracking captures issues

## 7. Ongoing Maintenance

### 7.1 Monitoring

- Check Sentry for errors daily
- Monitor Vercel Analytics for performance
- Review Supabase logs for database issues
- Track API usage and costs

### 7.2 Updates

- Keep dependencies updated
- Monitor security advisories
- Update API keys before expiration
- Backup database regularly

### 7.3 Scaling Considerations

- Monitor Redis memory usage
- Watch Supabase database performance
- Consider CDN for static assets
- Plan for increased API costs with user growth

## Troubleshooting

### Common Issues

1. **Environment variables not loading:**
   - Check VITE_ prefix for client-side variables
   - Verify Vercel environment variable targets
   - Restart deployment after changes

2. **Supabase connection errors:**
   - Verify URL and keys are correct
   - Check RLS policies aren't too restrictive
   - Ensure database is not paused

3. **API rate limits:**
   - Implement proper caching
   - Add request debouncing
   - Monitor usage patterns

4. **Payment webhook failures:**
   - Verify webhook URL is accessible
   - Check webhook secret matches
   - Review Lemon Squeezy logs

### Getting Help

- Check application logs in Vercel dashboard
- Review Sentry error reports
- Monitor Supabase project health
- Contact support for external services

---

## Quick Setup Commands

```bash
# 1. Validate environment
npm run env:validate production

# 2. Set up Vercel environment
npm run vercel:env setup production

# 3. Deploy to production
npm run deploy:production

# 4. Verify deployment
npm run test:e2e
```

This completes the production setup for SonnetryAI. Make sure to test thoroughly in staging before deploying to production.
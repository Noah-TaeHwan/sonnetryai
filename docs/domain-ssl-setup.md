# Domain and SSL Setup Guide for SonnetryAI

This guide covers domain registration, DNS configuration, SSL certificate setup, and CDN configuration for SonnetryAI production deployment.

## Prerequisites

- Vercel account with Pro plan (for custom domains)
- Domain registrar account (Namecheap, GoDaddy, etc.)
- Access to DNS management

## Step 1: Domain Registration

### Recommended Domain Options
- **Primary**: `sonnetryai.com`
- **Alternative**: `sonnetry.ai`, `sonnetryai.io`, `writesonnetry.com`

### Domain Registration Process
1. Choose a reputable registrar:
   - **Namecheap** (recommended for price and features)
   - **GoDaddy** (popular, good support)
   - **Cloudflare** (best for DNS management)
   - **Google Domains** (simple, reliable)

2. Search for domain availability
3. Register for at least 2 years (better for SEO)
4. Enable domain privacy protection
5. Configure auto-renewal

### Domain Configuration Checklist
- [ ] Domain registered and paid
- [ ] Privacy protection enabled
- [ ] Auto-renewal configured
- [ ] Registrar contact information updated
- [ ] Domain lock enabled for security

## Step 2: DNS Configuration

### DNS Records Setup

#### A Records (for root domain)
```
Type: A
Name: @
Value: 76.76.19.61 (Vercel's IP)
TTL: 3600
```

#### CNAME Records (for subdomains)
```
Type: CNAME
Name: www
Value: cname.vercel-dns.com
TTL: 3600

Type: CNAME
Name: staging
Value: cname.vercel-dns.com
TTL: 3600

Type: CNAME
Name: api
Value: cname.vercel-dns.com
TTL: 3600
```

#### MX Records (for email)
```
Type: MX
Name: @
Value: 10 mail.sonnetryai.com
TTL: 3600
```

#### TXT Records (for verification)
```
Type: TXT
Name: @
Value: "v=spf1 include:_spf.google.com ~all"
TTL: 3600

Type: TXT
Name: _dmarc
Value: "v=DMARC1; p=quarantine; rua=mailto:dmarc@sonnetryai.com"
TTL: 3600
```

### DNS Provider Recommendations

#### Option 1: Cloudflare (Recommended)
**Pros:**
- Free CDN and DDoS protection
- Advanced DNS features
- Great performance
- Easy SSL management

**Setup:**
1. Sign up for Cloudflare
2. Add your domain
3. Update nameservers at registrar
4. Configure DNS records
5. Enable proxy (orange cloud) for web traffic

#### Option 2: Registrar DNS
**Pros:**
- Simple setup
- No additional service needed

**Cons:**
- Limited features
- Slower propagation
- No CDN benefits

### DNS Configuration Script

Create a DNS configuration validator:

```bash
#!/bin/bash
# dns-check.sh - Validate DNS configuration

DOMAIN="sonnetryai.com"

echo "🔍 Checking DNS configuration for $DOMAIN..."

# Check A record
echo "📍 A Record:"
dig +short A $DOMAIN

# Check CNAME records
echo "📍 WWW CNAME:"
dig +short CNAME www.$DOMAIN

echo "📍 Staging CNAME:"
dig +short CNAME staging.$DOMAIN

# Check MX records
echo "📧 MX Records:"
dig +short MX $DOMAIN

# Check TXT records
echo "📝 TXT Records:"
dig +short TXT $DOMAIN

echo "✅ DNS check complete"
```

## Step 3: Vercel Domain Configuration

### Add Domain to Vercel

1. **Login to Vercel Dashboard**
   - Go to [vercel.com](https://vercel.com)
   - Navigate to your project

2. **Add Custom Domain**
   ```bash
   # Using Vercel CLI
   vercel domains add sonnetryai.com
   vercel domains add www.sonnetryai.com
   vercel domains add staging.sonnetryai.com
   ```

3. **Configure Domain Settings**
   - Go to Project Settings → Domains
   - Add your domains:
     - `sonnetryai.com` (production)
     - `www.sonnetryai.com` (production)
     - `staging.sonnetryai.com` (staging)

4. **Set Domain Redirects**
   ```json
   // vercel.json
   {
     "redirects": [
       {
         "source": "/(.*)",
         "has": [
           {
             "type": "host",
             "value": "www.sonnetryai.com"
           }
         ],
         "destination": "https://sonnetryai.com/$1",
         "permanent": true
       }
     ]
   }
   ```

### Environment-Specific Domains

#### Production
- **Primary**: `sonnetryai.com`
- **WWW**: `www.sonnetryai.com` → redirects to primary
- **API**: `api.sonnetryai.com` (if needed)

#### Staging
- **Staging**: `staging.sonnetryai.com`
- **Preview**: Auto-generated Vercel URLs for PR previews

#### Development
- **Local**: `localhost:3000`, `localhost:5173`

## Step 4: SSL Certificate Setup

### Automatic SSL with Vercel

Vercel automatically provides SSL certificates for custom domains:

1. **Certificate Provisioning**
   - Automatic Let's Encrypt certificates
   - Wildcard certificates for subdomains
   - Auto-renewal every 90 days

2. **Verification Process**
   - DNS verification (recommended)
   - HTTP verification (fallback)

3. **Certificate Status Check**
   ```bash
   # Check SSL certificate
   openssl s_client -connect sonnetryai.com:443 -servername sonnetryai.com
   
   # Check certificate expiration
   echo | openssl s_client -connect sonnetryai.com:443 2>/dev/null | openssl x509 -noout -dates
   ```

### SSL Configuration Best Practices

#### Security Headers
```javascript
// vercel.json
{
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        {
          "key": "Strict-Transport-Security",
          "value": "max-age=31536000; includeSubDomains; preload"
        },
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
          "key": "Content-Security-Policy",
          "value": "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:; connect-src 'self' https://lmbdrpoqjrpgfomwxred.supabase.co https://api.anthropic.com;"
        }
      ]
    }
  ]
}
```

#### HSTS Preload
1. Test your site: [hstspreload.org](https://hstspreload.org/)
2. Submit for HSTS preload list
3. Monitor inclusion status

## Step 5: CDN and Performance Optimization

### Vercel Edge Network

Vercel automatically provides:
- Global CDN with 40+ edge locations
- Automatic static asset optimization
- Image optimization
- Gzip/Brotli compression

### Additional CDN Configuration

#### Custom CDN (Optional)
If you need additional CDN features:

```bash
# Environment variables for CDN
CDN_URL=https://cdn.sonnetryai.com
ASSETS_URL=https://assets.sonnetryai.com
```

#### Asset Optimization
```javascript
// next.config.js or remix.config.js
module.exports = {
  images: {
    domains: ['cdn.sonnetryai.com'],
    formats: ['image/webp', 'image/avif'],
  },
  compress: true,
  poweredByHeader: false,
}
```

## Step 6: Monitoring and Maintenance

### SSL Certificate Monitoring

Create a monitoring script:

```bash
#!/bin/bash
# ssl-monitor.sh - Monitor SSL certificate expiration

DOMAIN="sonnetryai.com"
THRESHOLD=30  # Days before expiration to alert

# Get certificate expiration date
EXPIRY=$(echo | openssl s_client -connect $DOMAIN:443 -servername $DOMAIN 2>/dev/null | openssl x509 -noout -enddate | cut -d= -f2)
EXPIRY_EPOCH=$(date -d "$EXPIRY" +%s)
CURRENT_EPOCH=$(date +%s)
DAYS_UNTIL_EXPIRY=$(( ($EXPIRY_EPOCH - $CURRENT_EPOCH) / 86400 ))

echo "🔒 SSL Certificate Status for $DOMAIN"
echo "Expires: $EXPIRY"
echo "Days until expiry: $DAYS_UNTIL_EXPIRY"

if [ $DAYS_UNTIL_EXPIRY -lt $THRESHOLD ]; then
    echo "⚠️  WARNING: Certificate expires in $DAYS_UNTIL_EXPIRY days!"
    # Send alert (email, Slack, etc.)
else
    echo "✅ Certificate is valid"
fi
```

### DNS Monitoring

```bash
#!/bin/bash
# dns-monitor.sh - Monitor DNS resolution

DOMAIN="sonnetryai.com"
EXPECTED_IP="76.76.19.61"

ACTUAL_IP=$(dig +short A $DOMAIN | head -n1)

if [ "$ACTUAL_IP" = "$EXPECTED_IP" ]; then
    echo "✅ DNS resolution correct: $ACTUAL_IP"
else
    echo "❌ DNS resolution incorrect: Expected $EXPECTED_IP, got $ACTUAL_IP"
    # Send alert
fi
```

### Performance Monitoring

Use tools to monitor performance:
- **GTmetrix**: Page speed analysis
- **Pingdom**: Uptime monitoring
- **WebPageTest**: Detailed performance metrics
- **Lighthouse**: Core Web Vitals

## Step 7: Security Configuration

### Domain Security

#### Domain Lock
- Enable registrar lock to prevent unauthorized transfers
- Use strong passwords for registrar account
- Enable 2FA on registrar account

#### DNS Security
- Use DNSSEC if supported by registrar
- Monitor for DNS hijacking
- Set up DNS monitoring alerts

### SSL Security

#### Certificate Transparency
Monitor certificate issuance:
- [crt.sh](https://crt.sh/) - Certificate transparency logs
- Set up alerts for new certificates

#### SSL Labs Testing
Regular SSL testing:
```bash
# Test SSL configuration
curl -s "https://api.ssllabs.com/api/v3/analyze?host=sonnetryai.com" | jq .
```

## Step 8: Backup and Recovery

### DNS Backup
```bash
#!/bin/bash
# dns-backup.sh - Backup DNS configuration

DOMAIN="sonnetryai.com"
BACKUP_FILE="dns-backup-$(date +%Y%m%d).txt"

echo "# DNS Backup for $DOMAIN - $(date)" > $BACKUP_FILE
echo "# A Records" >> $BACKUP_FILE
dig +short A $DOMAIN >> $BACKUP_FILE
echo "# CNAME Records" >> $BACKUP_FILE
dig +short CNAME www.$DOMAIN >> $BACKUP_FILE
echo "# MX Records" >> $BACKUP_FILE
dig +short MX $DOMAIN >> $BACKUP_FILE
echo "# TXT Records" >> $BACKUP_FILE
dig +short TXT $DOMAIN >> $BACKUP_FILE

echo "✅ DNS backup saved to $BACKUP_FILE"
```

### Recovery Plan
1. **Domain Recovery**
   - Keep registrar credentials secure
   - Maintain backup of DNS records
   - Have emergency contacts ready

2. **SSL Recovery**
   - Vercel handles automatic renewal
   - Manual certificate backup not needed
   - Monitor certificate status

## Troubleshooting

### Common Issues

#### DNS Propagation Delays
```bash
# Check propagation status
dig @8.8.8.8 sonnetryai.com
dig @1.1.1.1 sonnetryai.com
dig @208.67.222.222 sonnetryai.com
```

#### SSL Certificate Issues
```bash
# Test SSL handshake
openssl s_client -connect sonnetryai.com:443 -servername sonnetryai.com

# Check certificate chain
curl -I https://sonnetryai.com
```

#### Vercel Domain Issues
```bash
# Check Vercel domain status
vercel domains ls

# Remove and re-add domain
vercel domains rm sonnetryai.com
vercel domains add sonnetryai.com
```

### Emergency Procedures

#### Domain Hijacking Response
1. Contact registrar immediately
2. Change registrar passwords
3. Enable domain lock
4. Document incident
5. Notify users if necessary

#### SSL Certificate Emergency
1. Check Vercel dashboard for errors
2. Verify DNS records are correct
3. Contact Vercel support if needed
4. Consider temporary certificate if critical

## Maintenance Schedule

### Daily
- Monitor uptime and performance
- Check SSL certificate status
- Review DNS resolution

### Weekly
- Review domain security settings
- Check for certificate transparency logs
- Analyze performance metrics

### Monthly
- Update DNS backup
- Review and update security headers
- Test disaster recovery procedures

### Quarterly
- Review domain registration details
- Update emergency contact information
- Audit DNS configuration

---

## Quick Setup Commands

```bash
# Validate DNS configuration
npm run dns:check

# Test SSL certificate
npm run ssl:check

# Deploy with custom domain
vercel --prod --alias sonnetryai.com

# Monitor domain health
npm run domain:monitor
```

This completes the domain and SSL setup for SonnetryAI. Make sure to test thoroughly before going live and maintain regular monitoring.
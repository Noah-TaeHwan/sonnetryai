#!/usr/bin/env tsx

/**
 * Domain and SSL Monitoring Script
 * Monitors domain health, SSL certificates, and DNS configuration
 */

import { execSync } from 'child_process';
import { writeFileSync } from 'fs';

interface DomainConfig {
  domain: string;
  expectedIP: string;
  subdomains: string[];
  environment: 'production' | 'staging' | 'development';
}

interface SSLCertificate {
  domain: string;
  issuer: string;
  validFrom: Date;
  validTo: Date;
  daysUntilExpiry: number;
  isValid: boolean;
  algorithm: string;
}

interface DNSRecord {
  type: 'A' | 'CNAME' | 'MX' | 'TXT';
  name: string;
  value: string;
  ttl?: number;
}

interface MonitoringResult {
  domain: string;
  timestamp: Date;
  ssl: {
    certificate: SSLCertificate | null;
    isValid: boolean;
    warnings: string[];
    errors: string[];
  };
  dns: {
    records: DNSRecord[];
    isValid: boolean;
    warnings: string[];
    errors: string[];
  };
  performance: {
    responseTime: number;
    statusCode: number;
    isAccessible: boolean;
  };
  security: {
    headers: Record<string, string>;
    score: number;
    recommendations: string[];
  };
}

class DomainMonitor {
  private domains: DomainConfig[];

  constructor() {
    this.domains = this.loadDomainConfigs();
  }

  private loadDomainConfigs(): DomainConfig[] {
    return [
      {
        domain: 'sonnetryai.com',
        expectedIP: '76.76.19.61', // Vercel IP
        subdomains: ['www', 'api'],
        environment: 'production'
      },
      {
        domain: 'staging.sonnetryai.com',
        expectedIP: '76.76.19.61',
        subdomains: [],
        environment: 'staging'
      }
    ];
  }

  async monitorAllDomains(): Promise<MonitoringResult[]> {
    console.log('🔍 Starting domain monitoring...\n');

    const results: MonitoringResult[] = [];

    for (const domainConfig of this.domains) {
      console.log(`📊 Monitoring: ${domainConfig.domain}`);
      
      try {
        const result = await this.monitorDomain(domainConfig);
        results.push(result);
        
        this.printDomainResult(result);
      } catch (error) {
        console.error(`❌ Failed to monitor ${domainConfig.domain}:`, error);
      }
      
      console.log('');
    }

    // Generate summary report
    this.generateSummaryReport(results);
    
    // Save results
    await this.saveResults(results);

    return results;
  }

  private async monitorDomain(config: DomainConfig): Promise<MonitoringResult> {
    const result: MonitoringResult = {
      domain: config.domain,
      timestamp: new Date(),
      ssl: {
        certificate: null,
        isValid: false,
        warnings: [],
        errors: []
      },
      dns: {
        records: [],
        isValid: false,
        warnings: [],
        errors: []
      },
      performance: {
        responseTime: 0,
        statusCode: 0,
        isAccessible: false
      },
      security: {
        headers: {},
        score: 0,
        recommendations: []
      }
    };

    // Check SSL certificate
    await this.checkSSLCertificate(config.domain, result);

    // Check DNS records
    await this.checkDNSRecords(config, result);

    // Check performance
    await this.checkPerformance(config.domain, result);

    // Check security headers
    await this.checkSecurityHeaders(config.domain, result);

    return result;
  }

  private async checkSSLCertificate(domain: string, result: MonitoringResult): Promise<void> {
    try {
      console.log('  🔒 Checking SSL certificate...');

      // Get certificate information using openssl
      const certCommand = `echo | openssl s_client -connect ${domain}:443 -servername ${domain} 2>/dev/null | openssl x509 -noout -text`;
      
      try {
        const certOutput = execSync(certCommand, { encoding: 'utf8', timeout: 10000 });
        
        // Parse certificate information
        const certificate = this.parseSSLCertificate(certOutput, domain);
        result.ssl.certificate = certificate;
        
        // Validate certificate
        if (certificate.daysUntilExpiry < 0) {
          result.ssl.errors.push('Certificate has expired');
        } else if (certificate.daysUntilExpiry < 30) {
          result.ssl.warnings.push(`Certificate expires in ${certificate.daysUntilExpiry} days`);
        }
        
        if (certificate.algorithm.includes('SHA1')) {
          result.ssl.warnings.push('Certificate uses weak SHA1 algorithm');
        }
        
        result.ssl.isValid = certificate.isValid && certificate.daysUntilExpiry > 0;
        
      } catch (error) {
        result.ssl.errors.push(`Failed to retrieve certificate: ${error}`);
      }

    } catch (error) {
      result.ssl.errors.push(`SSL check failed: ${error}`);
    }
  }

  private parseSSLCertificate(certOutput: string, domain: string): SSLCertificate {
    const issuerMatch = certOutput.match(/Issuer:.*CN\s*=\s*([^,\n]+)/);
    const validFromMatch = certOutput.match(/Not Before:\s*(.+)/);
    const validToMatch = certOutput.match(/Not After\s*:\s*(.+)/);
    const algorithmMatch = certOutput.match(/Signature Algorithm:\s*(.+)/);

    const validFrom = validFromMatch ? new Date(validFromMatch[1]) : new Date();
    const validTo = validToMatch ? new Date(validToMatch[1]) : new Date();
    const now = new Date();
    
    const daysUntilExpiry = Math.floor((validTo.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    const isValid = now >= validFrom && now <= validTo;

    return {
      domain,
      issuer: issuerMatch ? issuerMatch[1].trim() : 'Unknown',
      validFrom,
      validTo,
      daysUntilExpiry,
      isValid,
      algorithm: algorithmMatch ? algorithmMatch[1].trim() : 'Unknown'
    };
  }

  private async checkDNSRecords(config: DomainConfig, result: MonitoringResult): Promise<void> {
    try {
      console.log('  🌐 Checking DNS records...');

      // Check A record
      try {
        const aRecord = execSync(`dig +short A ${config.domain}`, { encoding: 'utf8', timeout: 5000 }).trim();
        if (aRecord) {
          result.dns.records.push({
            type: 'A',
            name: config.domain,
            value: aRecord
          });

          if (aRecord !== config.expectedIP) {
            result.dns.warnings.push(`A record mismatch: expected ${config.expectedIP}, got ${aRecord}`);
          }
        } else {
          result.dns.errors.push('No A record found');
        }
      } catch (error) {
        result.dns.errors.push(`Failed to check A record: ${error}`);
      }

      // Check CNAME records for subdomains
      for (const subdomain of config.subdomains) {
        try {
          const fullDomain = `${subdomain}.${config.domain}`;
          const cnameRecord = execSync(`dig +short CNAME ${fullDomain}`, { encoding: 'utf8', timeout: 5000 }).trim();
          
          if (cnameRecord) {
            result.dns.records.push({
              type: 'CNAME',
              name: fullDomain,
              value: cnameRecord
            });
          } else {
            result.dns.warnings.push(`No CNAME record found for ${fullDomain}`);
          }
        } catch (error) {
          result.dns.warnings.push(`Failed to check CNAME for ${subdomain}: ${error}`);
        }
      }

      // Check MX records
      try {
        const mxRecords = execSync(`dig +short MX ${config.domain}`, { encoding: 'utf8', timeout: 5000 }).trim();
        if (mxRecords) {
          mxRecords.split('\n').forEach(record => {
            if (record.trim()) {
              result.dns.records.push({
                type: 'MX',
                name: config.domain,
                value: record.trim()
              });
            }
          });
        }
      } catch (error) {
        result.dns.warnings.push(`Failed to check MX records: ${error}`);
      }

      // Check TXT records
      try {
        const txtRecords = execSync(`dig +short TXT ${config.domain}`, { encoding: 'utf8', timeout: 5000 }).trim();
        if (txtRecords) {
          txtRecords.split('\n').forEach(record => {
            if (record.trim()) {
              result.dns.records.push({
                type: 'TXT',
                name: config.domain,
                value: record.trim().replace(/"/g, '')
              });
            }
          });
        }
      } catch (error) {
        result.dns.warnings.push(`Failed to check TXT records: ${error}`);
      }

      result.dns.isValid = result.dns.errors.length === 0;

    } catch (error) {
      result.dns.errors.push(`DNS check failed: ${error}`);
    }
  }

  private async checkPerformance(domain: string, result: MonitoringResult): Promise<void> {
    try {
      console.log('  ⚡ Checking performance...');

      const startTime = Date.now();
      
      try {
        // Use curl to check response time and status
        const curlCommand = `curl -o /dev/null -s -w "%{http_code},%{time_total}" https://${domain}`;
        const curlOutput = execSync(curlCommand, { encoding: 'utf8', timeout: 30000 });
        
        const [statusCode, responseTime] = curlOutput.trim().split(',');
        
        result.performance.statusCode = parseInt(statusCode);
        result.performance.responseTime = Math.round(parseFloat(responseTime) * 1000); // Convert to ms
        result.performance.isAccessible = result.performance.statusCode >= 200 && result.performance.statusCode < 400;
        
        if (result.performance.responseTime > 3000) {
          result.ssl.warnings.push(`Slow response time: ${result.performance.responseTime}ms`);
        }
        
      } catch (error) {
        result.performance.isAccessible = false;
        result.ssl.errors.push(`Performance check failed: ${error}`);
      }

    } catch (error) {
      result.ssl.errors.push(`Performance monitoring failed: ${error}`);
    }
  }

  private async checkSecurityHeaders(domain: string, result: MonitoringResult): Promise<void> {
    try {
      console.log('  🛡️  Checking security headers...');

      try {
        // Get response headers
        const headersCommand = `curl -I -s https://${domain}`;
        const headersOutput = execSync(headersCommand, { encoding: 'utf8', timeout: 10000 });
        
        // Parse headers
        const headers: Record<string, string> = {};
        headersOutput.split('\n').forEach(line => {
          const colonIndex = line.indexOf(':');
          if (colonIndex > 0) {
            const key = line.substring(0, colonIndex).trim().toLowerCase();
            const value = line.substring(colonIndex + 1).trim();
            headers[key] = value;
          }
        });

        result.security.headers = headers;

        // Check for important security headers
        const securityChecks = [
          {
            header: 'strict-transport-security',
            name: 'HSTS',
            required: true,
            points: 20
          },
          {
            header: 'x-frame-options',
            name: 'X-Frame-Options',
            required: true,
            points: 15
          },
          {
            header: 'x-content-type-options',
            name: 'X-Content-Type-Options',
            required: true,
            points: 15
          },
          {
            header: 'content-security-policy',
            name: 'Content Security Policy',
            required: true,
            points: 25
          },
          {
            header: 'referrer-policy',
            name: 'Referrer Policy',
            required: false,
            points: 10
          },
          {
            header: 'x-xss-protection',
            name: 'XSS Protection',
            required: false,
            points: 10
          }
        ];

        let score = 0;
        securityChecks.forEach(check => {
          if (headers[check.header]) {
            score += check.points;
          } else if (check.required) {
            result.security.recommendations.push(`Add ${check.name} header`);
          }
        });

        result.security.score = Math.min(score, 100);

        // Additional recommendations
        if (result.security.score < 80) {
          result.security.recommendations.push('Improve security headers configuration');
        }

        if (!headers['strict-transport-security']?.includes('preload')) {
          result.security.recommendations.push('Consider adding HSTS preload directive');
        }

      } catch (error) {
        result.security.recommendations.push(`Security header check failed: ${error}`);
      }

    } catch (error) {
      result.security.recommendations.push(`Security monitoring failed: ${error}`);
    }
  }

  private printDomainResult(result: MonitoringResult): void {
    console.log(`  📊 Results for ${result.domain}:`);
    
    // SSL Status
    if (result.ssl.certificate) {
      const cert = result.ssl.certificate;
      console.log(`    🔒 SSL: ${result.ssl.isValid ? '✅' : '❌'} (${cert.daysUntilExpiry} days until expiry)`);
      console.log(`       Issuer: ${cert.issuer}`);
      console.log(`       Algorithm: ${cert.algorithm}`);
    } else {
      console.log(`    🔒 SSL: ❌ No certificate found`);
    }

    // DNS Status
    console.log(`    🌐 DNS: ${result.dns.isValid ? '✅' : '❌'} (${result.dns.records.length} records)`);
    
    // Performance Status
    const perfStatus = result.performance.isAccessible ? '✅' : '❌';
    console.log(`    ⚡ Performance: ${perfStatus} (${result.performance.responseTime}ms, ${result.performance.statusCode})`);
    
    // Security Status
    const securityStatus = result.security.score >= 80 ? '✅' : result.security.score >= 60 ? '⚠️' : '❌';
    console.log(`    🛡️  Security: ${securityStatus} (${result.security.score}/100)`);

    // Warnings and Errors
    const allWarnings = [...result.ssl.warnings, ...result.dns.warnings];
    const allErrors = [...result.ssl.errors, ...result.dns.errors];

    if (allWarnings.length > 0) {
      console.log(`    ⚠️  Warnings:`);
      allWarnings.forEach(warning => console.log(`       - ${warning}`));
    }

    if (allErrors.length > 0) {
      console.log(`    ❌ Errors:`);
      allErrors.forEach(error => console.log(`       - ${error}`));
    }

    if (result.security.recommendations.length > 0) {
      console.log(`    💡 Security Recommendations:`);
      result.security.recommendations.forEach(rec => console.log(`       - ${rec}`));
    }
  }

  private generateSummaryReport(results: MonitoringResult[]): void {
    console.log('\n📋 Domain Monitoring Summary');
    console.log('=============================');

    const totalDomains = results.length;
    const healthyDomains = results.filter(r => 
      r.ssl.isValid && r.dns.isValid && r.performance.isAccessible
    ).length;

    console.log(`Total Domains: ${totalDomains}`);
    console.log(`Healthy Domains: ${healthyDomains} ✅`);
    console.log(`Issues: ${totalDomains - healthyDomains} ${totalDomains - healthyDomains > 0 ? '⚠️' : '✅'}`);

    // SSL Summary
    const validSSL = results.filter(r => r.ssl.isValid).length;
    const expiringSoon = results.filter(r => 
      r.ssl.certificate && r.ssl.certificate.daysUntilExpiry < 30
    ).length;

    console.log(`\n🔒 SSL Status:`);
    console.log(`  Valid Certificates: ${validSSL}/${totalDomains}`);
    if (expiringSoon > 0) {
      console.log(`  Expiring Soon: ${expiringSoon} ⚠️`);
    }

    // Performance Summary
    const avgResponseTime = Math.round(
      results.reduce((sum, r) => sum + r.performance.responseTime, 0) / totalDomains
    );
    console.log(`\n⚡ Performance:`);
    console.log(`  Average Response Time: ${avgResponseTime}ms`);
    console.log(`  Accessible: ${results.filter(r => r.performance.isAccessible).length}/${totalDomains}`);

    // Security Summary
    const avgSecurityScore = Math.round(
      results.reduce((sum, r) => sum + r.security.score, 0) / totalDomains
    );
    console.log(`\n🛡️  Security:`);
    console.log(`  Average Security Score: ${avgSecurityScore}/100`);

    // Recommendations
    const allRecommendations = results.flatMap(r => r.security.recommendations);
    const uniqueRecommendations = [...new Set(allRecommendations)];

    if (uniqueRecommendations.length > 0) {
      console.log(`\n💡 Top Recommendations:`);
      uniqueRecommendations.slice(0, 5).forEach(rec => {
        console.log(`  - ${rec}`);
      });
    }
  }

  private async saveResults(results: MonitoringResult[]): Promise<void> {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `domain-monitoring-${timestamp}.json`;
    const filepath = `reports/${filename}`;

    const report = {
      timestamp: new Date().toISOString(),
      summary: {
        totalDomains: results.length,
        healthyDomains: results.filter(r => 
          r.ssl.isValid && r.dns.isValid && r.performance.isAccessible
        ).length,
        averageResponseTime: Math.round(
          results.reduce((sum, r) => sum + r.performance.responseTime, 0) / results.length
        ),
        averageSecurityScore: Math.round(
          results.reduce((sum, r) => sum + r.security.score, 0) / results.length
        )
      },
      results
    };

    try {
      writeFileSync(filepath, JSON.stringify(report, null, 2));
      console.log(`\n📄 Monitoring report saved to: ${filepath}`);
    } catch (error) {
      console.error(`Failed to save report: ${error}`);
    }
  }

  async checkSingleDomain(domain: string): Promise<void> {
    console.log(`🔍 Checking single domain: ${domain}\n`);

    const config: DomainConfig = {
      domain,
      expectedIP: '76.76.19.61',
      subdomains: ['www'],
      environment: 'production'
    };

    const result = await this.monitorDomain(config);
    this.printDomainResult(result);
  }

  async generateSSLReport(): Promise<void> {
    console.log('🔒 SSL Certificate Report\n');

    for (const domainConfig of this.domains) {
      try {
        const certCommand = `echo | openssl s_client -connect ${domainConfig.domain}:443 -servername ${domainConfig.domain} 2>/dev/null | openssl x509 -noout -text`;
        const certOutput = execSync(certCommand, { encoding: 'utf8', timeout: 10000 });
        
        const certificate = this.parseSSLCertificate(certOutput, domainConfig.domain);
        
        console.log(`📋 ${domainConfig.domain}:`);
        console.log(`   Issuer: ${certificate.issuer}`);
        console.log(`   Valid From: ${certificate.validFrom.toISOString()}`);
        console.log(`   Valid To: ${certificate.validTo.toISOString()}`);
        console.log(`   Days Until Expiry: ${certificate.daysUntilExpiry}`);
        console.log(`   Algorithm: ${certificate.algorithm}`);
        console.log(`   Status: ${certificate.isValid ? '✅ Valid' : '❌ Invalid'}`);
        console.log('');
        
      } catch (error) {
        console.log(`❌ ${domainConfig.domain}: Failed to get certificate - ${error}\n`);
      }
    }
  }
}

// CLI interface
async function main() {
  const args = process.argv.slice(2);
  const command = args[0];
  const domain = args[1];

  const monitor = new DomainMonitor();

  switch (command) {
    case 'all':
      await monitor.monitorAllDomains();
      break;

    case 'domain':
      if (!domain) {
        console.error('Usage: npm run domain:monitor domain <domain>');
        process.exit(1);
      }
      await monitor.checkSingleDomain(domain);
      break;

    case 'ssl':
      await monitor.generateSSLReport();
      break;

    default:
      console.log('Domain Monitor');
      console.log('');
      console.log('Commands:');
      console.log('  all              Monitor all configured domains');
      console.log('  domain <domain>  Monitor a specific domain');
      console.log('  ssl              Generate SSL certificate report');
      console.log('');
      console.log('Examples:');
      console.log('  npm run domain:monitor all');
      console.log('  npm run domain:monitor domain sonnetryai.com');
      console.log('  npm run domain:monitor ssl');
      break;
  }
}

if (require.main === module) {
  main().catch(console.error);
}

export { DomainMonitor };
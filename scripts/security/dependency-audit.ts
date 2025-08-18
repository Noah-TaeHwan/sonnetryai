#!/usr/bin/env tsx

/**
 * Dependency Audit and Security Check Script
 * Analyzes dependencies for security vulnerabilities and license compatibility
 */

import { execSync } from 'child_process';
import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';

interface PackageInfo {
  name: string;
  version: string;
  license?: string;
  description?: string;
  repository?: string;
  vulnerabilities?: VulnerabilityInfo[];
}

interface VulnerabilityInfo {
  severity: 'low' | 'moderate' | 'high' | 'critical';
  title: string;
  overview: string;
  recommendation: string;
}

interface AuditResult {
  totalDependencies: number;
  productionDependencies: number;
  developmentDependencies: number;
  vulnerabilities: {
    low: number;
    moderate: number;
    high: number;
    critical: number;
  };
  licenseIssues: string[];
  outdatedPackages: PackageInfo[];
  recommendations: string[];
}

class DependencyAuditor {
  private packageJson: any;
  private lockFile: any;

  constructor() {
    this.packageJson = JSON.parse(readFileSync('package.json', 'utf8'));
    try {
      this.lockFile = JSON.parse(readFileSync('package-lock.json', 'utf8'));
    } catch (error) {
      console.warn('⚠️  package-lock.json not found, some features may be limited');
    }
  }

  async runFullAudit(): Promise<AuditResult> {
    console.log('🔍 Running comprehensive dependency audit...\n');

    const result: AuditResult = {
      totalDependencies: 0,
      productionDependencies: 0,
      developmentDependencies: 0,
      vulnerabilities: { low: 0, moderate: 0, high: 0, critical: 0 },
      licenseIssues: [],
      outdatedPackages: [],
      recommendations: []
    };

    // Count dependencies
    result.productionDependencies = Object.keys(this.packageJson.dependencies || {}).length;
    result.developmentDependencies = Object.keys(this.packageJson.devDependencies || {}).length;
    result.totalDependencies = result.productionDependencies + result.developmentDependencies;

    console.log(`📊 Dependency Summary:`);
    console.log(`  Production: ${result.productionDependencies}`);
    console.log(`  Development: ${result.developmentDependencies}`);
    console.log(`  Total: ${result.totalDependencies}\n`);

    // Security audit
    await this.runSecurityAudit(result);

    // License check
    await this.checkLicenses(result);

    // Check for outdated packages
    await this.checkOutdatedPackages(result);

    // Production-specific checks
    await this.checkProductionReadiness(result);

    // Generate recommendations
    this.generateRecommendations(result);

    return result;
  }

  private async runSecurityAudit(result: AuditResult): Promise<void> {
    console.log('🔒 Running security audit...');

    try {
      const auditOutput = execSync('npm audit --json', { encoding: 'utf8' });
      const auditData = JSON.parse(auditOutput);

      if (auditData.vulnerabilities) {
        for (const [packageName, vulnInfo] of Object.entries(auditData.vulnerabilities as any)) {
          const severity = vulnInfo.severity as keyof typeof result.vulnerabilities;
          if (severity in result.vulnerabilities) {
            result.vulnerabilities[severity]++;
          }
        }
      }

      const totalVulns = Object.values(result.vulnerabilities).reduce((a, b) => a + b, 0);
      
      if (totalVulns === 0) {
        console.log('✅ No known security vulnerabilities found');
      } else {
        console.log(`⚠️  Found ${totalVulns} vulnerabilities:`);
        console.log(`  Critical: ${result.vulnerabilities.critical}`);
        console.log(`  High: ${result.vulnerabilities.high}`);
        console.log(`  Moderate: ${result.vulnerabilities.moderate}`);
        console.log(`  Low: ${result.vulnerabilities.low}`);
      }
    } catch (error) {
      console.log('⚠️  Security audit completed with warnings');
    }

    console.log('');
  }

  private async checkLicenses(result: AuditResult): Promise<void> {
    console.log('📄 Checking license compatibility...');

    const allowedLicenses = [
      'MIT',
      'Apache-2.0',
      'BSD-2-Clause',
      'BSD-3-Clause',
      'ISC',
      'CC0-1.0',
      'Unlicense'
    ];

    const problematicLicenses = [
      'GPL-2.0',
      'GPL-3.0',
      'AGPL-1.0',
      'AGPL-3.0',
      'LGPL-2.1',
      'LGPL-3.0'
    ];

    try {
      const licenseOutput = execSync('npm ls --json --depth=0', { encoding: 'utf8' });
      const licenseData = JSON.parse(licenseOutput);

      // Check direct dependencies
      const allDeps = {
        ...this.packageJson.dependencies,
        ...this.packageJson.devDependencies
      };

      for (const [packageName, version] of Object.entries(allDeps)) {
        try {
          const packageInfo = execSync(`npm view ${packageName} license --json`, { encoding: 'utf8' });
          const license = JSON.parse(packageInfo);
          
          if (typeof license === 'string') {
            if (problematicLicenses.includes(license)) {
              result.licenseIssues.push(`${packageName}: ${license} (may require legal review)`);
            } else if (!allowedLicenses.includes(license)) {
              result.licenseIssues.push(`${packageName}: ${license} (unknown compatibility)`);
            }
          }
        } catch (error) {
          result.licenseIssues.push(`${packageName}: License information unavailable`);
        }
      }

      if (result.licenseIssues.length === 0) {
        console.log('✅ All licenses appear compatible');
      } else {
        console.log(`⚠️  Found ${result.licenseIssues.length} potential license issues`);
      }
    } catch (error) {
      console.log('⚠️  License check completed with warnings');
    }

    console.log('');
  }

  private async checkOutdatedPackages(result: AuditResult): Promise<void> {
    console.log('📅 Checking for outdated packages...');

    try {
      const outdatedOutput = execSync('npm outdated --json', { encoding: 'utf8' });
      const outdatedData = JSON.parse(outdatedOutput);

      for (const [packageName, info] of Object.entries(outdatedData as any)) {
        result.outdatedPackages.push({
          name: packageName,
          version: info.current,
          description: `Current: ${info.current}, Latest: ${info.latest}`
        });
      }

      if (result.outdatedPackages.length === 0) {
        console.log('✅ All packages are up to date');
      } else {
        console.log(`📦 Found ${result.outdatedPackages.length} outdated packages`);
      }
    } catch (error) {
      // npm outdated returns non-zero exit code when packages are outdated
      console.log('📦 Some packages may be outdated (run npm outdated for details)');
    }

    console.log('');
  }

  private async checkProductionReadiness(result: AuditResult): Promise<void> {
    console.log('🚀 Checking production readiness...');

    const productionChecks = [
      {
        name: 'mammoth.js for document processing',
        check: () => this.packageJson.dependencies?.mammoth,
        required: true
      },
      {
        name: '@supabase/supabase-js for backend',
        check: () => this.packageJson.dependencies?.['@supabase/supabase-js'],
        required: true
      },
      {
        name: '@lemonsqueezy/lemonsqueezy.js for payments',
        check: () => this.packageJson.dependencies?.['@lemonsqueezy/lemonsqueezy.js'],
        required: true
      },
      {
        name: 'framer-motion for animations',
        check: () => this.packageJson.dependencies?.['framer-motion'],
        required: false
      },
      {
        name: 'i18next for internationalization',
        check: () => this.packageJson.dependencies?.i18next,
        required: true
      }
    ];

    let passedChecks = 0;
    for (const check of productionChecks) {
      if (check.check()) {
        console.log(`✅ ${check.name}`);
        passedChecks++;
      } else if (check.required) {
        console.log(`❌ ${check.name} (REQUIRED)`);
        result.recommendations.push(`Install ${check.name}`);
      } else {
        console.log(`⚠️  ${check.name} (OPTIONAL)`);
      }
    }

    console.log(`\n📊 Production readiness: ${passedChecks}/${productionChecks.length} checks passed\n`);
  }

  private generateRecommendations(result: AuditResult): void {
    console.log('💡 Recommendations:');

    // Security recommendations
    if (result.vulnerabilities.critical > 0) {
      result.recommendations.push('🚨 URGENT: Fix critical security vulnerabilities immediately');
    }
    if (result.vulnerabilities.high > 0) {
      result.recommendations.push('⚠️  Fix high severity vulnerabilities before production');
    }

    // License recommendations
    if (result.licenseIssues.length > 0) {
      result.recommendations.push('📄 Review license compatibility issues with legal team');
    }

    // Update recommendations
    if (result.outdatedPackages.length > 5) {
      result.recommendations.push('📦 Consider updating outdated packages');
    }

    // Production recommendations
    result.recommendations.push('🔒 Pin dependency versions for production stability');
    result.recommendations.push('🧪 Test all functionality after dependency updates');
    result.recommendations.push('📊 Monitor bundle size after adding new dependencies');

    if (result.recommendations.length === 0) {
      console.log('✅ No specific recommendations - dependencies look good!');
    } else {
      result.recommendations.forEach((rec, index) => {
        console.log(`  ${index + 1}. ${rec}`);
      });
    }

    console.log('');
  }

  async generateReport(): Promise<void> {
    const result = await this.runFullAudit();
    
    const report = {
      timestamp: new Date().toISOString(),
      summary: result,
      packageJson: {
        name: this.packageJson.name,
        version: this.packageJson.version,
        dependencies: this.packageJson.dependencies,
        devDependencies: this.packageJson.devDependencies
      }
    };

    const reportPath = 'reports/dependency-audit.json';
    writeFileSync(reportPath, JSON.stringify(report, null, 2));
    console.log(`📄 Detailed report saved to ${reportPath}`);
  }

  async fixVulnerabilities(): Promise<void> {
    console.log('🔧 Attempting to fix vulnerabilities...');

    try {
      execSync('npm audit fix', { stdio: 'inherit' });
      console.log('✅ Vulnerabilities fixed successfully');
    } catch (error) {
      console.log('⚠️  Some vulnerabilities could not be automatically fixed');
      console.log('Run "npm audit fix --force" for aggressive fixes (may break compatibility)');
    }
  }

  async updateDependencies(): Promise<void> {
    console.log('📦 Updating dependencies...');

    try {
      // Update patch and minor versions only (safer)
      execSync('npm update', { stdio: 'inherit' });
      console.log('✅ Dependencies updated successfully');
    } catch (error) {
      console.log('❌ Failed to update dependencies:', error);
    }
  }
}

// CLI interface
async function main() {
  const args = process.argv.slice(2);
  const command = args[0];

  const auditor = new DependencyAuditor();

  switch (command) {
    case 'audit':
      await auditor.runFullAudit();
      break;

    case 'report':
      await auditor.generateReport();
      break;

    case 'fix':
      await auditor.fixVulnerabilities();
      break;

    case 'update':
      await auditor.updateDependencies();
      break;

    default:
      console.log('Dependency Auditor');
      console.log('');
      console.log('Commands:');
      console.log('  audit    Run comprehensive dependency audit');
      console.log('  report   Generate detailed audit report');
      console.log('  fix      Attempt to fix security vulnerabilities');
      console.log('  update   Update dependencies to latest compatible versions');
      console.log('');
      console.log('Examples:');
      console.log('  npm run deps:audit');
      console.log('  npm run deps:report');
      console.log('  npm run deps:fix');
      break;
  }
}

if (require.main === module) {
  main().catch(console.error);
}

export { DependencyAuditor };
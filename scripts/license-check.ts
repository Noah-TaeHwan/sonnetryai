#!/usr/bin/env tsx

/**
 * License Compatibility Checker
 * Ensures all dependencies have compatible licenses for commercial use
 */

import { execSync } from 'child_process';
import { writeFileSync } from 'fs';

interface LicenseInfo {
  package: string;
  version: string;
  license: string;
  licenseFile?: string;
  repository?: string;
  compatibility: 'compatible' | 'review-required' | 'incompatible' | 'unknown';
  notes?: string;
}

interface LicenseReport {
  timestamp: string;
  totalPackages: number;
  compatible: number;
  reviewRequired: number;
  incompatible: number;
  unknown: number;
  packages: LicenseInfo[];
  recommendations: string[];
}

class LicenseChecker {
  private compatibleLicenses = [
    'MIT',
    'Apache-2.0',
    'BSD-2-Clause',
    'BSD-3-Clause',
    'ISC',
    'CC0-1.0',
    'Unlicense',
    '0BSD',
    'BSD',
    'Apache',
    'X11'
  ];

  private reviewRequiredLicenses = [
    'LGPL-2.1',
    'LGPL-3.0',
    'MPL-2.0',
    'EPL-1.0',
    'EPL-2.0',
    'CDDL-1.0',
    'CDDL-1.1',
    'CPL-1.0'
  ];

  private incompatibleLicenses = [
    'GPL-2.0',
    'GPL-3.0',
    'AGPL-1.0',
    'AGPL-3.0',
    'SSPL-1.0',
    'OSL-3.0',
    'EUPL-1.1',
    'EUPL-1.2'
  ];

  async checkAllLicenses(): Promise<LicenseReport> {
    console.log('📄 Checking license compatibility for all dependencies...\n');

    const report: LicenseReport = {
      timestamp: new Date().toISOString(),
      totalPackages: 0,
      compatible: 0,
      reviewRequired: 0,
      incompatible: 0,
      unknown: 0,
      packages: [],
      recommendations: []
    };

    try {
      // Get all dependencies with their licenses
      const licenseData = await this.getAllLicenses();
      
      for (const [packageName, info] of Object.entries(licenseData)) {
        const licenseInfo = this.analyzeLicense(packageName, info as any);
        report.packages.push(licenseInfo);

        // Count by compatibility
        switch (licenseInfo.compatibility) {
          case 'compatible':
            report.compatible++;
            break;
          case 'review-required':
            report.reviewRequired++;
            break;
          case 'incompatible':
            report.incompatible++;
            break;
          case 'unknown':
            report.unknown++;
            break;
        }
      }

      report.totalPackages = report.packages.length;
      this.generateRecommendations(report);
      this.printReport(report);

      return report;
    } catch (error) {
      console.error('❌ Failed to check licenses:', error);
      throw error;
    }
  }

  private async getAllLicenses(): Promise<Record<string, any>> {
    try {
      // Use npm ls to get all dependencies
      const output = execSync('npm ls --json --all --depth=0', { encoding: 'utf8' });
      const data = JSON.parse(output);
      
      const licenses: Record<string, any> = {};
      
      // Process dependencies
      if (data.dependencies) {
        for (const [packageName, info] of Object.entries(data.dependencies as any)) {
          try {
            const licenseOutput = execSync(`npm view ${packageName} license repository --json`, { 
              encoding: 'utf8',
              timeout: 5000 
            });
            const licenseData = JSON.parse(licenseOutput);
            
            licenses[packageName] = {
              version: info.version,
              license: licenseData.license || 'Unknown',
              repository: licenseData.repository?.url || licenseData.repository
            };
          } catch (error) {
            licenses[packageName] = {
              version: info.version,
              license: 'Unknown',
              repository: null
            };
          }
        }
      }

      return licenses;
    } catch (error) {
      console.error('Failed to get license information:', error);
      return {};
    }
  }

  private analyzeLicense(packageName: string, info: any): LicenseInfo {
    const license = info.license || 'Unknown';
    let compatibility: LicenseInfo['compatibility'] = 'unknown';
    let notes: string | undefined;

    // Normalize license string
    const normalizedLicense = this.normalizeLicense(license);

    if (this.isCompatibleLicense(normalizedLicense)) {
      compatibility = 'compatible';
    } else if (this.isReviewRequiredLicense(normalizedLicense)) {
      compatibility = 'review-required';
      notes = 'Requires legal review for commercial use';
    } else if (this.isIncompatibleLicense(normalizedLicense)) {
      compatibility = 'incompatible';
      notes = 'May not be compatible with commercial use';
    } else if (license === 'Unknown' || !license) {
      compatibility = 'unknown';
      notes = 'License information not available';
    } else {
      compatibility = 'unknown';
      notes = `Unknown license type: ${license}`;
    }

    return {
      package: packageName,
      version: info.version,
      license: license,
      repository: info.repository,
      compatibility,
      notes
    };
  }

  private normalizeLicense(license: string): string {
    if (!license || license === 'Unknown') return 'Unknown';
    
    // Handle common variations
    const normalized = license
      .replace(/\s+/g, ' ')
      .replace(/\(.*?\)/g, '') // Remove parenthetical info
      .trim()
      .toUpperCase();

    // Map common variations
    const mappings: Record<string, string> = {
      'APACHE': 'Apache-2.0',
      'APACHE 2.0': 'Apache-2.0',
      'APACHE-2': 'Apache-2.0',
      'BSD': 'BSD-3-Clause',
      'BSD-3': 'BSD-3-Clause',
      'BSD-2': 'BSD-2-Clause',
      'GPL': 'GPL-3.0',
      'GPL-2': 'GPL-2.0',
      'GPL-3': 'GPL-3.0',
      'LGPL': 'LGPL-3.0',
      'LGPL-2': 'LGPL-2.1',
      'LGPL-3': 'LGPL-3.0'
    };

    return mappings[normalized] || license;
  }

  private isCompatibleLicense(license: string): boolean {
    return this.compatibleLicenses.some(compatible => 
      license.includes(compatible) || compatible.includes(license)
    );
  }

  private isReviewRequiredLicense(license: string): boolean {
    return this.reviewRequiredLicenses.some(review => 
      license.includes(review) || review.includes(license)
    );
  }

  private isIncompatibleLicense(license: string): boolean {
    return this.incompatibleLicenses.some(incompatible => 
      license.includes(incompatible) || incompatible.includes(license)
    );
  }

  private generateRecommendations(report: LicenseReport): void {
    if (report.incompatible > 0) {
      report.recommendations.push('🚨 URGENT: Remove or replace packages with incompatible licenses');
    }

    if (report.reviewRequired > 0) {
      report.recommendations.push('⚖️  Have legal team review packages requiring license review');
    }

    if (report.unknown > 0) {
      report.recommendations.push('🔍 Investigate packages with unknown licenses');
    }

    if (report.incompatible === 0 && report.reviewRequired === 0 && report.unknown === 0) {
      report.recommendations.push('✅ All licenses appear compatible for commercial use');
    }

    report.recommendations.push('📄 Keep license information updated in documentation');
    report.recommendations.push('🔄 Re-run license check after adding new dependencies');
  }

  private printReport(report: LicenseReport): void {
    console.log('📊 License Compatibility Report');
    console.log('================================');
    console.log(`Total packages: ${report.totalPackages}`);
    console.log(`Compatible: ${report.compatible} (${((report.compatible / report.totalPackages) * 100).toFixed(1)}%)`);
    console.log(`Review required: ${report.reviewRequired}`);
    console.log(`Incompatible: ${report.incompatible}`);
    console.log(`Unknown: ${report.unknown}`);
    console.log('');

    // Show problematic packages
    const problematic = report.packages.filter(p => 
      p.compatibility === 'incompatible' || p.compatibility === 'review-required'
    );

    if (problematic.length > 0) {
      console.log('⚠️  Packages requiring attention:');
      problematic.forEach(pkg => {
        const icon = pkg.compatibility === 'incompatible' ? '❌' : '⚠️ ';
        console.log(`  ${icon} ${pkg.package}@${pkg.version}: ${pkg.license}`);
        if (pkg.notes) {
          console.log(`     ${pkg.notes}`);
        }
      });
      console.log('');
    }

    // Show unknown licenses
    const unknown = report.packages.filter(p => p.compatibility === 'unknown');
    if (unknown.length > 0) {
      console.log('❓ Packages with unknown licenses:');
      unknown.forEach(pkg => {
        console.log(`  ❓ ${pkg.package}@${pkg.version}: ${pkg.license}`);
      });
      console.log('');
    }

    // Show recommendations
    console.log('💡 Recommendations:');
    report.recommendations.forEach((rec, index) => {
      console.log(`  ${index + 1}. ${rec}`);
    });
  }

  async generateLicenseFile(): Promise<void> {
    console.log('📄 Generating LICENSE-THIRD-PARTY file...');

    const report = await this.checkAllLicenses();
    
    let licenseContent = `# Third-Party Licenses

This file contains the licenses of all third-party dependencies used in SonnetryAI.

Generated on: ${new Date().toISOString()}
Total packages: ${report.totalPackages}

## Compatible Licenses (${report.compatible} packages)

`;

    const compatible = report.packages.filter(p => p.compatibility === 'compatible');
    compatible.forEach(pkg => {
      licenseContent += `### ${pkg.package}@${pkg.version}
- License: ${pkg.license}
- Repository: ${pkg.repository || 'Not specified'}

`;
    });

    if (report.reviewRequired > 0) {
      licenseContent += `## Licenses Requiring Review (${report.reviewRequired} packages)

`;
      const reviewRequired = report.packages.filter(p => p.compatibility === 'review-required');
      reviewRequired.forEach(pkg => {
        licenseContent += `### ${pkg.package}@${pkg.version}
- License: ${pkg.license}
- Repository: ${pkg.repository || 'Not specified'}
- Notes: ${pkg.notes}

`;
      });
    }

    writeFileSync('LICENSE-THIRD-PARTY.md', licenseContent);
    console.log('✅ LICENSE-THIRD-PARTY.md generated');
  }

  async saveReport(filename?: string): Promise<void> {
    const report = await this.checkAllLicenses();
    const reportFile = filename || `license-report-${new Date().toISOString().split('T')[0]}.json`;
    
    writeFileSync(reportFile, JSON.stringify(report, null, 2));
    console.log(`📄 License report saved to ${reportFile}`);
  }
}

// CLI interface
async function main() {
  const args = process.argv.slice(2);
  const command = args[0];

  const checker = new LicenseChecker();

  switch (command) {
    case 'check':
      await checker.checkAllLicenses();
      break;

    case 'report':
      const filename = args[1];
      await checker.saveReport(filename);
      break;

    case 'generate':
      await checker.generateLicenseFile();
      break;

    default:
      console.log('License Compatibility Checker');
      console.log('');
      console.log('Commands:');
      console.log('  check      Check license compatibility of all dependencies');
      console.log('  report     Generate detailed license report (JSON)');
      console.log('  generate   Generate LICENSE-THIRD-PARTY.md file');
      console.log('');
      console.log('Examples:');
      console.log('  npm run license:check');
      console.log('  npm run license:report');
      console.log('  npm run license:generate');
      break;
  }
}

if (require.main === module) {
  main().catch(console.error);
}

export { LicenseChecker };
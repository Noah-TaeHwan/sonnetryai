#!/usr/bin/env tsx

/**
 * Security check script
 * Performs comprehensive security validation for the application
 */

import { execSync } from 'child_process';
import { readFileSync, existsSync } from 'fs';
import { join } from 'path';
import { validateSecurityConfig } from '../app/lib/security-headers';

interface SecurityCheck {
  name: string;
  description: string;
  check: () => Promise<SecurityCheckResult>;
}

interface SecurityCheckResult {
  passed: boolean;
  message: string;
  severity: 'info' | 'warning' | 'error';
  recommendation?: string;
}

class SecurityChecker {
  private checks: SecurityCheck[] = [
    {
      name: 'Environment Variables',
      description: 'Check for exposed sensitive environment variables',
      check: this.checkEnvironmentVariables.bind(this),
    },
    {
      name: 'Dependencies',
      description: 'Check for known security vulnerabilities in dependencies',
      check: this.checkDependencies.bind(this),
    },
    {
      name: 'Security Headers',
      description: 'Validate security headers configuration',
      check: this.checkSecurityHeaders.bind(this),
    },
    {
      name: 'API Keys',
      description: 'Check for hardcoded API keys in source code',
      check: this.checkHardcodedSecrets.bind(this),
    },
    {
      name: 'HTTPS Configuration',
      description: 'Verify HTTPS and TLS configuration',
      check: this.checkHTTPSConfiguration.bind(this),
    },
    {
      name: 'File Permissions',
      description: 'Check file permissions for sensitive files',
      check: this.checkFilePermissions.bind(this),
    },
    {
      name: 'CORS Configuration',
      description: 'Validate CORS settings',
      check: this.checkCORSConfiguration.bind(this),
    },
    {
      name: 'Input Validation',
      description: 'Check for proper input validation patterns',
      check: this.checkInputValidation.bind(this),
    },
  ];

  async runAllChecks(): Promise<void> {
    console.log('🔒 Running security checks...\n');

    const results: Array<{ check: SecurityCheck; result: SecurityCheckResult }> = [];
    let hasErrors = false;
    let hasWarnings = false;

    for (const check of this.checks) {
      console.log(`🔍 ${check.name}: ${check.description}`);
      
      try {
        const result = await check.check();
        results.push({ check, result });

        const icon = result.passed ? '✅' : result.severity === 'error' ? '❌' : '⚠️';
        console.log(`   ${icon} ${result.message}`);
        
        if (result.recommendation) {
          console.log(`   💡 ${result.recommendation}`);
        }

        if (!result.passed) {
          if (result.severity === 'error') {
            hasErrors = true;
          } else if (result.severity === 'warning') {
            hasWarnings = true;
          }
        }
      } catch (error) {
        console.log(`   ❌ Check failed: ${error}`);
        hasErrors = true;
      }
      
      console.log('');
    }

    // Summary
    this.printSummary(results, hasErrors, hasWarnings);

    if (hasErrors) {
      process.exit(1);
    }
  }

  private async checkEnvironmentVariables(): Promise<SecurityCheckResult> {
    const sensitivePatterns = [
      /password/i,
      /secret/i,
      /key/i,
      /token/i,
      /auth/i,
    ];

    const envFiles = ['.env', '.env.local', '.env.development', '.env.staging', '.env.production'];
    const issues: string[] = [];

    for (const envFile of envFiles) {
      if (!existsSync(envFile)) continue;

      const content = readFileSync(envFile, 'utf8');
      const lines = content.split('\n');

      lines.forEach((line, index) => {
        if (line.trim() && !line.startsWith('#')) {
          const [key, value] = line.split('=');
          
          // Check for empty sensitive variables
          if (sensitivePatterns.some(pattern => pattern.test(key)) && (!value || value.trim() === '')) {
            issues.push(`${envFile}:${index + 1} - Empty sensitive variable: ${key}`);
          }
          
          // Check for placeholder values
          if (value && (value.includes('your_') || value.includes('placeholder'))) {
            issues.push(`${envFile}:${index + 1} - Placeholder value detected: ${key}`);
          }
        }
      });
    }

    return {
      passed: issues.length === 0,
      message: issues.length === 0 
        ? 'Environment variables properly configured'
        : `Found ${issues.length} environment variable issues`,
      severity: issues.length > 0 ? 'warning' : 'info',
      recommendation: issues.length > 0 
        ? 'Review and fix environment variable configuration'
        : undefined,
    };
  }

  private async checkDependencies(): Promise<SecurityCheckResult> {
    try {
      execSync('npm audit --audit-level=high --json', { stdio: 'pipe' });
      
      return {
        passed: true,
        message: 'No high-severity vulnerabilities found',
        severity: 'info',
      };
    } catch (error) {
      const output = error.stdout?.toString() || '';
      
      try {
        const auditResult = JSON.parse(output);
        const vulnerabilities = auditResult.metadata?.vulnerabilities || {};
        const high = vulnerabilities.high || 0;
        const critical = vulnerabilities.critical || 0;

        if (critical > 0 || high > 0) {
          return {
            passed: false,
            message: `Found ${critical} critical and ${high} high-severity vulnerabilities`,
            severity: critical > 0 ? 'error' : 'warning',
            recommendation: 'Run "npm audit fix" to resolve vulnerabilities',
          };
        }
      } catch (parseError) {
        // Fallback if JSON parsing fails
      }

      return {
        passed: false,
        message: 'Dependency audit failed',
        severity: 'warning',
        recommendation: 'Run "npm audit" manually to check for vulnerabilities',
      };
    }
  }

  private async checkSecurityHeaders(): Promise<SecurityCheckResult> {
    try {
      const validation = validateSecurityConfig();
      
      return {
        passed: validation.isValid,
        message: validation.isValid 
          ? 'Security headers properly configured'
          : `Security configuration issues: ${validation.errors.join(', ')}`,
        severity: validation.isValid ? 'info' : 'error',
        recommendation: validation.isValid 
          ? undefined
          : 'Fix security configuration issues',
      };
    } catch (error) {
      return {
        passed: false,
        message: `Security headers check failed: ${error}`,
        severity: 'error',
      };
    }
  }

  private async checkHardcodedSecrets(): Promise<SecurityCheckResult> {
    const secretPatterns = [
      /sk-[a-zA-Z0-9]{48}/g, // OpenAI API keys
      /sk-ant-api03-[a-zA-Z0-9-_]{95}/g, // Anthropic API keys
      /eyJ[a-zA-Z0-9-_]+\.[a-zA-Z0-9-_]+\.[a-zA-Z0-9-_]*/g, // JWT tokens
      /[a-zA-Z0-9]{32,}/g, // Generic long strings that might be secrets
    ];

    const filesToCheck = [
      'app/**/*.ts',
      'app/**/*.tsx',
      'app/**/*.js',
      'app/**/*.jsx',
    ];

    const issues: string[] = [];

    try {
      for (const pattern of filesToCheck) {
        const files = execSync(`find . -path "./node_modules" -prune -o -name "${pattern.split('/').pop()}" -type f -print`, { encoding: 'utf8' })
          .split('\n')
          .filter(file => file && !file.includes('node_modules'));

        for (const file of files) {
          if (!existsSync(file)) continue;
          
          const content = readFileSync(file, 'utf8');
          
          for (const secretPattern of secretPatterns) {
            const matches = content.match(secretPattern);
            if (matches) {
              // Filter out common false positives
              const realSecrets = matches.filter(match => 
                !match.includes('example') &&
                !match.includes('placeholder') &&
                !match.includes('your_') &&
                match.length > 20
              );
              
              if (realSecrets.length > 0) {
                issues.push(`${file}: Potential hardcoded secret detected`);
              }
            }
          }
        }
      }

      return {
        passed: issues.length === 0,
        message: issues.length === 0 
          ? 'No hardcoded secrets detected'
          : `Found ${issues.length} potential hardcoded secrets`,
        severity: issues.length > 0 ? 'error' : 'info',
        recommendation: issues.length > 0 
          ? 'Move secrets to environment variables'
          : undefined,
      };
    } catch (error) {
      return {
        passed: false,
        message: `Hardcoded secrets check failed: ${error}`,
        severity: 'warning',
      };
    }
  }

  private async checkHTTPSConfiguration(): Promise<SecurityCheckResult> {
    const envFiles = ['.env.production', '.env.staging'];
    const issues: string[] = [];

    for (const envFile of envFiles) {
      if (!existsSync(envFile)) continue;

      const content = readFileSync(envFile, 'utf8');
      
      // Check for HTTP URLs in production/staging
      if (content.includes('http://') && !content.includes('localhost')) {
        issues.push(`${envFile}: HTTP URLs detected in production environment`);
      }
    }

    return {
      passed: issues.length === 0,
      message: issues.length === 0 
        ? 'HTTPS configuration looks good'
        : `HTTPS configuration issues found`,
      severity: issues.length > 0 ? 'error' : 'info',
      recommendation: issues.length > 0 
        ? 'Ensure all production URLs use HTTPS'
        : undefined,
    };
  }

  private async checkFilePermissions(): Promise<SecurityCheckResult> {
    const sensitiveFiles = [
      '.env',
      '.env.local',
      '.env.production',
      '.env.staging',
      'private.key',
      'cert.pem',
    ];

    const issues: string[] = [];

    for (const file of sensitiveFiles) {
      if (!existsSync(file)) continue;

      try {
        const stats = require('fs').statSync(file);
        const mode = stats.mode & parseInt('777', 8);
        
        // Check if file is readable by others (should be 600 or 644 max)
        if (mode & parseInt('044', 8)) {
          issues.push(`${file}: File is readable by others (permissions: ${mode.toString(8)})`);
        }
      } catch (error) {
        // Ignore permission check errors on Windows
        if (process.platform !== 'win32') {
          issues.push(`${file}: Could not check permissions`);
        }
      }
    }

    return {
      passed: issues.length === 0,
      message: issues.length === 0 
        ? 'File permissions are secure'
        : `File permission issues found`,
      severity: issues.length > 0 ? 'warning' : 'info',
      recommendation: issues.length > 0 
        ? 'Restrict file permissions for sensitive files (chmod 600)'
        : undefined,
    };
  }

  private async checkCORSConfiguration(): Promise<SecurityCheckResult> {
    // This would check CORS configuration in your app
    // For now, we'll check environment variables
    
    const prodEnv = '.env.production';
    if (!existsSync(prodEnv)) {
      return {
        passed: false,
        message: 'Production environment file not found',
        severity: 'warning',
      };
    }

    const content = readFileSync(prodEnv, 'utf8');
    const hasCorsConfig = content.includes('CORS_ORIGINS');

    return {
      passed: hasCorsConfig,
      message: hasCorsConfig 
        ? 'CORS configuration found'
        : 'CORS configuration not found',
      severity: hasCorsConfig ? 'info' : 'warning',
      recommendation: hasCorsConfig 
        ? undefined
        : 'Configure CORS_ORIGINS in production environment',
    };
  }

  private async checkInputValidation(): Promise<SecurityCheckResult> {
    // Check for common input validation patterns in the codebase
    const validationPatterns = [
      /zod/g,
      /joi/g,
      /yup/g,
      /validator/g,
      /sanitize/g,
    ];

    try {
      const files = execSync('find app -name "*.ts" -o -name "*.tsx"', { encoding: 'utf8' })
        .split('\n')
        .filter(file => file);

      let hasValidation = false;

      for (const file of files) {
        if (!existsSync(file)) continue;
        
        const content = readFileSync(file, 'utf8');
        
        if (validationPatterns.some(pattern => pattern.test(content))) {
          hasValidation = true;
          break;
        }
      }

      return {
        passed: hasValidation,
        message: hasValidation 
          ? 'Input validation patterns found'
          : 'No input validation patterns detected',
        severity: hasValidation ? 'info' : 'warning',
        recommendation: hasValidation 
          ? undefined
          : 'Consider adding input validation library (zod, joi, etc.)',
      };
    } catch (error) {
      return {
        passed: false,
        message: `Input validation check failed: ${error}`,
        severity: 'warning',
      };
    }
  }

  private printSummary(
    results: Array<{ check: SecurityCheck; result: SecurityCheckResult }>,
    hasErrors: boolean,
    hasWarnings: boolean
  ): void {
    console.log('📊 Security Check Summary:');
    console.log('========================');

    const passed = results.filter(r => r.result.passed).length;
    const total = results.length;

    console.log(`✅ Passed: ${passed}/${total}`);
    
    if (hasErrors) {
      const errors = results.filter(r => !r.result.passed && r.result.severity === 'error').length;
      console.log(`❌ Errors: ${errors}`);
    }
    
    if (hasWarnings) {
      const warnings = results.filter(r => !r.result.passed && r.result.severity === 'warning').length;
      console.log(`⚠️  Warnings: ${warnings}`);
    }

    console.log('');

    if (hasErrors) {
      console.log('🚨 Security issues found! Please address the errors before deploying.');
    } else if (hasWarnings) {
      console.log('⚠️  Some security recommendations available. Consider addressing them.');
    } else {
      console.log('🎉 All security checks passed!');
    }
  }
}

// CLI interface
async function main() {
  const checker = new SecurityChecker();
  await checker.runAllChecks();
}

if (require.main === module) {
  main().catch(console.error);
}

export { SecurityChecker };
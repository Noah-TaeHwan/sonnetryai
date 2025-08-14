#!/usr/bin/env tsx

/**
 * Environment validation script
 * Validates that all required environment variables are properly configured
 */

import { readFileSync, existsSync } from 'fs';
import { join } from 'path';

type Environment = 'development' | 'staging' | 'production';

interface ValidationRule {
  name: string;
  required: boolean;
  environments: Environment[];
  pattern?: RegExp;
  description: string;
}

const validationRules: ValidationRule[] = [
  // Supabase Configuration
  {
    name: 'SUPABASE_URL',
    required: true,
    environments: ['development', 'staging', 'production'],
    pattern: /^https?:\/\/.+/,
    description: 'Supabase project URL'
  },
  {
    name: 'SUPABASE_ANON_KEY',
    required: true,
    environments: ['development', 'staging', 'production'],
    pattern: /^eyJ[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+\.[A-Za-z0-9-_]*$/,
    description: 'Supabase anonymous key (JWT format)'
  },
  {
    name: 'SUPABASE_SERVICE_ROLE_KEY',
    required: false,
    environments: ['development', 'staging', 'production'],
    pattern: /^eyJ[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+\.[A-Za-z0-9-_]*$/,
    description: 'Supabase service role key (JWT format)'
  },

  // AI Services
  {
    name: 'ANTHROPIC_API_KEY',
    required: true,
    environments: ['staging', 'production'],
    pattern: /^sk-ant-api03-[A-Za-z0-9-_]+$/,
    description: 'Anthropic Claude API key'
  },

  // Payment Services
  {
    name: 'LEMON_SQUEEZY_API_KEY',
    required: true,
    environments: ['production'],
    pattern: /^[A-Za-z0-9-_]+$/,
    description: 'Lemon Squeezy API key'
  },
  {
    name: 'LEMON_SQUEEZY_WEBHOOK_SECRET',
    required: true,
    environments: ['production'],
    description: 'Lemon Squeezy webhook secret'
  },

  // Cache Services
  {
    name: 'REDIS_URL',
    required: true,
    environments: ['staging', 'production'],
    pattern: /^redis:\/\/.+/,
    description: 'Redis connection URL'
  },

  // Monitoring
  {
    name: 'SENTRY_DSN',
    required: false,
    environments: ['staging', 'production'],
    pattern: /^https:\/\/[a-f0-9]+@[a-z0-9]+\.ingest\.sentry\.io\/[0-9]+$/,
    description: 'Sentry DSN for error tracking'
  },

  // Security
  {
    name: 'CORS_ORIGINS',
    required: true,
    environments: ['production'],
    description: 'Allowed CORS origins (comma-separated)'
  }
];

class EnvironmentValidator {
  private environment: Environment;
  private envVars: Record<string, string>;
  private errors: string[] = [];
  private warnings: string[] = [];

  constructor(environment: Environment) {
    this.environment = environment;
    this.envVars = this.loadEnvironmentVariables();
  }

  private loadEnvironmentVariables(): Record<string, string> {
    const envFile = `.env.${this.environment}`;
    
    if (!existsSync(envFile)) {
      throw new Error(`Environment file ${envFile} not found`);
    }

    const envContent = readFileSync(envFile, 'utf8');
    const envVars: Record<string, string> = {};

    envContent.split('\n').forEach(line => {
      line = line.trim();
      if (line && !line.startsWith('#') && line.includes('=')) {
        const [key, ...valueParts] = line.split('=');
        const value = valueParts.join('=');
        envVars[key] = value;
      }
    });

    return envVars;
  }

  validate(): boolean {
    console.log(`🔍 Validating ${this.environment} environment configuration...`);

    for (const rule of validationRules) {
      if (!rule.environments.includes(this.environment)) {
        continue;
      }

      this.validateRule(rule);
    }

    this.printResults();
    return this.errors.length === 0;
  }

  private validateRule(rule: ValidationRule): void {
    const value = this.envVars[rule.name];

    // Check if required variable is missing
    if (rule.required && (!value || value.trim() === '')) {
      this.errors.push(`❌ ${rule.name} is required but not set`);
      return;
    }

    // Check if variable is set but empty
    if (value && value.trim() === '') {
      this.warnings.push(`⚠️  ${rule.name} is set but empty`);
      return;
    }

    // Check if variable contains placeholder values
    if (value && (value.includes('your_') || value.includes('placeholder'))) {
      this.errors.push(`❌ ${rule.name} contains placeholder value: ${value}`);
      return;
    }

    // Validate pattern if provided
    if (value && rule.pattern && !rule.pattern.test(value)) {
      this.errors.push(`❌ ${rule.name} does not match expected format`);
      return;
    }

    // Success
    if (value) {
      console.log(`✅ ${rule.name}: configured`);
    }
  }

  private printResults(): void {
    console.log('\n📊 Validation Results:');
    
    if (this.warnings.length > 0) {
      console.log('\n⚠️  Warnings:');
      this.warnings.forEach(warning => console.log(`  ${warning}`));
    }

    if (this.errors.length > 0) {
      console.log('\n❌ Errors:');
      this.errors.forEach(error => console.log(`  ${error}`));
      console.log('\n💡 Tips:');
      console.log('  - Copy values from your actual service dashboards');
      console.log('  - Ensure API keys have the correct permissions');
      console.log('  - Check that URLs are accessible from your deployment environment');
    } else {
      console.log('\n✅ All validations passed!');
    }
  }

  generateTemplate(): void {
    console.log(`\n📝 Environment template for ${this.environment}:`);
    console.log('# Copy this template and fill in your actual values\n');

    const relevantRules = validationRules.filter(rule => 
      rule.environments.includes(this.environment)
    );

    relevantRules.forEach(rule => {
      const required = rule.required ? ' (REQUIRED)' : ' (OPTIONAL)';
      console.log(`# ${rule.description}${required}`);
      console.log(`${rule.name}=your_${rule.name.toLowerCase()}_here`);
      console.log('');
    });
  }
}

// CLI interface
async function main() {
  const args = process.argv.slice(2);
  const command = args[0];
  const environment = args[1] as Environment;

  if (command === 'template') {
    if (!environment || !['development', 'staging', 'production'].includes(environment)) {
      console.error('Usage: npm run env:validate template <environment>');
      console.error('Environments: development, staging, production');
      process.exit(1);
    }

    const validator = new EnvironmentValidator(environment);
    validator.generateTemplate();
    return;
  }

  if (!environment || !['development', 'staging', 'production'].includes(environment)) {
    console.error('Usage: npm run env:validate <environment>');
    console.error('       npm run env:validate template <environment>');
    console.error('Environments: development, staging, production');
    process.exit(1);
  }

  try {
    const validator = new EnvironmentValidator(environment);
    const isValid = validator.validate();

    if (!isValid) {
      process.exit(1);
    }
  } catch (error) {
    console.error('❌ Validation failed:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  main().catch(console.error);
}

export { EnvironmentValidator };
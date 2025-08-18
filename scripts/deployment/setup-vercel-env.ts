#!/usr/bin/env tsx

/**
 * Vercel Environment Setup Script
 * Automatically configures environment variables for Vercel deployments
 */

import { execSync } from 'child_process';
import { readFileSync, existsSync } from 'fs';
import { join } from 'path';

type Environment = 'development' | 'preview' | 'production';

interface VercelEnvVar {
  key: string;
  value: string;
  target: Environment[];
  type: 'plain' | 'secret';
}

class VercelEnvironmentSetup {
  private projectId: string;
  private teamId?: string;

  constructor(projectId?: string, teamId?: string) {
    this.projectId = projectId || this.getProjectId();
    this.teamId = teamId;
  }

  private getProjectId(): string {
    try {
      const vercelConfig = JSON.parse(readFileSync('.vercel/project.json', 'utf8'));
      return vercelConfig.projectId;
    } catch (error) {
      throw new Error('Vercel project not found. Run "vercel link" first.');
    }
  }

  private loadEnvironmentFile(environment: string): Record<string, string> {
    const envFile = `.env.${environment}`;
    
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

  private isSecretVariable(key: string): boolean {
    const secretPatterns = [
      'API_KEY',
      'SECRET',
      'PASSWORD',
      'TOKEN',
      'PRIVATE',
      'DSN'
    ];

    return secretPatterns.some(pattern => key.includes(pattern));
  }

  private getTargetEnvironments(key: string): Environment[] {
    // Client-side variables (VITE_ prefix) go to all environments
    if (key.startsWith('VITE_')) {
      return ['development', 'preview', 'production'];
    }

    // Server-side secrets typically only for preview and production
    if (this.isSecretVariable(key)) {
      return ['preview', 'production'];
    }

    // Default to all environments
    return ['development', 'preview', 'production'];
  }

  private async setVercelEnvVar(envVar: VercelEnvVar): Promise<void> {
    const targets = envVar.target.join(',');
    const teamFlag = this.teamId ? `--team ${this.teamId}` : '';
    
    try {
      const command = `vercel env add ${envVar.key} ${teamFlag} --force`;
      console.log(`Setting ${envVar.key} for ${targets}...`);
      
      // Use echo to pipe the value to vercel env add
      execSync(`echo "${envVar.value}" | ${command}`, {
        stdio: ['pipe', 'pipe', 'inherit'],
        input: `${targets}\n`
      });
      
      console.log(`✅ ${envVar.key} set successfully`);
    } catch (error) {
      console.error(`❌ Failed to set ${envVar.key}:`, error);
    }
  }

  async setupEnvironment(environment: string): Promise<void> {
    console.log(`🚀 Setting up Vercel environment variables for ${environment}...`);

    const envVars = this.loadEnvironmentFile(environment);
    const vercelEnvVars: VercelEnvVar[] = [];

    // Convert environment variables to Vercel format
    for (const [key, value] of Object.entries(envVars)) {
      // Skip placeholder values
      if (value.includes('your_') || value.includes('placeholder')) {
        console.warn(`⚠️  Skipping ${key} (contains placeholder value)`);
        continue;
      }

      // Skip empty values
      if (!value.trim()) {
        console.warn(`⚠️  Skipping ${key} (empty value)`);
        continue;
      }

      vercelEnvVars.push({
        key,
        value,
        target: this.getTargetEnvironments(key),
        type: this.isSecretVariable(key) ? 'secret' : 'plain'
      });
    }

    // Set environment variables
    for (const envVar of vercelEnvVars) {
      await this.setVercelEnvVar(envVar);
    }

    console.log(`\n✅ Environment setup complete for ${environment}`);
    console.log(`📊 Set ${vercelEnvVars.length} environment variables`);
  }

  async listEnvironmentVariables(): Promise<void> {
    const teamFlag = this.teamId ? `--team ${this.teamId}` : '';
    
    try {
      console.log('📋 Current Vercel environment variables:');
      execSync(`vercel env ls ${teamFlag}`, { stdio: 'inherit' });
    } catch (error) {
      console.error('❌ Failed to list environment variables:', error);
    }
  }

  async removeEnvironmentVariable(key: string): Promise<void> {
    const teamFlag = this.teamId ? `--team ${this.teamId}` : '';
    
    try {
      console.log(`🗑️  Removing ${key}...`);
      execSync(`vercel env rm ${key} ${teamFlag}`, { stdio: 'inherit' });
      console.log(`✅ ${key} removed successfully`);
    } catch (error) {
      console.error(`❌ Failed to remove ${key}:`, error);
    }
  }

  generateVercelJson(): void {
    const vercelConfig = {
      "buildCommand": "npm run build",
      "outputDirectory": "build",
      "installCommand": "npm ci",
      "framework": "remix",
      "functions": {
        "app/routes/api.*.tsx": {
          "maxDuration": 30
        }
      },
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
            }
          ]
        }
      ],
      "rewrites": [
        {
          "source": "/api/(.*)",
          "destination": "/api/$1"
        }
      ]
    };

    console.log('📝 Recommended vercel.json configuration:');
    console.log(JSON.stringify(vercelConfig, null, 2));
  }
}

// CLI interface
async function main() {
  const args = process.argv.slice(2);
  const command = args[0];
  const environment = args[1];
  const projectId = args[2];
  const teamId = args[3];

  const setup = new VercelEnvironmentSetup(projectId, teamId);

  switch (command) {
    case 'setup':
      if (!environment || !['development', 'staging', 'production'].includes(environment)) {
        console.error('Usage: npm run vercel:env setup <environment> [projectId] [teamId]');
        console.error('Environments: development, staging, production');
        process.exit(1);
      }
      await setup.setupEnvironment(environment);
      break;

    case 'list':
      await setup.listEnvironmentVariables();
      break;

    case 'remove':
      if (!environment) {
        console.error('Usage: npm run vercel:env remove <key> [projectId] [teamId]');
        process.exit(1);
      }
      await setup.removeEnvironmentVariable(environment);
      break;

    case 'config':
      setup.generateVercelJson();
      break;

    default:
      console.log('Vercel Environment Setup');
      console.log('');
      console.log('Commands:');
      console.log('  setup <env>     Setup environment variables from .env.<env>');
      console.log('  list            List current environment variables');
      console.log('  remove <key>    Remove an environment variable');
      console.log('  config          Generate recommended vercel.json');
      console.log('');
      console.log('Examples:');
      console.log('  npm run vercel:env setup production');
      console.log('  npm run vercel:env list');
      console.log('  npm run vercel:env remove OLD_API_KEY');
      break;
  }
}

if (require.main === module) {
  main().catch(console.error);
}

export { VercelEnvironmentSetup };
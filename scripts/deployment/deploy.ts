#!/usr/bin/env tsx

/**
 * Deployment script for SonnetryAI
 * Handles environment-specific deployments and validations
 */

import { execSync } from 'child_process';
import { readFileSync, existsSync } from 'fs';
import { join } from 'path';

type Environment = 'development' | 'staging' | 'production';

interface DeploymentConfig {
  environment: Environment;
  branch: string;
  vercelProject: string;
  domain?: string;
  requiresApproval: boolean;
}

const deploymentConfigs: Record<Environment, DeploymentConfig> = {
  development: {
    environment: 'development',
    branch: 'develop',
    vercelProject: 'sonnetryai-dev',
    requiresApproval: false,
  },
  staging: {
    environment: 'staging',
    branch: 'develop',
    vercelProject: 'sonnetryai-staging',
    domain: 'staging.sonnetryai.com',
    requiresApproval: false,
  },
  production: {
    environment: 'production',
    branch: 'main',
    vercelProject: 'sonnetryai',
    domain: 'sonnetryai.com',
    requiresApproval: true,
  },
};

class DeploymentManager {
  private environment: Environment;
  private config: DeploymentConfig;

  constructor(environment: Environment) {
    this.environment = environment;
    this.config = deploymentConfigs[environment];
  }

  async deploy(): Promise<void> {
    console.log(`🚀 Starting deployment to ${this.environment}...`);

    try {
      // Pre-deployment checks
      await this.runPreDeploymentChecks();

      // Build the application
      await this.buildApplication();

      // Run tests
      await this.runTests();

      // Deploy to Vercel
      await this.deployToVercel();

      // Post-deployment verification
      await this.runPostDeploymentChecks();

      console.log(`✅ Deployment to ${this.environment} completed successfully!`);
    } catch (error) {
      console.error(`❌ Deployment to ${this.environment} failed:`, error);
      process.exit(1);
    }
  }

  private async runPreDeploymentChecks(): Promise<void> {
    console.log('🔍 Running pre-deployment checks...');

    // Check if we're on the correct branch
    const currentBranch = execSync('git branch --show-current', { encoding: 'utf8' }).trim();
    if (currentBranch !== this.config.branch) {
      throw new Error(`Expected branch ${this.config.branch}, but on ${currentBranch}`);
    }

    // Check for uncommitted changes
    const gitStatus = execSync('git status --porcelain', { encoding: 'utf8' });
    if (gitStatus.trim()) {
      throw new Error('There are uncommitted changes. Please commit or stash them.');
    }

    // Validate environment configuration
    await this.validateEnvironmentConfig();

    // Check dependencies
    await this.checkDependencies();

    console.log('✅ Pre-deployment checks passed');
  }

  private async validateEnvironmentConfig(): Promise<void> {
    const envFile = `.env.${this.environment}`;
    
    if (!existsSync(envFile)) {
      throw new Error(`Environment file ${envFile} not found`);
    }

    const envContent = readFileSync(envFile, 'utf8');
    const requiredVars = [
      'SUPABASE_URL',
      'SUPABASE_ANON_KEY',
      'ANTHROPIC_API_KEY',
    ];

    if (this.environment === 'production') {
      requiredVars.push('LEMON_SQUEEZY_API_KEY', 'REDIS_URL');
    }

    for (const varName of requiredVars) {
      if (!envContent.includes(`${varName}=`) || envContent.includes(`${varName}=your_`)) {
        throw new Error(`Environment variable ${varName} is not properly configured in ${envFile}`);
      }
    }
  }

  private async checkDependencies(): Promise<void> {
    console.log('📦 Checking dependencies...');
    
    // Check for security vulnerabilities
    try {
      execSync('npm audit --audit-level=high', { stdio: 'pipe' });
    } catch (error) {
      console.warn('⚠️  Security vulnerabilities found. Please review and fix them.');
    }

    // Check for outdated dependencies
    try {
      const outdated = execSync('npm outdated --json', { encoding: 'utf8', stdio: 'pipe' });
      const outdatedPackages = JSON.parse(outdated || '{}');
      
      if (Object.keys(outdatedPackages).length > 0) {
        console.warn('⚠️  Some dependencies are outdated:', Object.keys(outdatedPackages));
      }
    } catch (error) {
      // npm outdated returns non-zero exit code when packages are outdated
      // This is expected behavior
    }
  }

  private async buildApplication(): Promise<void> {
    console.log('🔨 Building application...');
    
    // Set environment variables for build
    process.env.NODE_ENV = 'production';
    
    // Load environment-specific variables
    const envFile = `.env.${this.environment}`;
    if (existsSync(envFile)) {
      const envContent = readFileSync(envFile, 'utf8');
      const envVars = envContent.split('\n')
        .filter(line => line.includes('=') && !line.startsWith('#'))
        .reduce((acc, line) => {
          const [key, value] = line.split('=');
          acc[key] = value;
          return acc;
        }, {} as Record<string, string>);
      
      Object.assign(process.env, envVars);
    }

    execSync('npm run build', { stdio: 'inherit' });
    console.log('✅ Build completed');
  }

  private async runTests(): Promise<void> {
    console.log('🧪 Running tests...');
    
    // Run unit tests
    execSync('npm run test:run', { stdio: 'inherit' });
    
    // Run E2E tests for production
    if (this.environment === 'production') {
      execSync('npm run test:e2e', { stdio: 'inherit' });
    }
    
    console.log('✅ Tests passed');
  }

  private async deployToVercel(): Promise<void> {
    console.log('🚀 Deploying to Vercel...');
    
    let deployCommand = `vercel --prod --token ${process.env.VERCEL_TOKEN}`;
    
    if (this.config.domain) {
      deployCommand += ` --alias ${this.config.domain}`;
    }
    
    // Set environment-specific variables
    const envVars = this.getEnvironmentVariables();
    for (const [key, value] of Object.entries(envVars)) {
      deployCommand += ` --env ${key}=${value}`;
    }
    
    execSync(deployCommand, { stdio: 'inherit' });
    console.log('✅ Deployed to Vercel');
  }

  private getEnvironmentVariables(): Record<string, string> {
    const envFile = `.env.${this.environment}`;
    const envContent = readFileSync(envFile, 'utf8');
    
    return envContent.split('\n')
      .filter(line => line.includes('=') && !line.startsWith('#'))
      .reduce((acc, line) => {
        const [key, value] = line.split('=');
        acc[key] = value;
        return acc;
      }, {} as Record<string, string>);
  }

  private async runPostDeploymentChecks(): Promise<void> {
    console.log('🔍 Running post-deployment checks...');
    
    if (this.config.domain) {
      // Health check
      const healthCheckUrl = `https://${this.config.domain}/api/health`;
      
      try {
        const response = await fetch(healthCheckUrl);
        if (!response.ok) {
          throw new Error(`Health check failed: ${response.status}`);
        }
        console.log('✅ Health check passed');
      } catch (error) {
        console.warn('⚠️  Health check failed:', error);
      }
    }
    
    // Database connectivity check
    // This would be implemented based on your specific health check endpoints
    
    console.log('✅ Post-deployment checks completed');
  }
}

// CLI interface
async function main() {
  const args = process.argv.slice(2);
  const environment = args[0] as Environment;
  
  if (!environment || !['development', 'staging', 'production'].includes(environment)) {
    console.error('Usage: npm run deploy <environment>');
    console.error('Environments: development, staging, production');
    process.exit(1);
  }
  
  const deploymentManager = new DeploymentManager(environment);
  await deploymentManager.deploy();
}

if (require.main === module) {
  main().catch(console.error);
}

export { DeploymentManager };
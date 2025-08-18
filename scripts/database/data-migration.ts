#!/usr/bin/env tsx

/**
 * Data Migration Script
 * Handles database schema migrations and data transformations
 */

import { execSync } from 'child_process';
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join } from 'path';

interface Migration {
  id: string;
  name: string;
  description: string;
  up: string;
  down: string;
  dependencies?: string[];
  createdAt: Date;
}

interface MigrationStatus {
  id: string;
  appliedAt: Date;
  checksum: string;
}

class DataMigrationManager {
  private migrationsPath = 'supabase/migrations';
  private environment: string;

  constructor(environment: string = 'development') {
    this.environment = environment;
  }

  /**
   * Create a new migration file
   */
  async createMigration(name: string, description: string): Promise<string> {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
    const migrationId = `${timestamp}_${name.replace(/\s+/g, '_').toLowerCase()}`;
    const fileName = `${migrationId}.sql`;
    const filePath = join(this.migrationsPath, fileName);

    const migrationTemplate = `-- Migration: ${name}
-- Description: ${description}
-- Created: ${new Date().toISOString()}

-- Up Migration
BEGIN;

-- Add your migration SQL here
-- Example:
-- CREATE TABLE example_table (
--   id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
--   name TEXT NOT NULL,
--   created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
-- );

-- Enable RLS
-- ALTER TABLE example_table ENABLE ROW LEVEL SECURITY;

-- Create policies
-- CREATE POLICY "Users can view their own data" ON example_table
--   FOR SELECT USING (auth.uid() = user_id);

COMMIT;

-- Down Migration (for rollback)
-- BEGIN;
-- DROP TABLE IF EXISTS example_table;
-- COMMIT;
`;

    writeFileSync(filePath, migrationTemplate);
    console.log(`✅ Created migration: ${fileName}`);
    return migrationId;
  }

  /**
   * Apply pending migrations
   */
  async applyMigrations(): Promise<void> {
    console.log(`🔄 Applying migrations to ${this.environment} environment...`);

    try {
      // Use Supabase CLI to apply migrations
      const command = this.environment === 'development' 
        ? 'supabase db push'
        : `supabase db push --db-url ${this.getDatabaseUrl()}`;

      execSync(command, { stdio: 'inherit' });
      console.log('✅ Migrations applied successfully');
    } catch (error) {
      console.error('❌ Migration failed:', error);
      throw error;
    }
  }

  /**
   * Rollback last migration
   */
  async rollbackMigration(): Promise<void> {
    console.log('🔄 Rolling back last migration...');

    try {
      // This would require custom rollback logic
      // Supabase doesn't have built-in rollback, so we'd need to implement it
      console.warn('⚠️  Rollback not implemented yet. Manual rollback required.');
    } catch (error) {
      console.error('❌ Rollback failed:', error);
      throw error;
    }
  }

  /**
   * Generate migration from schema diff
   */
  async generateMigrationFromDiff(): Promise<string> {
    console.log('🔄 Generating migration from schema differences...');

    try {
      // Use Supabase CLI to generate diff
      const output = execSync('supabase db diff --schema public', { encoding: 'utf8' });
      
      if (!output.trim()) {
        console.log('✅ No schema changes detected');
        return '';
      }

      // Create migration with the diff
      const migrationId = await this.createMigration('schema_diff', 'Auto-generated from schema differences');
      const migrationPath = join(this.migrationsPath, `${migrationId}.sql`);
      
      // Replace the template with actual diff
      writeFileSync(migrationPath, `-- Auto-generated migration from schema diff
-- Created: ${new Date().toISOString()}

BEGIN;

${output}

COMMIT;
`);

      console.log(`✅ Generated migration: ${migrationId}`);
      return migrationId;
    } catch (error) {
      console.error('❌ Failed to generate migration:', error);
      throw error;
    }
  }

  /**
   * Validate migration files
   */
  async validateMigrations(): Promise<boolean> {
    console.log('🔍 Validating migration files...');

    const migrationFiles = this.getMigrationFiles();
    let isValid = true;

    for (const file of migrationFiles) {
      const filePath = join(this.migrationsPath, file);
      const content = readFileSync(filePath, 'utf8');

      // Basic validation checks
      if (!content.includes('BEGIN;') || !content.includes('COMMIT;')) {
        console.error(`❌ Migration ${file} missing transaction blocks`);
        isValid = false;
      }

      // Check for dangerous operations in production
      if (this.environment === 'production') {
        const dangerousOperations = [
          'DROP TABLE',
          'DROP COLUMN',
          'ALTER TABLE.*DROP',
          'TRUNCATE',
        ];

        for (const operation of dangerousOperations) {
          if (new RegExp(operation, 'i').test(content)) {
            console.warn(`⚠️  Migration ${file} contains potentially dangerous operation: ${operation}`);
          }
        }
      }
    }

    if (isValid) {
      console.log('✅ All migrations are valid');
    }

    return isValid;
  }

  /**
   * Backup database before migration
   */
  async backupBeforeMigration(): Promise<string> {
    console.log('💾 Creating backup before migration...');

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
    const backupName = `pre_migration_${timestamp}`;

    try {
      // Create database backup
      const command = `supabase db dump --db-url ${this.getDatabaseUrl()} > backups/${backupName}.sql`;
      execSync(command);
      
      console.log(`✅ Backup created: ${backupName}.sql`);
      return backupName;
    } catch (error) {
      console.error('❌ Backup failed:', error);
      throw error;
    }
  }

  /**
   * Restore from backup
   */
  async restoreFromBackup(backupName: string): Promise<void> {
    console.log(`🔄 Restoring from backup: ${backupName}...`);

    try {
      const backupPath = `backups/${backupName}.sql`;
      if (!existsSync(backupPath)) {
        throw new Error(`Backup file not found: ${backupPath}`);
      }

      // Restore database from backup
      const command = `psql ${this.getDatabaseUrl()} < ${backupPath}`;
      execSync(command);
      
      console.log('✅ Database restored successfully');
    } catch (error) {
      console.error('❌ Restore failed:', error);
      throw error;
    }
  }

  /**
   * Data transformation utilities
   */
  async transformData(transformationScript: string): Promise<void> {
    console.log('🔄 Running data transformation...');

    try {
      // Execute transformation script
      execSync(`psql ${this.getDatabaseUrl()} -f ${transformationScript}`, { stdio: 'inherit' });
      console.log('✅ Data transformation completed');
    } catch (error) {
      console.error('❌ Data transformation failed:', error);
      throw error;
    }
  }

  /**
   * Seed database with initial data
   */
  async seedDatabase(): Promise<void> {
    console.log('🌱 Seeding database with initial data...');

    try {
      const seedFile = 'supabase/seed.sql';
      if (existsSync(seedFile)) {
        execSync(`supabase db reset --db-url ${this.getDatabaseUrl()}`, { stdio: 'inherit' });
        console.log('✅ Database seeded successfully');
      } else {
        console.log('ℹ️  No seed file found, skipping seeding');
      }
    } catch (error) {
      console.error('❌ Database seeding failed:', error);
      throw error;
    }
  }

  /**
   * Check migration status
   */
  async getMigrationStatus(): Promise<MigrationStatus[]> {
    try {
      // This would query the migration status from the database
      // For now, we'll use Supabase CLI to get status
      const output = execSync('supabase migration list', { encoding: 'utf8' });
      
      // Parse the output to get migration status
      // This is a simplified implementation
      const lines = output.split('\n').filter(line => line.trim());
      const status: MigrationStatus[] = [];

      for (const line of lines) {
        if (line.includes('Applied')) {
          const parts = line.split('|').map(p => p.trim());
          if (parts.length >= 3) {
            status.push({
              id: parts[0],
              appliedAt: new Date(parts[2]),
              checksum: parts[1] || '',
            });
          }
        }
      }

      return status;
    } catch (error) {
      console.error('❌ Failed to get migration status:', error);
      return [];
    }
  }

  /**
   * Private helper methods
   */
  private getMigrationFiles(): string[] {
    try {
      const files = require('fs').readdirSync(this.migrationsPath);
      return files.filter((file: string) => file.endsWith('.sql')).sort();
    } catch (error) {
      return [];
    }
  }

  private getDatabaseUrl(): string {
    switch (this.environment) {
      case 'development':
        return process.env.SUPABASE_DB_URL || 'postgresql://postgres:postgres@localhost:54322/postgres';
      case 'staging':
        return process.env.SUPABASE_STAGING_DB_URL || '';
      case 'production':
        return process.env.SUPABASE_PRODUCTION_DB_URL || '';
      default:
        throw new Error(`Unknown environment: ${this.environment}`);
    }
  }
}

/**
 * CLI interface
 */
async function main() {
  const args = process.argv.slice(2);
  const command = args[0];
  const environment = args[1] || 'development';

  const migrationManager = new DataMigrationManager(environment);

  try {
    switch (command) {
      case 'create':
        const name = args[2];
        const description = args.slice(3).join(' ');
        if (!name) {
          console.error('Usage: npm run migrate create <name> [description]');
          process.exit(1);
        }
        await migrationManager.createMigration(name, description || '');
        break;

      case 'apply':
        await migrationManager.applyMigrations();
        break;

      case 'rollback':
        await migrationManager.rollbackMigration();
        break;

      case 'generate':
        await migrationManager.generateMigrationFromDiff();
        break;

      case 'validate':
        const isValid = await migrationManager.validateMigrations();
        process.exit(isValid ? 0 : 1);
        break;

      case 'backup':
        await migrationManager.backupBeforeMigration();
        break;

      case 'restore':
        const backupName = args[2];
        if (!backupName) {
          console.error('Usage: npm run migrate restore <backup-name>');
          process.exit(1);
        }
        await migrationManager.restoreFromBackup(backupName);
        break;

      case 'seed':
        await migrationManager.seedDatabase();
        break;

      case 'status':
        const status = await migrationManager.getMigrationStatus();
        console.log('Migration Status:');
        status.forEach(s => {
          console.log(`  ${s.id} - Applied: ${s.appliedAt.toISOString()}`);
        });
        break;

      default:
        console.log('Usage: npm run migrate <command> [environment]');
        console.log('Commands:');
        console.log('  create <name> [description] - Create a new migration');
        console.log('  apply                       - Apply pending migrations');
        console.log('  rollback                    - Rollback last migration');
        console.log('  generate                    - Generate migration from schema diff');
        console.log('  validate                    - Validate migration files');
        console.log('  backup                      - Create backup before migration');
        console.log('  restore <backup-name>       - Restore from backup');
        console.log('  seed                        - Seed database with initial data');
        console.log('  status                      - Show migration status');
        console.log('');
        console.log('Environments: development, staging, production');
        process.exit(1);
    }
  } catch (error) {
    console.error('❌ Command failed:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  main().catch(console.error);
}

export { DataMigrationManager };
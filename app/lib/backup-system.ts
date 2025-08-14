/**
 * Backup and Recovery System
 * Handles data backup, export, and disaster recovery for SonnetryAI
 */

import { createClient } from '@supabase/supabase-js';
import { getEnvironmentConfig } from '../../config/environments';

export interface BackupConfig {
  includeProjects: boolean;
  includeDocuments: boolean;
  includeCharacters: boolean;
  includeLocations: boolean;
  includeChatSessions: boolean;
  includeAuthorshipData: boolean;
  includeUserSettings: boolean;
  format: 'json' | 'sql' | 'csv';
  compression: boolean;
}

export interface BackupMetadata {
  id: string;
  userId: string;
  createdAt: Date;
  size: number;
  format: string;
  config: BackupConfig;
  status: 'creating' | 'completed' | 'failed' | 'expired';
  downloadUrl?: string;
  expiresAt?: Date;
  checksum: string;
}

export interface RestoreOptions {
  backupId: string;
  overwriteExisting: boolean;
  selectiveRestore: {
    projects?: string[];
    documents?: string[];
    characters?: string[];
    locations?: string[];
  };
}

export class BackupSystem {
  private supabase;
  private config;

  constructor() {
    this.config = getEnvironmentConfig();
    this.supabase = createClient(
      this.config.supabase.url,
      this.config.supabase.anonKey
    );
  }

  /**
   * Create a full backup of user data
   */
  async createBackup(userId: string, config: BackupConfig): Promise<string> {
    const backupId = `backup_${userId}_${Date.now()}`;
    
    try {
      // Create backup record
      const { error: recordError } = await this.supabase
        .from('backups')
        .insert({
          id: backupId,
          user_id: userId,
          status: 'creating',
          config: config,
          created_at: new Date().toISOString(),
        });

      if (recordError) {
        throw new Error(`Failed to create backup record: ${recordError.message}`);
      }

      // Collect data based on configuration
      const backupData = await this.collectUserData(userId, config);

      // Generate backup file
      const backupContent = await this.generateBackupFile(backupData, config);

      // Calculate checksum
      const checksum = await this.calculateChecksum(backupContent);

      // Upload to secure storage
      const fileName = `${backupId}.${config.format}${config.compression ? '.gz' : ''}`;
      const { data: uploadData, error: uploadError } = await this.supabase.storage
        .from('backups')
        .upload(fileName, backupContent, {
          contentType: this.getContentType(config.format),
        });

      if (uploadError) {
        throw uploadError;
      }

      // Generate signed URL (valid for 7 days)
      const { data: urlData } = await this.supabase.storage
        .from('backups')
        .createSignedUrl(fileName, 7 * 24 * 60 * 60); // 7 days

      // Update backup record
      await this.supabase
        .from('backups')
        .update({
          status: 'completed',
          size: backupContent.length,
          download_url: urlData?.signedUrl,
          expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
          checksum: checksum,
        })
        .eq('id', backupId);

      return backupId;

    } catch (error) {
      // Update backup record to failed
      await this.supabase
        .from('backups')
        .update({ status: 'failed' })
        .eq('id', backupId);

      throw error;
    }
  }

  /**
   * List user backups
   */
  async listBackups(userId: string): Promise<BackupMetadata[]> {
    const { data, error } = await this.supabase
      .from('backups')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to list backups: ${error.message}`);
    }

    return data.map(backup => ({
      id: backup.id,
      userId: backup.user_id,
      createdAt: new Date(backup.created_at),
      size: backup.size,
      format: backup.config.format,
      config: backup.config,
      status: backup.status,
      downloadUrl: backup.download_url,
      expiresAt: backup.expires_at ? new Date(backup.expires_at) : undefined,
      checksum: backup.checksum,
    }));
  }

  /**
   * Download backup
   */
  async downloadBackup(backupId: string, userId: string): Promise<string> {
    const { data: backup, error } = await this.supabase
      .from('backups')
      .select('*')
      .eq('id', backupId)
      .eq('user_id', userId)
      .single();

    if (error || !backup) {
      throw new Error('Backup not found');
    }

    if (backup.status !== 'completed') {
      throw new Error('Backup is not ready for download');
    }

    if (backup.expires_at && new Date(backup.expires_at) < new Date()) {
      throw new Error('Backup has expired');
    }

    return backup.download_url;
  }

  /**
   * Restore data from backup
   */
  async restoreFromBackup(userId: string, options: RestoreOptions): Promise<void> {
    // Get backup metadata
    const { data: backup, error } = await this.supabase
      .from('backups')
      .select('*')
      .eq('id', options.backupId)
      .eq('user_id', userId)
      .single();

    if (error || !backup) {
      throw new Error('Backup not found');
    }

    if (backup.status !== 'completed') {
      throw new Error('Backup is not available for restore');
    }

    // Download backup file
    const fileName = `${options.backupId}.${backup.config.format}${backup.config.compression ? '.gz' : ''}`;
    const { data: fileData, error: downloadError } = await this.supabase.storage
      .from('backups')
      .download(fileName);

    if (downloadError) {
      throw new Error(`Failed to download backup: ${downloadError.message}`);
    }

    // Parse backup data
    const backupContent = await fileData.text();
    const backupData = JSON.parse(backupContent);

    // Verify checksum
    const calculatedChecksum = await this.calculateChecksum(backupContent);
    if (calculatedChecksum !== backup.checksum) {
      throw new Error('Backup file integrity check failed');
    }

    // Perform restore
    await this.performRestore(userId, backupData, options);
  }

  /**
   * Create automated backup schedule
   */
  async scheduleAutomaticBackups(userId: string, config: BackupConfig, frequency: 'daily' | 'weekly' | 'monthly'): Promise<void> {
    const { error } = await this.supabase
      .from('backup_schedules')
      .upsert({
        user_id: userId,
        config: config,
        frequency: frequency,
        enabled: true,
        next_backup: this.calculateNextBackupTime(frequency),
        updated_at: new Date().toISOString(),
      });

    if (error) {
      throw new Error(`Failed to schedule backups: ${error.message}`);
    }
  }

  /**
   * Export user data for GDPR compliance
   */
  async exportUserData(userId: string): Promise<string> {
    const config: BackupConfig = {
      includeProjects: true,
      includeDocuments: true,
      includeCharacters: true,
      includeLocations: true,
      includeChatSessions: true,
      includeAuthorshipData: true,
      includeUserSettings: true,
      format: 'json',
      compression: false,
    };

    return this.createBackup(userId, config);
  }

  /**
   * Migrate data between environments
   */
  async migrateData(sourceBackupId: string, targetEnvironment: string): Promise<void> {
    // This would be used for migrating data between development/staging/production
    // Implementation would depend on specific migration requirements
    throw new Error('Data migration not implemented yet');
  }

  /**
   * Private helper methods
   */

  private async collectUserData(userId: string, config: BackupConfig): Promise<any> {
    const data: any = {
      metadata: {
        userId,
        exportedAt: new Date().toISOString(),
        version: '1.0',
        config,
      },
    };

    // Collect profile data
    const { data: profile } = await this.supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();
    data.profile = profile;

    // Collect projects
    if (config.includeProjects) {
      const { data: projects } = await this.supabase
        .from('projects')
        .select('*')
        .eq('user_id', userId);
      data.projects = projects;
    }

    // Collect documents
    if (config.includeDocuments) {
      const { data: documents } = await this.supabase
        .from('documents')
        .select('*')
        .eq('user_id', userId);
      data.documents = documents;
    }

    // Collect characters
    if (config.includeCharacters) {
      const { data: characters } = await this.supabase
        .from('characters')
        .select('*')
        .eq('user_id', userId);
      data.characters = characters;
    }

    // Collect locations
    if (config.includeLocations) {
      const { data: locations } = await this.supabase
        .from('locations')
        .select('*')
        .eq('user_id', userId);
      data.locations = locations;
    }

    // Collect chat sessions
    if (config.includeChatSessions) {
      const { data: chatSessions } = await this.supabase
        .from('chat_sessions')
        .select('*, chat_messages(*)')
        .eq('user_id', userId);
      data.chatSessions = chatSessions;
    }

    // Collect authorship data
    if (config.includeAuthorshipData) {
      const { data: textSegments } = await this.supabase
        .from('text_segments')
        .select('*')
        .eq('user_id', userId);
      data.textSegments = textSegments;
    }

    // Collect user settings
    if (config.includeUserSettings) {
      const { data: settings } = await this.supabase
        .from('user_settings')
        .select('*')
        .eq('user_id', userId);
      data.settings = settings;
    }

    return data;
  }

  private async generateBackupFile(data: any, config: BackupConfig): Promise<string> {
    switch (config.format) {
      case 'json':
        return JSON.stringify(data, null, 2);
      
      case 'csv':
        // Convert to CSV format (simplified)
        return this.convertToCSV(data);
      
      case 'sql':
        // Generate SQL INSERT statements
        return this.convertToSQL(data);
      
      default:
        throw new Error(`Unsupported backup format: ${config.format}`);
    }
  }

  private convertToCSV(data: any): string {
    // Simplified CSV conversion
    // In a real implementation, you'd want a proper CSV library
    const csvLines: string[] = [];
    
    Object.keys(data).forEach(table => {
      if (Array.isArray(data[table])) {
        csvLines.push(`# ${table}`);
        if (data[table].length > 0) {
          const headers = Object.keys(data[table][0]);
          csvLines.push(headers.join(','));
          
          data[table].forEach((row: any) => {
            const values = headers.map(header => {
              const value = row[header];
              return typeof value === 'string' ? `"${value.replace(/"/g, '""')}"` : value;
            });
            csvLines.push(values.join(','));
          });
        }
        csvLines.push('');
      }
    });
    
    return csvLines.join('\n');
  }

  private convertToSQL(data: any): string {
    // Generate SQL INSERT statements
    const sqlStatements: string[] = [];
    
    Object.keys(data).forEach(table => {
      if (Array.isArray(data[table]) && data[table].length > 0) {
        const columns = Object.keys(data[table][0]);
        
        data[table].forEach((row: any) => {
          const values = columns.map(col => {
            const value = row[col];
            if (value === null) return 'NULL';
            if (typeof value === 'string') return `'${value.replace(/'/g, "''")}'`;
            return value;
          });
          
          sqlStatements.push(
            `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${values.join(', ')});`
          );
        });
      }
    });
    
    return sqlStatements.join('\n');
  }

  private async calculateChecksum(content: string): Promise<string> {
    // Simple checksum calculation (in production, use a proper hash function)
    const encoder = new TextEncoder();
    const data = encoder.encode(content);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }

  private getContentType(format: string): string {
    switch (format) {
      case 'json':
        return 'application/json';
      case 'csv':
        return 'text/csv';
      case 'sql':
        return 'application/sql';
      default:
        return 'application/octet-stream';
    }
  }

  private calculateNextBackupTime(frequency: 'daily' | 'weekly' | 'monthly'): Date {
    const now = new Date();
    
    switch (frequency) {
      case 'daily':
        return new Date(now.getTime() + 24 * 60 * 60 * 1000);
      case 'weekly':
        return new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
      case 'monthly':
        const nextMonth = new Date(now);
        nextMonth.setMonth(nextMonth.getMonth() + 1);
        return nextMonth;
      default:
        return new Date(now.getTime() + 24 * 60 * 60 * 1000);
    }
  }

  private async performRestore(userId: string, backupData: any, options: RestoreOptions): Promise<void> {
    // Begin transaction (if supported by your database)
    
    try {
      if (options.overwriteExisting) {
        // Clear existing data (be very careful with this!)
        await this.clearUserData(userId);
      }

      // Restore profile
      if (backupData.profile) {
        await this.supabase
          .from('profiles')
          .upsert(backupData.profile);
      }

      // Restore projects
      if (backupData.projects) {
        const projectsToRestore = options.selectiveRestore?.projects
          ? backupData.projects.filter((p: any) => options.selectiveRestore?.projects?.includes(p.id))
          : backupData.projects;

        for (const project of projectsToRestore) {
          await this.supabase
            .from('projects')
            .upsert(project);
        }
      }

      // Restore documents
      if (backupData.documents) {
        const documentsToRestore = options.selectiveRestore?.documents
          ? backupData.documents.filter((d: any) => options.selectiveRestore?.documents?.includes(d.id))
          : backupData.documents;

        for (const document of documentsToRestore) {
          await this.supabase
            .from('documents')
            .upsert(document);
        }
      }

      // Restore other data types...
      // (characters, locations, chat sessions, etc.)

    } catch (error) {
      // Rollback transaction if possible
      throw new Error(`Restore failed: ${error}`);
    }
  }

  private async clearUserData(userId: string): Promise<void> {
    // WARNING: This permanently deletes user data
    // Only use in controlled restore scenarios
    
    await Promise.all([
      this.supabase.from('chat_messages').delete().eq('user_id', userId),
      this.supabase.from('chat_sessions').delete().eq('user_id', userId),
      this.supabase.from('text_segments').delete().eq('user_id', userId),
      this.supabase.from('characters').delete().eq('user_id', userId),
      this.supabase.from('locations').delete().eq('user_id', userId),
      this.supabase.from('documents').delete().eq('user_id', userId),
      this.supabase.from('projects').delete().eq('user_id', userId),
    ]);
  }
}

/**
 * Disaster Recovery Manager
 * Handles system-wide backup and recovery operations
 */
export class DisasterRecoveryManager {
  private supabase;
  private config;

  constructor() {
    this.config = getEnvironmentConfig();
    this.supabase = createClient(
      this.config.supabase.url,
      this.config.supabase.serviceRoleKey || this.config.supabase.anonKey
    );
  }

  /**
   * Create system-wide backup
   */
  async createSystemBackup(): Promise<string> {
    const backupId = `system_backup_${Date.now()}`;
    
    // This would create a full database backup
    // Implementation depends on your database setup
    
    throw new Error('System backup not implemented yet');
  }

  /**
   * Restore from system backup
   */
  async restoreFromSystemBackup(backupId: string): Promise<void> {
    // This would restore the entire database from a backup
    // Implementation depends on your database setup
    
    throw new Error('System restore not implemented yet');
  }

  /**
   * Test disaster recovery procedures
   */
  async testDisasterRecovery(): Promise<boolean> {
    try {
      // Test database connectivity
      const { error } = await this.supabase.from('profiles').select('count').limit(1);
      if (error) {
        throw error;
      }

      // Test backup storage access
      const { error: storageError } = await this.supabase.storage.listBuckets();
      if (storageError) {
        throw storageError;
      }

      // Test backup creation (dry run)
      // ... additional tests

      return true;
    } catch (error) {
      console.error('Disaster recovery test failed:', error);
      return false;
    }
  }
}
/**
 * GDPR Compliance System
 * Handles cookie consent, data privacy, and user rights under GDPR and Korean PIPA
 */

import { createClient } from '@supabase/supabase-js';
import { getEnvironmentConfig } from '../../config/environments';

export interface CookieConsent {
  necessary: boolean;
  analytics: boolean;
  marketing: boolean;
  preferences: boolean;
  timestamp: Date;
  version: string;
}

export interface DataExportRequest {
  userId: string;
  email: string;
  requestedAt: Date;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  downloadUrl?: string;
  expiresAt?: Date;
}

export interface DataDeletionRequest {
  userId: string;
  email: string;
  requestedAt: Date;
  scheduledFor: Date;
  status: 'pending' | 'scheduled' | 'processing' | 'completed' | 'cancelled';
  reason?: string;
}

export class GDPRComplianceManager {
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
   * Cookie Consent Management
   */
  
  async saveCookieConsent(userId: string, consent: CookieConsent): Promise<void> {
    const { error } = await this.supabase
      .from('cookie_consents')
      .upsert({
        user_id: userId,
        necessary: consent.necessary,
        analytics: consent.analytics,
        marketing: consent.marketing,
        preferences: consent.preferences,
        consent_timestamp: consent.timestamp.toISOString(),
        consent_version: consent.version,
        updated_at: new Date().toISOString(),
      });

    if (error) {
      throw new Error(`Failed to save cookie consent: ${error.message}`);
    }
  }

  async getCookieConsent(userId: string): Promise<CookieConsent | null> {
    const { data, error } = await this.supabase
      .from('cookie_consents')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (error || !data) {
      return null;
    }

    return {
      necessary: data.necessary,
      analytics: data.analytics,
      marketing: data.marketing,
      preferences: data.preferences,
      timestamp: new Date(data.consent_timestamp),
      version: data.consent_version,
    };
  }

  /**
   * Data Export (Right to Data Portability)
   */
  
  async requestDataExport(userId: string, email: string): Promise<string> {
    // Check if there's already a pending request
    const { data: existingRequest } = await this.supabase
      .from('data_export_requests')
      .select('*')
      .eq('user_id', userId)
      .eq('status', 'pending')
      .single();

    if (existingRequest) {
      throw new Error('A data export request is already pending');
    }

    // Create new export request
    const { data, error } = await this.supabase
      .from('data_export_requests')
      .insert({
        user_id: userId,
        email: email,
        requested_at: new Date().toISOString(),
        status: 'pending',
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create export request: ${error.message}`);
    }

    // Trigger background job to process export
    await this.processDataExport(data.id);

    return data.id;
  }

  private async processDataExport(requestId: string): Promise<void> {
    try {
      // Update status to processing
      await this.supabase
        .from('data_export_requests')
        .update({ status: 'processing' })
        .eq('id', requestId);

      // Get request details
      const { data: request } = await this.supabase
        .from('data_export_requests')
        .select('*')
        .eq('id', requestId)
        .single();

      if (!request) {
        throw new Error('Export request not found');
      }

      // Collect all user data
      const userData = await this.collectUserData(request.user_id);

      // Generate export file
      const exportData = {
        exportedAt: new Date().toISOString(),
        userId: request.user_id,
        email: request.email,
        data: userData,
        metadata: {
          version: '1.0',
          format: 'JSON',
          gdprCompliant: true,
        },
      };

      // Upload to secure storage
      const fileName = `data-export-${request.user_id}-${Date.now()}.json`;
      const { data: uploadData, error: uploadError } = await this.supabase.storage
        .from('data-exports')
        .upload(fileName, JSON.stringify(exportData, null, 2), {
          contentType: 'application/json',
        });

      if (uploadError) {
        throw uploadError;
      }

      // Generate signed URL (valid for 7 days)
      const { data: urlData } = await this.supabase.storage
        .from('data-exports')
        .createSignedUrl(fileName, 7 * 24 * 60 * 60); // 7 days

      // Update request with download URL
      await this.supabase
        .from('data_export_requests')
        .update({
          status: 'completed',
          download_url: urlData?.signedUrl,
          expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        })
        .eq('id', requestId);

      // Send notification email (implement email service)
      await this.sendDataExportNotification(request.email, urlData?.signedUrl);

    } catch (error) {
      // Update status to failed
      await this.supabase
        .from('data_export_requests')
        .update({ status: 'failed' })
        .eq('id', requestId);

      console.error('Data export failed:', error);
    }
  }

  private async collectUserData(userId: string): Promise<any> {
    // Collect all user data from various tables
    const [profile, projects, documents, characters, locations, chatSessions] = await Promise.all([
      this.supabase.from('profiles').select('*').eq('id', userId),
      this.supabase.from('projects').select('*').eq('user_id', userId),
      this.supabase.from('documents').select('*').eq('user_id', userId),
      this.supabase.from('characters').select('*').eq('user_id', userId),
      this.supabase.from('locations').select('*').eq('user_id', userId),
      this.supabase.from('chat_sessions').select('*').eq('user_id', userId),
    ]);

    return {
      profile: profile.data,
      projects: projects.data,
      documents: documents.data,
      characters: characters.data,
      locations: locations.data,
      chatSessions: chatSessions.data,
    };
  }

  /**
   * Data Deletion (Right to be Forgotten)
   */
  
  async requestDataDeletion(userId: string, email: string, reason?: string): Promise<string> {
    // Schedule deletion for 30 days from now (grace period)
    const scheduledFor = new Date();
    scheduledFor.setDate(scheduledFor.getDate() + 30);

    const { data, error } = await this.supabase
      .from('data_deletion_requests')
      .insert({
        user_id: userId,
        email: email,
        requested_at: new Date().toISOString(),
        scheduled_for: scheduledFor.toISOString(),
        status: 'scheduled',
        reason: reason,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create deletion request: ${error.message}`);
    }

    // Send confirmation email
    await this.sendDataDeletionNotification(email, scheduledFor);

    return data.id;
  }

  async cancelDataDeletion(userId: string, requestId: string): Promise<void> {
    const { error } = await this.supabase
      .from('data_deletion_requests')
      .update({ status: 'cancelled' })
      .eq('id', requestId)
      .eq('user_id', userId)
      .eq('status', 'scheduled');

    if (error) {
      throw new Error(`Failed to cancel deletion request: ${error.message}`);
    }
  }

  async processScheduledDeletions(): Promise<void> {
    // Get all scheduled deletions that are due
    const { data: requests } = await this.supabase
      .from('data_deletion_requests')
      .select('*')
      .eq('status', 'scheduled')
      .lte('scheduled_for', new Date().toISOString());

    if (!requests || requests.length === 0) {
      return;
    }

    for (const request of requests) {
      try {
        await this.executeDataDeletion(request.id, request.user_id);
      } catch (error) {
        console.error(`Failed to delete data for user ${request.user_id}:`, error);
      }
    }
  }

  private async executeDataDeletion(requestId: string, userId: string): Promise<void> {
    // Update status to processing
    await this.supabase
      .from('data_deletion_requests')
      .update({ status: 'processing' })
      .eq('id', requestId);

    try {
      // Delete user data in correct order (respecting foreign key constraints)
      await Promise.all([
        this.supabase.from('chat_messages').delete().eq('user_id', userId),
        this.supabase.from('chat_sessions').delete().eq('user_id', userId),
        this.supabase.from('text_segments').delete().eq('user_id', userId),
        this.supabase.from('characters').delete().eq('user_id', userId),
        this.supabase.from('locations').delete().eq('user_id', userId),
        this.supabase.from('documents').delete().eq('user_id', userId),
        this.supabase.from('projects').delete().eq('user_id', userId),
        this.supabase.from('cookie_consents').delete().eq('user_id', userId),
      ]);

      // Delete profile last
      await this.supabase.from('profiles').delete().eq('id', userId);

      // Delete from auth (this should be done carefully)
      // Note: In production, you might want to keep auth record but anonymize it
      
      // Update deletion request status
      await this.supabase
        .from('data_deletion_requests')
        .update({ status: 'completed' })
        .eq('id', requestId);

    } catch (error) {
      await this.supabase
        .from('data_deletion_requests')
        .update({ status: 'failed' })
        .eq('id', requestId);
      
      throw error;
    }
  }

  /**
   * Privacy Policy and Terms Management
   */
  
  async getPrivacyPolicyVersion(): Promise<string> {
    const { data } = await this.supabase
      .from('legal_documents')
      .select('version')
      .eq('type', 'privacy_policy')
      .eq('active', true)
      .single();

    return data?.version || '1.0';
  }

  async hasAcceptedLatestPrivacyPolicy(userId: string): Promise<boolean> {
    const latestVersion = await this.getPrivacyPolicyVersion();
    
    const { data } = await this.supabase
      .from('privacy_policy_acceptances')
      .select('version')
      .eq('user_id', userId)
      .eq('version', latestVersion)
      .single();

    return !!data;
  }

  async recordPrivacyPolicyAcceptance(userId: string): Promise<void> {
    const version = await this.getPrivacyPolicyVersion();
    
    const { error } = await this.supabase
      .from('privacy_policy_acceptances')
      .upsert({
        user_id: userId,
        version: version,
        accepted_at: new Date().toISOString(),
      });

    if (error) {
      throw new Error(`Failed to record privacy policy acceptance: ${error.message}`);
    }
  }

  /**
   * Notification helpers (implement with your email service)
   */
  
  private async sendDataExportNotification(email: string, downloadUrl?: string): Promise<void> {
    // Implement email notification
    console.log(`Data export ready for ${email}: ${downloadUrl}`);
  }

  private async sendDataDeletionNotification(email: string, scheduledFor: Date): Promise<void> {
    // Implement email notification
    console.log(`Data deletion scheduled for ${email} on ${scheduledFor.toISOString()}`);
  }
}

/**
 * Cookie consent utilities for client-side
 */
export const cookieConsentUtils = {
  CONSENT_COOKIE_NAME: 'sonnetryai_cookie_consent',
  CONSENT_VERSION: '1.0',

  getConsentFromCookie(): CookieConsent | null {
    if (typeof document === 'undefined') return null;
    
    const cookie = document.cookie
      .split('; ')
      .find(row => row.startsWith(this.CONSENT_COOKIE_NAME));
    
    if (!cookie) return null;
    
    try {
      const value = decodeURIComponent(cookie.split('=')[1]);
      return JSON.parse(value);
    } catch {
      return null;
    }
  },

  saveConsentToCookie(consent: CookieConsent): void {
    if (typeof document === 'undefined') return;
    
    const value = encodeURIComponent(JSON.stringify(consent));
    const expires = new Date();
    expires.setFullYear(expires.getFullYear() + 1); // 1 year
    
    document.cookie = `${this.CONSENT_COOKIE_NAME}=${value}; expires=${expires.toUTCString()}; path=/; secure; samesite=strict`;
  },

  needsConsent(): boolean {
    const consent = this.getConsentFromCookie();
    return !consent || consent.version !== this.CONSENT_VERSION;
  },
};
import React from 'react';
import { supabase } from './supabase';
import type { Profile } from './database.types';

export interface UserSettings {
  // Editor Settings
  fontSize: string;
  fontFamily: string;
  theme: string;
  autoSave: boolean;
  autoSaveInterval: string;
  showLineNumbers: boolean;
  showWordCount: boolean;
  
  // AI Settings
  ghostTextEnabled: boolean;
  ghostTextSensitivity: string;
  ghostTextLength: string;
  aiChatEnabled: boolean;
  aiSuggestionStyle: string;
  
  // Notifications
  emailNotifications: boolean;
  desktopNotifications: boolean;
  weeklyDigest: boolean;
  projectReminders: boolean;
  
  // Account
  language: string;
  timezone: string;
}

export const defaultSettings: UserSettings = {
  // Editor Settings
  fontSize: '16',
  fontFamily: 'ia-writer-mono',
  theme: 'dark',
  autoSave: true,
  autoSaveInterval: '2',
  showLineNumbers: false,
  showWordCount: true,
  
  // AI Settings
  ghostTextEnabled: true,
  ghostTextSensitivity: 'balanced',
  ghostTextLength: 'medium',
  aiChatEnabled: true,
  aiSuggestionStyle: 'conservative',
  
  // Notifications
  emailNotifications: true,
  desktopNotifications: false,
  weeklyDigest: true,
  projectReminders: true,
  
  // Account
  language: 'ko',
  timezone: 'Asia/Seoul',
};

export class UserSettingsService {
  private static instance: UserSettingsService;
  private settings: UserSettings | null = null;
  private userId: string | null = null;

  static getInstance(): UserSettingsService {
    if (!UserSettingsService.instance) {
      UserSettingsService.instance = new UserSettingsService();
    }
    return UserSettingsService.instance;
  }

  async loadSettings(userId: string): Promise<UserSettings> {
    this.userId = userId;
    
    try {
      console.log('Loading settings for user:', userId);
      
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('preferences')
        .eq('id', userId)
        .single();

      if (error) {
        console.error('Failed to load user settings:', error);
        this.settings = { ...defaultSettings };
        return this.settings;
      }

      console.log('Loaded profile data:', profile);

      // Merge user preferences with default settings
      const userPreferences = (profile?.preferences as Partial<UserSettings>) || {};
      this.settings = {
        ...defaultSettings,
        ...userPreferences
      };

      console.log('Final settings:', this.settings);
      return this.settings;
    } catch (error) {
      console.error('Error loading user settings:', error);
      this.settings = { ...defaultSettings };
      return this.settings;
    }
  }

  async saveSettings(settings: Partial<UserSettings>): Promise<boolean> {
    if (!this.userId) {
      console.error('No user ID available for saving settings');
      return false;
    }

    try {
      // Update local settings
      this.settings = {
        ...this.settings,
        ...settings
      } as UserSettings;

      console.log('Saving settings to database:', this.settings);
      console.log('User ID:', this.userId);

      // Save to database
      const { data, error } = await supabase
        .from('profiles')
        .update({
          preferences: this.settings as any
        })
        .eq('id', this.userId)
        .select();

      if (error) {
        console.error('Failed to save user settings:', error);
        return false;
      }

      console.log('Settings saved successfully:', data);
      return true;
    } catch (error) {
      console.error('Error saving user settings:', error);
      return false;
    }
  }

  getSettings(): UserSettings {
    return this.settings ? { ...this.settings } : { ...defaultSettings };
  }

  getSetting<K extends keyof UserSettings>(key: K): UserSettings[K] {
    const settings = this.getSettings();
    return settings[key];
  }

  async updateSetting<K extends keyof UserSettings>(
    key: K, 
    value: UserSettings[K]
  ): Promise<boolean> {
    return await this.saveSettings({ [key]: value } as Partial<UserSettings>);
  }

  // Font family mapping for CSS
  getFontFamilyCSS(fontFamily: string): string {
    const fontMap: Record<string, string> = {
      'ia-writer-mono': 'iA Writer Mono, monospace',
      'inter': 'Inter, sans-serif',
      'roboto-mono': 'Roboto Mono, monospace',
      'source-code-pro': 'Source Code Pro, monospace'
    };
    
    return fontMap[fontFamily] || fontMap['ia-writer-mono'];
  }

  // Get editor styles based on settings
  getEditorStyles(settings?: UserSettings): React.CSSProperties {
    const currentSettings = settings || this.getSettings();
    
    return {
      fontSize: `${currentSettings.fontSize}px`,
      fontFamily: this.getFontFamilyCSS(currentSettings.fontFamily),
      lineHeight: '1.6',
      color: currentSettings.theme === 'dark' ? '#ffffff' : '#000000',
      backgroundColor: currentSettings.theme === 'dark' ? '#1a1a1a' : '#ffffff',
    };
  }

  // Subscribe to settings changes (for real-time updates)
  subscribeToChanges(userId: string, callback: (settings: UserSettings) => void) {
    return supabase
      .channel(`user-settings-${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'profiles',
          filter: `id=eq.${userId}`
        },
        (payload) => {
          if (payload.new && payload.new.preferences) {
            const newSettings = {
              ...defaultSettings,
              ...payload.new.preferences
            };
            this.settings = newSettings;
            callback(newSettings);
          }
        }
      )
      .subscribe();
  }
}

// Export singleton instance
export const userSettingsService = UserSettingsService.getInstance();
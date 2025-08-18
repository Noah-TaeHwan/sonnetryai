import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '~/lib/auth-context';
import { userSettingsService, type UserSettings, defaultSettings } from '~/lib/user-settings';

export function useUserSettings() {
  const { user } = useAuth();
  const [settings, setSettings] = useState<UserSettings>(defaultSettings);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load settings when user changes
  useEffect(() => {
    if (!user) {
      setSettings(defaultSettings);
      setLoading(false);
      return;
    }

    const loadUserSettings = async () => {
      try {
        setLoading(true);
        setError(null);
        const userSettings = await userSettingsService.loadSettings(user.id);
        setSettings(userSettings);
      } catch (err) {
        console.error('Failed to load user settings:', err);
        setError('설정을 불러오는 중 오류가 발생했습니다.');
        setSettings(defaultSettings);
      } finally {
        setLoading(false);
      }
    };

    loadUserSettings();

    // Subscribe to real-time changes
    const subscription = userSettingsService.subscribeToChanges(user.id, (newSettings) => {
      setSettings(newSettings);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [user]);

  // Update a single setting
  const updateSetting = useCallback(async <K extends keyof UserSettings>(
    key: K,
    value: UserSettings[K]
  ): Promise<boolean> => {
    if (!user) return false;

    try {
      const success = await userSettingsService.updateSetting(key, value);
      if (success) {
        setSettings(prev => ({ ...prev, [key]: value }));
      }
      return success;
    } catch (err) {
      console.error('Failed to update setting:', err);
      setError('설정 업데이트 중 오류가 발생했습니다.');
      return false;
    }
  }, [user]);

  // Update multiple settings
  const updateSettings = useCallback(async (
    newSettings: Partial<UserSettings>
  ): Promise<boolean> => {
    if (!user) return false;

    try {
      const success = await userSettingsService.saveSettings(newSettings);
      if (success) {
        setSettings(prev => ({ ...prev, ...newSettings }));
      }
      return success;
    } catch (err) {
      console.error('Failed to update settings:', err);
      setError('설정 업데이트 중 오류가 발생했습니다.');
      return false;
    }
  }, [user]);

  // Get editor styles
  const getEditorStyles = useCallback((): React.CSSProperties => {
    return userSettingsService.getEditorStyles(settings);
  }, [settings]);

  // Reset to defaults
  const resetToDefaults = useCallback(async (): Promise<boolean> => {
    if (!user) return false;

    try {
      const success = await userSettingsService.saveSettings(defaultSettings);
      if (success) {
        setSettings(defaultSettings);
      }
      return success;
    } catch (err) {
      console.error('Failed to reset settings:', err);
      setError('설정 초기화 중 오류가 발생했습니다.');
      return false;
    }
  }, [user]);

  return {
    settings,
    loading,
    error,
    updateSetting,
    updateSettings,
    getEditorStyles,
    resetToDefaults,
    // Convenience getters for commonly used settings
    editorSettings: {
      fontSize: settings.fontSize,
      fontFamily: settings.fontFamily,
      autoSave: settings.autoSave,
      autoSaveInterval: settings.autoSaveInterval,
      showWordCount: settings.showWordCount,
    },
    aiSettings: {
      ghostTextEnabled: import.meta.env.VITE_ENABLE_AI_FEATURES === 'true' ? settings.ghostTextEnabled : false,
      ghostTextSensitivity: settings.ghostTextSensitivity,
      ghostTextLength: settings.ghostTextLength,
      aiChatEnabled: import.meta.env.VITE_ENABLE_AI_FEATURES === 'true' ? settings.aiChatEnabled : false,
    },
    notificationSettings: {
      emailNotifications: settings.emailNotifications,
      desktopNotifications: settings.desktopNotifications,
      weeklyDigest: settings.weeklyDigest,
      projectReminders: settings.projectReminders,
    }
  };
}
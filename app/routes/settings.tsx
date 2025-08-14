import type { Route } from "./+types/settings";
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { persistLanguage } from '~/lib/cookie-utils';
import { ProtectedRoute } from "~/components/auth/ProtectedRoute";
import { useAuth } from "~/lib/auth-context";
import { useUserSettings } from "~/hooks/useUserSettings";
import { useNotification } from "~/lib/notification-context";
import { 
  ArrowLeft,
  FileText,
  User,
  Settings,
  LogOut,
  ChevronDown,
  Palette,
  Type,
  Sparkles,
  Bell,
  CreditCard,
  Shield,
  Globe,
  Save,
  Check
} from "lucide-react";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "~/components/ui/tabs";
import { LanguageSelector } from "~/components/ui/language-selector";

export function meta({}: Route.MetaArgs): Route.Meta {
  return [
    { title: "Settings - SonnetryAI" },
    { name: "description", content: "Customize your SonnetryAI experience" },
  ];
}

// Toggle Switch Component (custom implementation)
function ToggleSwitch({ checked, onChange, disabled = false, ...props }: { 
  checked: boolean; 
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  [key: string]: any;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      {...props}
      className={`
        relative inline-flex h-6 w-11 items-center rounded-full transition-all duration-300
        ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
        ${checked ? 'bg-purple-500 shadow-lg shadow-purple-500/20' : 'bg-gray-700'}
        hover:shadow-lg hover:shadow-purple-500/10
      `}
    >
      <span
        className={`
          inline-block h-4 w-4 transform rounded-full bg-white transition-all duration-300
          ${checked ? 'translate-x-6' : 'translate-x-1'}
          shadow-sm
        `}
      />
    </button>
  );
}

// Settings Section Component
function SettingsSection({ title, description, children }: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-white/[0.02] rounded-xl border border-white/[0.08] p-6">
      <div className="mb-6">
        <h3 className="text-xl font-semibold text-white">{title}</h3>
        {description && (
          <p className="text-sm text-gray-400 mt-2">{description}</p>
        )}
      </div>
      <div className="space-y-4">
        {children}
      </div>
    </div>
  );
}

// Settings Row Component
function SettingsRow({ label, description, children }: {
  label: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between py-3 border-b border-white/[0.08] last:border-0">
      <div className="flex-1 pr-4">
        <Label className="text-white font-medium">{label}</Label>
        {description && (
          <p className="text-sm text-gray-400 mt-1">{description}</p>
        )}
      </div>
      <div className="flex items-center">
        {children}
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { user, profile, signOut, updateProfile } = useAuth();
  const { 
    settings, 
    loading: settingsLoading, 
    error: settingsError,
    updateSettings,
    updateSetting 
  } = useUserSettings();
  const { showSuccess, showError } = useNotification();
  
  // Local state for form management
  const [localSettings, setLocalSettings] = useState(settings);
  const [displayName, setDisplayName] = useState(profile?.full_name || user?.email?.split('@')[0] || 'Writer');
  const [email] = useState(user?.email || '');

  // Update local settings when user settings change
  useEffect(() => {
    setLocalSettings(settings);
    // Reset all section changes when settings are loaded
    setEditorChanges(false);
    setAiChanges(false);
    setNotificationChanges(false);
    setAccountChanges(false);
  }, [settings]);

  // Update display name when profile changes
  useEffect(() => {
    if (profile && user) {
      setDisplayName(profile.full_name || user.email?.split('@')[0] || 'Writer');
    }
  }, [profile, user]);

  // Sync language setting when i18n language changes (e.g., from header selector)
  useEffect(() => {
    if (i18n.language && localSettings.language !== i18n.language) {
      setLocalSettings(prev => ({
        ...prev,
        language: i18n.language
      }));
    }
  }, [i18n.language, localSettings.language]);

  // Check for display name changes
  useEffect(() => {
    const originalDisplayName = profile?.full_name || user?.email?.split('@')[0] || 'Writer';
    const hasDisplayNameChange = displayName !== originalDisplayName;
    setAccountChanges(prev => {
      // Check if there are other account changes
      const accountKeys = ['language', 'timezone'];
      const hasOtherAccountChanges = accountKeys.some(key => localSettings[key as keyof typeof settings] !== settings[key as keyof typeof settings]);
      return hasDisplayNameChange || hasOtherAccountChanges;
    });
  }, [displayName, profile, user, localSettings, settings]);

  // Section-specific change tracking
  const [editorChanges, setEditorChanges] = useState(false);
  const [aiChanges, setAiChanges] = useState(false);
  const [notificationChanges, setNotificationChanges] = useState(false);
  const [accountChanges, setAccountChanges] = useState(false);
  const [saving, setSaving] = useState(false);

  // Helper function to check which section a setting belongs to
  const getSettingSection = (key: string): 'editor' | 'ai' | 'notification' | 'account' => {
    const editorKeys = ['fontSize', 'fontFamily', 'autoSave', 'autoSaveInterval', 'showWordCount', 'showLineNumbers', 'theme'];
    const aiKeys = ['ghostTextEnabled', 'ghostTextSensitivity', 'ghostTextLength', 'aiChatEnabled', 'aiSuggestionStyle'];
    const notificationKeys = ['emailNotifications', 'desktopNotifications', 'weeklyDigest', 'projectReminders'];
    const accountKeys = ['language', 'timezone'];

    if (editorKeys.includes(key)) return 'editor';
    if (aiKeys.includes(key)) return 'ai';
    if (notificationKeys.includes(key)) return 'notification';
    if (accountKeys.includes(key)) return 'account';
    return 'editor'; // default
  };

  // Check for changes in each section
  const checkSectionChanges = (newSettings: typeof settings) => {
    const editorKeys = ['fontSize', 'fontFamily', 'autoSave', 'autoSaveInterval', 'showWordCount', 'showLineNumbers', 'theme'];
    const aiKeys = ['ghostTextEnabled', 'ghostTextSensitivity', 'ghostTextLength', 'aiChatEnabled', 'aiSuggestionStyle'];
    const notificationKeys = ['emailNotifications', 'desktopNotifications', 'weeklyDigest', 'projectReminders'];
    const accountKeys = ['language', 'timezone'];

    const hasEditorChanges = editorKeys.some(key => newSettings[key as keyof typeof settings] !== settings[key as keyof typeof settings]);
    const hasAiChanges = aiKeys.some(key => newSettings[key as keyof typeof settings] !== settings[key as keyof typeof settings]);
    const hasNotificationChanges = notificationKeys.some(key => newSettings[key as keyof typeof settings] !== settings[key as keyof typeof settings]);
    const hasAccountChanges = accountKeys.some(key => newSettings[key as keyof typeof settings] !== settings[key as keyof typeof settings]);

    setEditorChanges(hasEditorChanges);
    setAiChanges(hasAiChanges);
    setNotificationChanges(hasNotificationChanges);
    setAccountChanges(hasAccountChanges);
  };

  const updateLocalSetting = (key: string, value: any) => {
    setLocalSettings(prev => {
      const newSettings = { ...prev, [key]: value };
      checkSectionChanges(newSettings);
      return newSettings;
    });
  };

  const handleSave = async () => {
    if (!user) return;
    
    setSaving(true);
    try {
      // Save settings using the hook
      const success = await updateSettings(localSettings);

      if (success) {
        // Update display name in profile if changed
        if (displayName !== profile?.full_name) {
          const { error: profileError } = await updateProfile({
            full_name: displayName
          });
          
          if (profileError) {
            console.error('Failed to update profile:', profileError);
          }
        }

        // Reset all section changes after successful save
        setEditorChanges(false);
        setAiChanges(false);
        setNotificationChanges(false);
        setAccountChanges(false);
        
        // Update language if changed
        if (localSettings.language !== i18n.language) {
          i18n.changeLanguage(localSettings.language);
          // Save to both localStorage and cookie for SSR/CSR consistency
          persistLanguage(localSettings.language);
        }

        // Show success message
        showSuccess(t('settings.saved'));
      } else {
        showError(t('settings.saveError'));
      }
    } catch (error) {
      console.error('Settings save error:', error);
      showError(t('settings.saveError'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-gray-950 to-slate-900">
      {/* Navigation Header */}
      <header className="border-b border-white/[0.08] bg-gray-950/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="flex items-center justify-between py-4">
            {/* Logo */}
            <div className="flex items-center gap-8">
              <Link to="/" className="flex items-center space-x-2">
                <motion.div
                  whileHover={{ rotate: 360 }}
                  transition={{ duration: 0.5 }}
                >
                  <FileText className="h-8 w-8 text-purple-400" />
                </motion.div>
                <span className="text-xl font-bold gradient-text-premium">
                  SonnetryAI
                </span>
              </Link>
              <nav className="hidden md:flex items-center gap-6">
                <Link to="/dashboard" className="text-gray-300 hover:text-white transition-colors">
                  {t('common.dashboard')}
                </Link>
              </nav>
            </div>

            {/* Right Actions */}
            <div className="flex items-center gap-4">
              <LanguageSelector />

              {/* Profile Dropdown */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    className="flex items-center gap-2 text-white hover:text-white hover:bg-white/10"
                  >
                    <div className="h-8 w-8 rounded-full bg-gradient-to-br from-purple-500 to-indigo-500 flex items-center justify-center">
                      <User className="h-4 w-4 text-white" />
                    </div>
                    <ChevronDown className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="bg-gray-900/95 backdrop-blur-lg border-gray-700 w-48">
                  <DropdownMenuLabel className="text-white">
                    <div className="flex flex-col">
                      <span className="font-medium">{profile?.full_name || user?.email?.split('@')[0] || '사용자'}</span>
                      <span className="text-xs text-gray-400 font-normal">{user?.email}</span>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator className="bg-gray-700" />
                  <DropdownMenuItem 
                    onClick={() => navigate('/profile')}
                    className="text-white hover:text-white hover:bg-white/10 cursor-pointer"
                  >
                    <User className="mr-2 h-4 w-4" />
                    {t('common.profile')}
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    onClick={() => navigate('/help')}
                    className="text-white hover:text-white hover:bg-white/10 cursor-pointer"
                  >
                    <Settings className="mr-2 h-4 w-4" />
                    {t('help.title')}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="bg-gray-700" />
                  <DropdownMenuItem 
                    onClick={async () => {
                      await signOut();
                      navigate('/login');
                    }}
                    className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    {t('common.logout')}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-6 lg:px-8 py-8">
        {/* Back Button */}
        <Button
          onClick={() => navigate('/dashboard')}
          variant="ghost"
          className="mb-8 text-gray-300 hover:text-white hover:bg-white/10"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          {t('settings.backToDashboard')}
        </Button>

        {/* Page Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">
            {t('settings.title')}
          </h1>
          <p className="text-gray-400">
            {t('settings.subtitle')}
          </p>
        </div>

        {/* Settings Container */}
        <Tabs defaultValue="editor" className="w-full">
          <div className="bg-white/[0.02] rounded-2xl border border-white/[0.08] overflow-hidden">
            <div className="grid gap-0 lg:grid-cols-[280px_1fr]">
              {/* Sidebar Navigation */}
              <div className="bg-white/[0.02] border-r border-white/[0.08] p-6">
                <TabsList className="flex flex-col h-auto w-full bg-transparent p-0 gap-2">
                  <TabsTrigger 
                    value="editor"
                    className="w-full justify-start gap-3 px-4 py-3 data-[state=active]:bg-purple-500/10 data-[state=active]:text-purple-300 data-[state=active]:border-purple-500/30 border border-transparent rounded-lg hover:bg-white/[0.03] transition-all"
                  >
                    <Type className="h-5 w-5" />
                    <span className="font-medium">{t('settings.tabs.editor')}</span>
                  </TabsTrigger>
                  <TabsTrigger 
                    value="ai"
                    className="w-full justify-start gap-3 px-4 py-3 data-[state=active]:bg-purple-500/10 data-[state=active]:text-purple-300 data-[state=active]:border-purple-500/30 border border-transparent rounded-lg hover:bg-white/[0.03] transition-all"
                  >
                    <Sparkles className="h-5 w-5" />
                    <span className="font-medium">{t('settings.tabs.ai')}</span>
                  </TabsTrigger>
                  <TabsTrigger 
                    value="notifications"
                    className="w-full justify-start gap-3 px-4 py-3 data-[state=active]:bg-purple-500/10 data-[state=active]:text-purple-300 data-[state=active]:border-purple-500/30 border border-transparent rounded-lg hover:bg-white/[0.03] transition-all"
                  >
                    <Bell className="h-5 w-5" />
                    <span className="font-medium">{t('settings.tabs.notifications')}</span>
                  </TabsTrigger>
                  <TabsTrigger 
                    value="account"
                    className="w-full justify-start gap-3 px-4 py-3 data-[state=active]:bg-purple-500/10 data-[state=active]:text-purple-300 data-[state=active]:border-purple-500/30 border border-transparent rounded-lg hover:bg-white/[0.03] transition-all"
                  >
                    <User className="h-5 w-5" />
                    <span className="font-medium">{t('settings.tabs.account')}</span>
                  </TabsTrigger>
                  <TabsTrigger 
                    value="billing"
                    className="w-full justify-start gap-3 px-4 py-3 data-[state=active]:bg-purple-500/10 data-[state=active]:text-purple-300 data-[state=active]:border-purple-500/30 border border-transparent rounded-lg hover:bg-white/[0.03] transition-all"
                  >
                    <CreditCard className="h-5 w-5" />
                    <span className="font-medium">{t('settings.tabs.billing')}</span>
                  </TabsTrigger>
                </TabsList>
              </div>

              {/* Content Area */}
              <div className="p-8">
                {/* Editor Settings */}
                <TabsContent value="editor" className="mt-0">
                  <div className="space-y-8">
                    <SettingsSection
                      title={t('settings.editor.title')}
                      description={t('settings.editor.description')}
                    >
                      <SettingsRow
                        label={t('settings.editor.fontSize')}
                        description={t('settings.editor.fontSizeDesc')}
                      >
                        <Select
                          value={localSettings.fontSize}
                          onValueChange={(value) => updateLocalSetting('fontSize', value)}
                        >
                          <SelectTrigger 
                            data-testid="fontSize-select"
                            className="w-32 bg-white/[0.05] border-white/[0.12] text-white hover:bg-white/[0.08] transition-colors"
                          >
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="14">14px</SelectItem>
                            <SelectItem value="16">16px</SelectItem>
                            <SelectItem value="18">18px</SelectItem>
                            <SelectItem value="20">20px</SelectItem>
                          </SelectContent>
                        </Select>
                      </SettingsRow>

                      <SettingsRow
                        label={t('settings.editor.fontFamily')}
                        description={t('settings.editor.fontFamilyDesc')}
                      >
                        <Select
                          value={localSettings.fontFamily}
                          onValueChange={(value) => updateLocalSetting('fontFamily', value)}
                        >
                          <SelectTrigger className="w-48 bg-white/[0.05] border-white/[0.12] text-white hover:bg-white/[0.08] transition-colors">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="ia-writer-mono">iA Writer Mono</SelectItem>
                            <SelectItem value="inter">Inter</SelectItem>
                            <SelectItem value="roboto-mono">Roboto Mono</SelectItem>
                            <SelectItem value="source-code-pro">Source Code Pro</SelectItem>
                          </SelectContent>
                        </Select>
                      </SettingsRow>

                      <SettingsRow
                        label={t('settings.editor.autoSave')}
                        description={t('settings.editor.autoSaveDesc')}
                      >
                        <ToggleSwitch
                          checked={localSettings.autoSave}
                          onChange={(checked) => updateLocalSetting('autoSave', checked)}
                          data-testid="autoSave-toggle"
                        />
                      </SettingsRow>

                      {localSettings.autoSave && (
                        <SettingsRow
                          label={t('settings.editor.autoSaveInterval')}
                          description={t('settings.editor.autoSaveIntervalDesc')}
                        >
                          <Select
                            value={localSettings.autoSaveInterval}
                            onValueChange={(value) => updateLocalSetting('autoSaveInterval', value)}
                          >
                            <SelectTrigger className="w-32 bg-white/[0.03] border-white/[0.08] text-white">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="1">{t('settings.editor.seconds', { count: 1 })}</SelectItem>
                              <SelectItem value="2">{t('settings.editor.seconds', { count: 2 })}</SelectItem>
                              <SelectItem value="5">{t('settings.editor.seconds', { count: 5 })}</SelectItem>
                              <SelectItem value="10">{t('settings.editor.seconds', { count: 10 })}</SelectItem>
                            </SelectContent>
                          </Select>
                        </SettingsRow>
                      )}

                      <SettingsRow
                        label={t('settings.editor.showWordCount')}
                        description={t('settings.editor.showWordCountDesc')}
                      >
                        <ToggleSwitch
                          checked={localSettings.showWordCount}
                          onChange={(checked) => updateLocalSetting('showWordCount', checked)}
                        />
                      </SettingsRow>

                      {/* Save Button for Editor Settings */}
                      <div className="mt-8 flex flex-col items-start gap-3">
                        <Button
                          onClick={handleSave}
                          disabled={saving || !editorChanges}
                          className={`
                            px-6 py-2.5 rounded-lg font-medium transition-all duration-300 shadow-lg
                            ${editorChanges 
                              ? 'bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white shadow-purple-500/25 hover:shadow-purple-500/40' 
                              : 'bg-gray-700 text-gray-400 cursor-not-allowed shadow-none'
                            }
                            ${saving ? 'animate-pulse' : ''}
                          `}
                        >
                          {saving ? (
                            <>
                              <motion.div
                                animate={{ rotate: 360 }}
                                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                                className="inline-block"
                              >
                                <Save className="mr-2 h-4 w-4" />
                              </motion.div>
                              {t('settings.saving')}
                            </>
                          ) : (
                            <>
                              <Save className="mr-2 h-4 w-4" />
                              {t('settings.saveButtons.editor')}
                            </>
                          )}
                        </Button>
                        {editorChanges && (
                          <motion.p 
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="text-sm text-purple-300 bg-purple-500/10 px-3 py-1.5 rounded-md border border-purple-500/20"
                          >
                            {t('settings.changesDetected')}
                          </motion.p>
                        )}
                      </div>
                    </SettingsSection>
                  </div>
                </TabsContent>

                {/* AI Settings */}
                <TabsContent value="ai" className="mt-0">
                  <div className="space-y-8">
                    <SettingsSection
                      title={t('settings.ai.title')}
                      description={t('settings.ai.description')}
                    >
                      <SettingsRow
                        label={t('settings.ai.ghostText')}
                        description={t('settings.ai.ghostTextDesc')}
                      >
                        <ToggleSwitch
                          checked={localSettings.ghostTextEnabled}
                          onChange={(checked) => updateLocalSetting('ghostTextEnabled', checked)}
                        />
                      </SettingsRow>

                      {localSettings.ghostTextEnabled && (
                        <>
                          <SettingsRow
                            label={t('settings.ai.sensitivity')}
                            description={t('settings.ai.sensitivityDesc')}
                          >
                            <Select
                              value={localSettings.ghostTextSensitivity}
                              onValueChange={(value) => updateLocalSetting('ghostTextSensitivity', value)}
                            >
                              <SelectTrigger className="w-40 bg-white/[0.03] border-white/[0.08] text-white">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="conservative">{t('settings.ai.conservative')}</SelectItem>
                                <SelectItem value="balanced">{t('settings.ai.balanced')}</SelectItem>
                                <SelectItem value="creative">{t('settings.ai.creative')}</SelectItem>
                              </SelectContent>
                            </Select>
                          </SettingsRow>

                          <SettingsRow
                            label={t('settings.ai.suggestionLength')}
                            description={t('settings.ai.suggestionLengthDesc')}
                          >
                            <Select
                              value={localSettings.ghostTextLength}
                              onValueChange={(value) => updateLocalSetting('ghostTextLength', value)}
                            >
                              <SelectTrigger className="w-40 bg-white/[0.03] border-white/[0.08] text-white">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="short">{t('settings.ai.short')}</SelectItem>
                                <SelectItem value="medium">{t('settings.ai.medium')}</SelectItem>
                                <SelectItem value="long">{t('settings.ai.long')}</SelectItem>
                              </SelectContent>
                            </Select>
                          </SettingsRow>
                        </>
                      )}

                      <SettingsRow
                        label={t('settings.ai.chat')}
                        description={t('settings.ai.chatDesc')}
                      >
                        <ToggleSwitch
                          checked={localSettings.aiChatEnabled}
                          onChange={(checked) => updateLocalSetting('aiChatEnabled', checked)}
                        />
                      </SettingsRow>

                      {/* Save Button for AI Settings */}
                      <div className="mt-8 flex flex-col items-start gap-3">
                        <Button
                          onClick={handleSave}
                          disabled={saving || !aiChanges}
                          className={`
                            px-6 py-2.5 rounded-lg font-medium transition-all duration-300 shadow-lg
                            ${aiChanges 
                              ? 'bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white shadow-purple-500/25 hover:shadow-purple-500/40' 
                              : 'bg-gray-700 text-gray-400 cursor-not-allowed shadow-none'
                            }
                            ${saving ? 'animate-pulse' : ''}
                          `}
                        >
                          {saving ? (
                            <>
                              <motion.div
                                animate={{ rotate: 360 }}
                                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                                className="inline-block"
                              >
                                <Save className="mr-2 h-4 w-4" />
                              </motion.div>
                              {t('settings.saving')}
                            </>
                          ) : (
                            <>
                              <Save className="mr-2 h-4 w-4" />
                              {t('settings.saveButtons.ai')}
                            </>
                          )}
                        </Button>
                        {aiChanges && (
                          <motion.p 
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="text-sm text-purple-300 bg-purple-500/10 px-3 py-1.5 rounded-md border border-purple-500/20"
                          >
                            {t('settings.changesDetected')}
                          </motion.p>
                        )}
                      </div>
                    </SettingsSection>
                  </div>
                </TabsContent>

                {/* Notification Settings */}
                <TabsContent value="notifications" className="mt-0">
                  <div className="space-y-8">
                    <SettingsSection
                      title={t('settings.notifications.title')}
                      description={t('settings.notifications.description')}
                    >
                      <SettingsRow
                        label={t('settings.notifications.email')}
                        description={t('settings.notifications.emailDesc')}
                      >
                        <ToggleSwitch
                          checked={localSettings.emailNotifications}
                          onChange={(checked) => updateLocalSetting('emailNotifications', checked)}
                        />
                      </SettingsRow>

                      <SettingsRow
                        label={t('settings.notifications.desktop')}
                        description={t('settings.notifications.desktopDesc')}
                      >
                        <ToggleSwitch
                          checked={localSettings.desktopNotifications}
                          onChange={(checked) => updateLocalSetting('desktopNotifications', checked)}
                        />
                      </SettingsRow>

                      <SettingsRow
                        label={t('settings.notifications.weeklyDigest')}
                        description={t('settings.notifications.weeklyDigestDesc')}
                      >
                        <ToggleSwitch
                          checked={localSettings.weeklyDigest}
                          onChange={(checked) => updateLocalSetting('weeklyDigest', checked)}
                        />
                      </SettingsRow>

                      <SettingsRow
                        label={t('settings.notifications.projectReminders')}
                        description={t('settings.notifications.projectRemindersDesc')}
                      >
                        <ToggleSwitch
                          checked={localSettings.projectReminders}
                          onChange={(checked) => updateLocalSetting('projectReminders', checked)}
                        />
                      </SettingsRow>

                      {/* Save Button for Notification Settings */}
                      <div className="mt-8 flex flex-col items-start gap-3">
                        <Button
                          onClick={handleSave}
                          disabled={saving || !notificationChanges}
                          className={`
                            px-6 py-2.5 rounded-lg font-medium transition-all duration-300 shadow-lg
                            ${notificationChanges 
                              ? 'bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white shadow-purple-500/25 hover:shadow-purple-500/40' 
                              : 'bg-gray-700 text-gray-400 cursor-not-allowed shadow-none'
                            }
                            ${saving ? 'animate-pulse' : ''}
                          `}
                        >
                          {saving ? (
                            <>
                              <motion.div
                                animate={{ rotate: 360 }}
                                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                                className="inline-block"
                              >
                                <Save className="mr-2 h-4 w-4" />
                              </motion.div>
                              {t('settings.saving')}
                            </>
                          ) : (
                            <>
                              <Save className="mr-2 h-4 w-4" />
                              {t('settings.saveButtons.notifications')}
                            </>
                          )}
                        </Button>
                        {notificationChanges && (
                          <motion.p 
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="text-sm text-purple-300 bg-purple-500/10 px-3 py-1.5 rounded-md border border-purple-500/20"
                          >
                            {t('settings.changesDetected')}
                          </motion.p>
                        )}
                      </div>
                    </SettingsSection>
                  </div>
                </TabsContent>

                {/* Account Settings */}
                <TabsContent value="account" className="mt-0">
                  <div className="space-y-8">
                    <SettingsSection
                      title={t('settings.account.title')}
                      description={t('settings.account.description')}
                    >
                      <div className="space-y-4">
                        <div>
                          <Label htmlFor="displayName" className="text-gray-300">
                            {t('settings.account.displayName')}
                          </Label>
                          <Input
                            id="displayName"
                            value={displayName}
                            onChange={(e) => setDisplayName(e.target.value)}
                            className="mt-2 bg-white/[0.05] border-white/[0.12] text-white placeholder:text-gray-500 hover:bg-white/[0.08] focus:bg-white/[0.08] transition-colors"
                          />
                        </div>

                        <div>
                          <Label htmlFor="email" className="text-gray-300">
                            {t('settings.account.email')}
                          </Label>
                          <Input
                            id="email"
                            type="email"
                            value={email}
                            onChange={(e) => updateSetting('email', e.target.value)}
                            className="mt-2 bg-white/[0.03] border-white/[0.08] text-gray-400 disabled:opacity-50 disabled:cursor-not-allowed"
                            disabled
                          />
                          <p className="text-sm text-gray-500 mt-1">
                            {t('settings.account.emailNote')}
                          </p>
                        </div>

                        <div>
                          <Label htmlFor="language" className="text-gray-300">
                            {t('settings.account.language')}
                          </Label>
                          <Select
                            value={localSettings.language}
                            onValueChange={(value) => {
                              updateLocalSetting('language', value);
                              i18n.changeLanguage(value);
                              // Save to both localStorage and cookie for SSR/CSR consistency
                              persistLanguage(value);
                            }}
                          >
                            <SelectTrigger className="mt-2 bg-white/[0.03] border-white/[0.08] text-white">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="en">English</SelectItem>
                              <SelectItem value="ko">한국어</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div>
                          <Label htmlFor="timezone" className="text-gray-300">
                            {t('settings.account.timezone')}
                          </Label>
                          <Select
                            value={localSettings.timezone}
                            onValueChange={(value) => updateLocalSetting('timezone', value)}
                          >
                            <SelectTrigger className="mt-2 bg-white/[0.03] border-white/[0.08] text-white">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Asia/Seoul">Seoul (GMT+9)</SelectItem>
                              <SelectItem value="America/New_York">New York (GMT-5)</SelectItem>
                              <SelectItem value="Europe/London">London (GMT+0)</SelectItem>
                              <SelectItem value="Asia/Tokyo">Tokyo (GMT+9)</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      {/* Save Button for Account Settings */}
                      <div className="mt-8 flex flex-col items-start gap-3">
                        <Button
                          onClick={handleSave}
                          disabled={saving || !accountChanges}
                          className={`
                            px-6 py-2.5 rounded-lg font-medium transition-all duration-300 shadow-lg
                            ${accountChanges 
                              ? 'bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white shadow-purple-500/25 hover:shadow-purple-500/40' 
                              : 'bg-gray-700 text-gray-400 cursor-not-allowed shadow-none'
                            }
                            ${saving ? 'animate-pulse' : ''}
                          `}
                        >
                          {saving ? (
                            <>
                              <motion.div
                                animate={{ rotate: 360 }}
                                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                                className="inline-block"
                              >
                                <Save className="mr-2 h-4 w-4" />
                              </motion.div>
                              {t('settings.saving')}
                            </>
                          ) : (
                            <>
                              <Save className="mr-2 h-4 w-4" />
                              {t('settings.saveButtons.account')}
                            </>
                          )}
                        </Button>
                        {accountChanges && (
                          <motion.p 
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="text-sm text-purple-300 bg-purple-500/10 px-3 py-1.5 rounded-md border border-purple-500/20"
                          >
                            {t('settings.changesDetected')}
                          </motion.p>
                        )}
                      </div>

                      <div className="mt-8 pt-6 border-t border-white/[0.08]">
                        <h4 className="text-white font-medium mb-4">{t('settings.account.dangerZone')}</h4>
                        <Button
                          variant="outline"
                          className="border-red-500/50 text-red-400 hover:bg-red-500/10 hover:text-red-300 hover:border-red-500 transition-all"
                        >
                          {t('settings.account.deleteAccount')}
                        </Button>
                      </div>
                    </SettingsSection>
                  </div>
                </TabsContent>

                {/* Billing Settings */}
                <TabsContent value="billing" className="mt-0">
                  <div className="space-y-8">
                    <SettingsSection
                      title={t('settings.billing.title')}
                      description={t('settings.billing.description')}
                    >
                      {/* Current Plan */}
                      <div className="bg-gradient-to-br from-purple-500/10 to-indigo-500/10 rounded-xl border border-purple-500/30 p-6 mb-6 relative overflow-hidden">
                        <div className="absolute inset-0 bg-gradient-to-br from-purple-500/5 to-indigo-500/5" />
                        <div className="relative z-10 flex items-center justify-between mb-4">
                          <div>
                            <h4 className="text-lg font-semibold text-white">
                              {t('settings.billing.currentPlan')}
                            </h4>
                            <p className="text-purple-300 text-2xl font-bold mt-1">
                              {t('settings.billing.proPlan')}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-gray-400 text-sm">{t('settings.billing.nextBilling')}</p>
                            <p className="text-white font-medium">2025-08-15</p>
                          </div>
                        </div>
                        <div className="relative z-10 flex gap-4">
                          <Button
                            variant="outline"
                            className="border-purple-500/50 text-purple-300 hover:bg-purple-500/20 hover:border-purple-500 hover:text-purple-200 transition-all"
                          >
                            {t('settings.billing.changePlan')}
                          </Button>
                          <Button
                            variant="ghost"
                            className="text-gray-400 hover:text-white hover:bg-white/10 transition-all"
                          >
                            {t('settings.billing.cancelSubscription')}
                          </Button>
                        </div>
                      </div>

                      {/* Payment Method */}
                      <div className="space-y-4">
                        <h4 className="text-white font-medium">{t('settings.billing.paymentMethod')}</h4>
                        <div className="flex items-center justify-between p-4 bg-white/[0.02] rounded-lg border border-white/[0.08]">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-6 bg-gradient-to-r from-blue-500 to-blue-600 rounded flex items-center justify-center text-white text-xs font-bold">
                              VISA
                            </div>
                            <div>
                              <p className="text-white">•••• •••• •••• 4242</p>
                              <p className="text-sm text-gray-400">{t('settings.billing.expires')} 12/25</p>
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-gray-400 hover:text-white"
                          >
                            {t('settings.billing.update')}
                          </Button>
                        </div>
                      </div>

                      {/* Billing History */}
                      <div className="mt-8">
                        <h4 className="text-white font-medium mb-4">{t('settings.billing.history')}</h4>
                        <div className="space-y-3">
                          {[
                            { date: '2025-07-15', amount: '$10.00', status: 'Paid' },
                            { date: '2025-06-15', amount: '$10.00', status: 'Paid' },
                            { date: '2025-05-15', amount: '$10.00', status: 'Paid' },
                          ].map((invoice, index) => (
                            <div
                              key={index}
                              className="flex items-center justify-between p-3 bg-white/[0.02] rounded-lg"
                            >
                              <div>
                                <p className="text-white">{invoice.date}</p>
                                <p className="text-sm text-gray-400">{t('settings.billing.monthlySubscription')}</p>
                              </div>
                              <div className="flex items-center gap-4">
                                <span className="text-white font-medium">{invoice.amount}</span>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="text-gray-400 hover:text-white"
                                >
                                  {t('settings.billing.download')}
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </SettingsSection>
                  </div>
                </TabsContent>
              </div>
            </div>
          </div>
        </Tabs>


      </main>
    </div>
    </ProtectedRoute>
  );
}
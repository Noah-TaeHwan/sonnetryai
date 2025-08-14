import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { 
  Settings, 
  Sparkles, 
  MessageSquare, 
  BookOpen,
  Zap,
  Check,
  X
} from "lucide-react";
import { Button } from "~/components/ui/button";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogFooter
} from "~/components/ui/dialog";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "~/components/ui/select";
import { Label } from "~/components/ui/label";
import { Switch } from "~/components/ui/switch";
import { Separator } from "~/components/ui/separator";
import { Badge } from "~/components/ui/badge";
import { cn } from "~/lib/utils";
import { AIChatService } from "~/lib/ai-chat-service";
import { 
  AIResponseQualityManager, 
  type ResponseQualitySettings, 
  type ResponseLength, 
  type CreativityLevel, 
  type Genre 
} from "~/lib/ai-response-quality-manager";
import { useAuth } from "~/lib/auth-context";

interface AIQualitySettingsProps {
  onSettingsChange?: (settings: ResponseQualitySettings) => void;
}

export function AIQualitySettings({ onSettingsChange }: AIQualitySettingsProps) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [settings, setSettings] = useState<ResponseQualitySettings>(
    AIResponseQualityManager.getDefaultSettings()
  );
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Load user settings on mount
  useEffect(() => {
    if (user?.id) {
      loadUserSettings();
    }
  }, [user?.id]);

  const loadUserSettings = async () => {
    if (!user?.id) return;
    
    setIsLoading(true);
    try {
      const userSettings = await AIChatService.getQualitySettings(user.id);
      setSettings(userSettings);
    } catch (error) {
      console.error('Failed to load quality settings:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const saveSettings = async () => {
    if (!user?.id) return;
    
    setIsSaving(true);
    try {
      await AIChatService.updateQualitySettings(user.id, settings);
      onSettingsChange?.(settings);
      setIsOpen(false);
    } catch (error) {
      console.error('Failed to save quality settings:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const updateSettings = (updates: Partial<ResponseQualitySettings>) => {
    setSettings(prev => ({ ...prev, ...updates }));
  };

  const updateUserPreferences = (updates: Partial<ResponseQualitySettings['userPreferences']>) => {
    setSettings(prev => ({
      ...prev,
      userPreferences: { ...prev.userPreferences, ...updates }
    }));
  };

  const lengthOptions: { value: ResponseLength; label: string; description: string }[] = [
    { 
      value: 'brief', 
      label: t('ai.quality.length.brief', '간단'), 
      description: t('ai.quality.length.briefDesc', '100-200자, 핵심만 간결하게') 
    },
    { 
      value: 'detailed', 
      label: t('ai.quality.length.detailed', '상세'), 
      description: t('ai.quality.length.detailedDesc', '300-600자, 구체적인 설명 포함') 
    },
    { 
      value: 'comprehensive', 
      label: t('ai.quality.length.comprehensive', '매우 상세'), 
      description: t('ai.quality.length.comprehensiveDesc', '600자 이상, 포괄적인 분석') 
    }
  ];

  const creativityOptions: { value: CreativityLevel; label: string; description: string }[] = [
    { 
      value: 'conservative', 
      label: t('ai.quality.creativity.conservative', '보수적'), 
      description: t('ai.quality.creativity.conservativeDesc', '검증된 방법, 안전한 조언') 
    },
    { 
      value: 'balanced', 
      label: t('ai.quality.creativity.balanced', '균형'), 
      description: t('ai.quality.creativity.balancedDesc', '전통과 혁신의 조화') 
    },
    { 
      value: 'creative', 
      label: t('ai.quality.creativity.creative', '창의적'), 
      description: t('ai.quality.creativity.creativeDesc', '혁신적이고 독창적인 아이디어') 
    }
  ];

  const genreOptions: { value: Genre; label: string }[] = [
    { value: 'general', label: t('ai.quality.genre.general', '일반') },
    { value: 'fantasy', label: t('ai.quality.genre.fantasy', '판타지') },
    { value: 'romance', label: t('ai.quality.genre.romance', '로맨스') },
    { value: 'mystery', label: t('ai.quality.genre.mystery', '미스터리') },
    { value: 'thriller', label: t('ai.quality.genre.thriller', '스릴러') },
    { value: 'sci-fi', label: t('ai.quality.genre.scifi', 'SF') },
    { value: 'historical', label: t('ai.quality.genre.historical', '역사소설') },
    { value: 'literary', label: t('ai.quality.genre.literary', '문학소설') },
    { value: 'young-adult', label: t('ai.quality.genre.ya', '청소년소설') },
    { value: 'horror', label: t('ai.quality.genre.horror', '호러') },
    { value: 'comedy', label: t('ai.quality.genre.comedy', '코미디') },
    { value: 'drama', label: t('ai.quality.genre.drama', '드라마') }
  ];

  const formalityOptions: { value: 'casual' | 'professional' | 'academic'; label: string }[] = [
    { value: 'casual', label: t('ai.quality.formality.casual', '친근함') },
    { value: 'professional', label: t('ai.quality.formality.professional', '전문적') },
    { value: 'academic', label: t('ai.quality.formality.academic', '학술적') }
  ];

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
          <Settings className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-purple-500" />
            {t('ai.quality.title', 'AI 응답 품질 설정')}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Response Length */}
          <div className="space-y-3">
            <Label className="text-sm font-medium flex items-center gap-2">
              <MessageSquare className="h-4 w-4" />
              {t('ai.quality.responseLength', '응답 길이')}
            </Label>
            <div className="grid grid-cols-1 gap-2">
              {lengthOptions.map((option) => (
                <div
                  key={option.value}
                  className={cn(
                    "p-3 border rounded-lg cursor-pointer transition-colors",
                    settings.length === option.value
                      ? "border-purple-500 bg-purple-50 dark:bg-purple-950/20"
                      : "border-gray-200 hover:border-gray-300"
                  )}
                  onClick={() => updateSettings({ length: option.value })}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-medium">{option.label}</div>
                      <div className="text-sm text-gray-600 dark:text-gray-400">
                        {option.description}
                      </div>
                    </div>
                    {settings.length === option.value && (
                      <Check className="h-4 w-4 text-purple-500" />
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <Separator />

          {/* Creativity Level */}
          <div className="space-y-3">
            <Label className="text-sm font-medium flex items-center gap-2">
              <Zap className="h-4 w-4" />
              {t('ai.quality.creativityLevel', '창의성 수준')}
            </Label>
            <div className="grid grid-cols-1 gap-2">
              {creativityOptions.map((option) => (
                <div
                  key={option.value}
                  className={cn(
                    "p-3 border rounded-lg cursor-pointer transition-colors",
                    settings.creativity === option.value
                      ? "border-purple-500 bg-purple-50 dark:bg-purple-950/20"
                      : "border-gray-200 hover:border-gray-300"
                  )}
                  onClick={() => updateSettings({ creativity: option.value })}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-medium">{option.label}</div>
                      <div className="text-sm text-gray-600 dark:text-gray-400">
                        {option.description}
                      </div>
                    </div>
                    {settings.creativity === option.value && (
                      <Check className="h-4 w-4 text-purple-500" />
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <Separator />

          {/* Genre Specialization */}
          <div className="space-y-3">
            <Label className="text-sm font-medium flex items-center gap-2">
              <BookOpen className="h-4 w-4" />
              {t('ai.quality.genreSpecialization', '장르 특화')}
            </Label>
            <Select
              value={settings.genre}
              onValueChange={(value: Genre) => updateSettings({ genre: value })}
            >
              <SelectTrigger>
                <SelectValue placeholder={t('ai.quality.selectGenre', '장르를 선택하세요')} />
              </SelectTrigger>
              <SelectContent>
                {genreOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Separator />

          {/* User Preferences */}
          <div className="space-y-4">
            <Label className="text-sm font-medium">
              {t('ai.quality.userPreferences', '사용자 선호도')}
            </Label>

            {/* Formality Level */}
            <div className="space-y-2">
              <Label className="text-sm text-gray-600 dark:text-gray-400">
                {t('ai.quality.formalityLevel', '어조')}
              </Label>
              <Select
                value={settings.userPreferences?.formalityLevel}
                onValueChange={(value: 'casual' | 'professional' | 'academic') => 
                  updateUserPreferences({ formalityLevel: value })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {formalityOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Preference Switches */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-sm">
                  {t('ai.quality.includeExamples', '구체적인 예시 포함')}
                </Label>
                <Switch
                  checked={settings.userPreferences?.includeExamples}
                  onCheckedChange={(checked) => 
                    updateUserPreferences({ includeExamples: checked })
                  }
                />
              </div>

              <div className="flex items-center justify-between">
                <Label className="text-sm">
                  {t('ai.quality.includeExplanations', '조언의 이유 설명')}
                </Label>
                <Switch
                  checked={settings.userPreferences?.includeExplanations}
                  onCheckedChange={(checked) => 
                    updateUserPreferences({ includeExplanations: checked })
                  }
                />
              </div>

              <div className="flex items-center justify-between">
                <Label className="text-sm">
                  {t('ai.quality.preferActionableAdvice', '실행 가능한 조언 우선')}
                </Label>
                <Switch
                  checked={settings.userPreferences?.preferActionableAdvice}
                  onCheckedChange={(checked) => 
                    updateUserPreferences({ preferActionableAdvice: checked })
                  }
                />
              </div>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setIsOpen(false)}>
            {t('common.cancel', '취소')}
          </Button>
          <Button onClick={saveSettings} disabled={isSaving}>
            {isSaving ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                {t('common.saving', '저장 중...')}
              </>
            ) : (
              t('common.save', '저장')
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
import React from "react";
import { useTranslation } from "react-i18next";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Brain, 
  ChevronDown, 
  Settings, 
  RotateCcw,
  TrendingUp,
  Clock,
  Zap,
  User,
  AlertCircle,
  CheckCircle,
  Sliders
} from "lucide-react";
import { Card, CardHeader, CardContent } from "~/components/ui/card";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Slider } from "~/components/ui/slider";
import { Switch } from "~/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs";
import { cn } from "~/lib/utils";
import { contextAwarenessEngine } from "~/lib/context-awareness-engine";
import { useNotification } from "~/lib/notification-context";

interface PatternInsightsCardProps {
  isExpanded: boolean;
  onToggle: () => void;
  enabled?: boolean;
}

export function PatternInsightsCard({ 
  isExpanded, 
  onToggle,
  enabled = true
}: PatternInsightsCardProps) {
  const { t } = useTranslation();
  const { showSuccess, showError } = useNotification();
  
  const [insights, setInsights] = React.useState<any>(null);
  const [userPattern, setUserPattern] = React.useState<any>(null);
  const [isEditing, setIsEditing] = React.useState(false);
  const [tempSettings, setTempSettings] = React.useState<any>({});
  const [loading, setLoading] = React.useState(false);

  // Load insights and pattern when enabled and expanded
  React.useEffect(() => {
    if (enabled && isExpanded) {
      loadData();
    }
  }, [enabled, isExpanded]);

  const loadData = () => {
    try {
      const learningInsights = contextAwarenessEngine.getLearningInsights();
      const currentPattern = contextAwarenessEngine.getUserPattern();
      
      setInsights(learningInsights);
      setUserPattern(currentPattern);
      setTempSettings(currentPattern);
    } catch (error) {
      console.error('Error loading pattern data:', error);
    }
  };

  const handleSaveSettings = async () => {
    setLoading(true);
    try {
      contextAwarenessEngine.updateUserPattern(tempSettings);
      setUserPattern(tempSettings);
      setIsEditing(false);
      showSuccess(t("editor.settingsSaved"));
      loadData(); // Reload to get updated insights
    } catch (error) {
      console.error('Error saving settings:', error);
      showError(t("editor.settingsError"));
    } finally {
      setLoading(false);
    }
  };

  const handleResetLearning = async () => {
    setLoading(true);
    try {
      contextAwarenessEngine.resetLearning();
      showSuccess(t("editor.learningReset"));
      loadData();
    } catch (error) {
      console.error('Error resetting learning:', error);
      showError(t("editor.resetError"));
    } finally {
      setLoading(false);
    }
  };

  const getConfidenceColor = (score: number) => {
    if (score >= 70) return "text-green-400";
    if (score >= 50) return "text-yellow-400";
    return "text-red-400";
  };

  const getConfidenceIcon = (score: number) => {
    if (score >= 70) return <CheckCircle className="w-3 h-3 text-green-400" />;
    if (score >= 50) return <AlertCircle className="w-3 h-3 text-yellow-400" />;
    return <AlertCircle className="w-3 h-3 text-red-400" />;
  };

  const updateTempSetting = (path: string, value: any) => {
    const keys = path.split('.');
    const newSettings = { ...tempSettings };
    let current = newSettings;
    
    for (let i = 0; i < keys.length - 1; i++) {
      if (!current[keys[i]]) current[keys[i]] = {};
      current = current[keys[i]];
    }
    
    current[keys[keys.length - 1]] = value;
    setTempSettings(newSettings);
  };

  if (!enabled) {
    return (
      <Card className="border-white/10 bg-gray-900/30 opacity-50">
        <CardHeader className="cursor-pointer flex items-center justify-between p-3" onClick={onToggle}>
          <div className="flex items-center gap-2">
            <Brain className="w-4 h-4 text-gray-500" />
            <span className="font-medium text-sm text-gray-500">
              {t("editor.patternInsights")}
            </span>
          </div>
          <ChevronDown className={cn("w-4 h-4 text-gray-400 transition-transform", isExpanded && "rotate-180")} />
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card
      className={cn(
        "border-white/10 transition-all duration-300",
        isExpanded ? "bg-gray-900/50" : "bg-gray-900/30"
      )}
    >
      <CardHeader
        className="cursor-pointer flex items-center justify-between p-3"
        onClick={onToggle}
      >
        <div className="flex items-center gap-2">
          <Brain className="w-4 h-4 text-blue-400" />
          <span className="font-medium text-sm text-white">
            {t("editor.patternInsights")}
          </span>
          {insights?.confidence?.score && (
            <div className="flex items-center gap-1">
              {getConfidenceIcon(insights.confidence.score)}
              <span className={cn("text-xs", getConfidenceColor(insights.confidence.score))}>
                {insights.confidence.score}%
              </span>
            </div>
          )}
        </div>
        <ChevronDown
          className={cn(
            "w-4 h-4 text-gray-400 transition-transform",
            isExpanded && "rotate-180"
          )}
        />
      </CardHeader>
      
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <CardContent className="p-3 pt-0 space-y-3">
              {!insights ? (
                <div className="text-center py-4 text-gray-400 text-sm">
                  {t("editor.learningInProgress")}
                </div>
              ) : (
                <Tabs defaultValue="insights" className="w-full">
                  <TabsList className="grid w-full grid-cols-2 bg-gray-800/50">
                    <TabsTrigger value="insights" className="text-xs">
                      {t("editor.insights")}
                    </TabsTrigger>
                    <TabsTrigger value="settings" className="text-xs">
                      {t("editor.settings")}
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="insights" className="space-y-3 mt-3">
                    {/* Confidence Score */}
                    <div className="bg-gray-800/30 rounded p-2">
                      <div className="flex items-center justify-between mb-2">
                        <div className="text-xs text-gray-400 flex items-center gap-1">
                          <Brain className="w-3 h-3" />
                          {t("editor.learningConfidence")}
                        </div>
                        <div className="flex items-center gap-1">
                          {getConfidenceIcon(insights.confidence.score)}
                          <span className={cn("text-xs font-medium", getConfidenceColor(insights.confidence.score))}>
                            {insights.confidence.score}%
                          </span>
                        </div>
                      </div>
                      <div className="text-xs text-gray-400">
                        {insights.confidence.sessionsTracked} {t("editor.sessionsTracked")}
                      </div>
                    </div>

                    {/* Typing Profile */}
                    <div className="bg-blue-500/10 border border-blue-500/20 rounded p-2">
                      <div className="text-xs text-blue-300 mb-2 flex items-center gap-1">
                        <Zap className="w-3 h-3" />
                        {t("editor.typingProfile")}
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div>
                          <div className="text-gray-400">{t("editor.averageWPM")}</div>
                          <div className="text-white font-medium">{insights.typingProfile.averageWPM}</div>
                        </div>
                        <div>
                          <div className="text-gray-400">{t("editor.typingStyle")}</div>
                          <div className="text-white font-medium capitalize">
                            {t(`editor.typingStyle.${insights.typingProfile.typingStyle}`)}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Productivity Insights */}
                    <div className="bg-green-500/10 border border-green-500/20 rounded p-2">
                      <div className="text-xs text-green-300 mb-2 flex items-center gap-1">
                        <TrendingUp className="w-3 h-3" />
                        {t("editor.productivityInsights")}
                      </div>
                      <div className="space-y-1 text-xs">
                        <div className="flex justify-between">
                          <span className="text-gray-400">{t("editor.peakHours")}</span>
                          <span className="text-white">
                            {insights.productivity.peakHours.length > 0 
                              ? insights.productivity.peakHours.map((h: number) => `${h}:00`).join(', ')
                              : t("editor.learningMore")
                            }
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-400">{t("editor.preferredSession")}</span>
                          <span className="text-white">{insights.productivity.preferredSessionLength}</span>
                        </div>
                      </div>
                    </div>

                    {/* Card Preferences */}
                    <div className="bg-purple-500/10 border border-purple-500/20 rounded p-2">
                      <div className="text-xs text-purple-300 mb-2 flex items-center gap-1">
                        <User className="w-3 h-3" />
                        {t("editor.cardPreferences")}
                      </div>
                      <div className="space-y-1 text-xs">
                        <div className="flex justify-between">
                          <span className="text-gray-400">{t("editor.mostUsedCard")}</span>
                          <span className="text-white capitalize">
                            {t(`editor.${insights.preferences.mostUsedCard}`)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-400">{t("editor.overrideFrequency")}</span>
                          <span className="text-white">{insights.preferences.overrideFrequency}%</span>
                        </div>
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="settings" className="space-y-3 mt-3">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-sm text-white font-medium">
                        {t("editor.personalizeSettings")}
                      </span>
                      <div className="flex gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setIsEditing(!isEditing)}
                          className="h-6 px-2 text-xs"
                        >
                          <Settings className="w-3 h-3 mr-1" />
                          {isEditing ? t("common.cancel") : t("common.edit")}
                        </Button>
                      </div>
                    </div>

                    {isEditing && userPattern && (
                      <div className="space-y-3">
                        {/* Context Sensitivity */}
                        <div className="bg-gray-800/30 rounded p-2">
                          <div className="text-xs text-gray-400 mb-2">{t("editor.contextSensitivity")}</div>
                          <div className="space-y-2">
                            <div className="flex justify-between items-center">
                              <span className="text-xs text-white">{t("editor.characterMentions")}</span>
                              <Slider
                                value={[tempSettings?.contextPreferences?.characterMentionSensitivity * 100 || 80]}
                                onValueChange={(value) => updateTempSetting('contextPreferences.characterMentionSensitivity', value[0] / 100)}
                                max={100}
                                step={5}
                                className="w-20"
                              />
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-xs text-white">{t("editor.typingSpeedAdaptation")}</span>
                              <Slider
                                value={[tempSettings?.contextPreferences?.typingSpeedAdaptation * 100 || 70]}
                                onValueChange={(value) => updateTempSetting('contextPreferences.typingSpeedAdaptation', value[0] / 100)}
                                max={100}
                                step={5}
                                className="w-20"
                              />
                            </div>
                          </div>
                        </div>

                        {/* Typing Thresholds */}
                        <div className="bg-gray-800/30 rounded p-2">
                          <div className="text-xs text-gray-400 mb-2">{t("editor.typingThresholds")}</div>
                          <div className="space-y-2">
                            <div className="flex justify-between items-center">
                              <span className="text-xs text-white">{t("editor.fastTypingWPM")}</span>
                              <Input
                                type="number"
                                value={tempSettings?.typingProfile?.fastTypingThreshold || 60}
                                onChange={(e) => updateTempSetting('typingProfile.fastTypingThreshold', parseInt(e.target.value))}
                                className="w-16 h-6 text-xs bg-gray-700 border-gray-600"
                                min={20}
                                max={200}
                              />
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-xs text-white">{t("editor.pauseThreshold")}</span>
                              <Input
                                type="number"
                                value={Math.round((tempSettings?.typingProfile?.commonPauseDuration || 5000) / 1000)}
                                onChange={(e) => updateTempSetting('typingProfile.commonPauseDuration', parseInt(e.target.value) * 1000)}
                                className="w-16 h-6 text-xs bg-gray-700 border-gray-600"
                                min={1}
                                max={60}
                              />
                            </div>
                          </div>
                        </div>

                        {/* Environmental Factors */}
                        <div className="bg-gray-800/30 rounded p-2">
                          <div className="text-xs text-gray-400 mb-2">{t("editor.environmentalFactors")}</div>
                          <div className="space-y-2">
                            <div className="flex justify-between items-center">
                              <span className="text-xs text-white">{t("editor.considerTimeOfDay")}</span>
                              <Switch
                                checked={tempSettings?.contextPreferences?.environmentalFactors?.timeOfDay || false}
                                onCheckedChange={(checked) => updateTempSetting('contextPreferences.environmentalFactors.timeOfDay', checked)}
                              />
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-xs text-white">{t("editor.considerSessionLength")}</span>
                              <Switch
                                checked={tempSettings?.contextPreferences?.environmentalFactors?.sessionLength || false}
                                onCheckedChange={(checked) => updateTempSetting('contextPreferences.environmentalFactors.sessionLength', checked)}
                              />
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-xs text-white">{t("editor.considerTextLength")}</span>
                              <Switch
                                checked={tempSettings?.contextPreferences?.environmentalFactors?.textLength || false}
                                onCheckedChange={(checked) => updateTempSetting('contextPreferences.environmentalFactors.textLength', checked)}
                              />
                            </div>
                          </div>
                        </div>

                        {/* Save/Reset Actions */}
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={handleSaveSettings}
                            disabled={loading}
                            className="flex-1 h-7 text-xs bg-blue-600 hover:bg-blue-700"
                          >
                            <CheckCircle className="w-3 h-3 mr-1" />
                            {loading ? t("common.saving") : t("common.save")}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={handleResetLearning}
                            disabled={loading}
                            className="flex-1 h-7 text-xs border-red-500/50 text-red-300 hover:bg-red-500/10"
                          >
                            <RotateCcw className="w-3 h-3 mr-1" />
                            {t("editor.resetLearning")}
                          </Button>
                        </div>
                      </div>
                    )}

                    {!isEditing && userPattern && (
                      <div className="text-center py-4 text-gray-400 text-xs">
                        {t("editor.clickEditToCustomize")}
                      </div>
                    )}
                  </TabsContent>
                </Tabs>
              )}
            </CardContent>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}
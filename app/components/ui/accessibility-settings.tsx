import React from 'react';
import { useTranslation } from 'react-i18next';
import { useAccessibility } from '~/hooks/useAccessibility';
import { Button } from './button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './card';
import { Label } from './label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './select';
import { Switch } from './switch';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './dialog';

interface AccessibilitySettingsProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AccessibilitySettings({ open, onOpenChange }: AccessibilitySettingsProps) {
  const { t } = useTranslation();
  const { settings, updateSetting } = useAccessibility();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent 
        className="max-w-2xl max-h-[80vh] overflow-y-auto"
        aria-labelledby="accessibility-settings-title"
        aria-describedby="accessibility-settings-description"
      >
        <DialogHeader>
          <DialogTitle id="accessibility-settings-title">
            {t('accessibility.settings.title', '접근성 설정')}
          </DialogTitle>
          <DialogDescription id="accessibility-settings-description">
            {t('accessibility.settings.description', '화면 표시 및 키보드 탐색 옵션을 조정하세요.')}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Visual Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">
                {t('accessibility.visual.title', '시각적 설정')}
              </CardTitle>
              <CardDescription>
                {t('accessibility.visual.description', '화면 표시 및 대비 설정을 조정합니다.')}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* High Contrast */}
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label 
                    htmlFor="high-contrast"
                    className="text-base font-medium"
                  >
                    {t('accessibility.highContrast.label', '고대비 모드')}
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    {t('accessibility.highContrast.description', '텍스트와 배경의 대비를 높여 가독성을 향상시킵니다.')}
                  </p>
                </div>
                <Switch
                  id="high-contrast"
                  checked={settings.highContrast}
                  onCheckedChange={(checked) => updateSetting('highContrast', checked)}
                  aria-describedby="high-contrast-description"
                />
              </div>

              {/* Font Size */}
              <div className="space-y-2">
                <Label 
                  htmlFor="font-size"
                  className="text-base font-medium"
                >
                  {t('accessibility.fontSize.label', '글꼴 크기')}
                </Label>
                <Select
                  value={settings.fontSize}
                  onValueChange={(value: any) => updateSetting('fontSize', value)}
                >
                  <SelectTrigger 
                    id="font-size"
                    aria-describedby="font-size-description"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="small">
                      {t('accessibility.fontSize.small', '작게 (14px)')}
                    </SelectItem>
                    <SelectItem value="medium">
                      {t('accessibility.fontSize.medium', '보통 (16px)')}
                    </SelectItem>
                    <SelectItem value="large">
                      {t('accessibility.fontSize.large', '크게 (18px)')}
                    </SelectItem>
                    <SelectItem value="extra-large">
                      {t('accessibility.fontSize.extraLarge', '매우 크게 (20px)')}
                    </SelectItem>
                  </SelectContent>
                </Select>
                <p id="font-size-description" className="text-sm text-muted-foreground">
                  {t('accessibility.fontSize.description', '인터페이스 전체의 글꼴 크기를 조정합니다.')}
                </p>
              </div>

              {/* Reduced Motion */}
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label 
                    htmlFor="reduced-motion"
                    className="text-base font-medium"
                  >
                    {t('accessibility.reducedMotion.label', '애니메이션 줄이기')}
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    {t('accessibility.reducedMotion.description', '화면 전환 및 애니메이션 효과를 최소화합니다.')}
                  </p>
                </div>
                <Switch
                  id="reduced-motion"
                  checked={settings.reducedMotion}
                  onCheckedChange={(checked) => updateSetting('reducedMotion', checked)}
                  aria-describedby="reduced-motion-description"
                />
              </div>
            </CardContent>
          </Card>

          {/* Screen Reader Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">
                {t('accessibility.screenReader.title', '스크린 리더 설정')}
              </CardTitle>
              <CardDescription>
                {t('accessibility.screenReader.description', '스크린 리더 사용자를 위한 추가 기능을 활성화합니다.')}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Screen Reader Mode */}
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label 
                    htmlFor="screen-reader-mode"
                    className="text-base font-medium"
                  >
                    {t('accessibility.screenReaderMode.label', '스크린 리더 모드')}
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    {t('accessibility.screenReaderMode.description', '스크린 리더 사용에 최적화된 인터페이스를 제공합니다.')}
                  </p>
                </div>
                <Switch
                  id="screen-reader-mode"
                  checked={settings.screenReaderMode}
                  onCheckedChange={(checked) => updateSetting('screenReaderMode', checked)}
                  aria-describedby="screen-reader-mode-description"
                />
              </div>
            </CardContent>
          </Card>

          {/* Keyboard Shortcuts Info */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">
                {t('accessibility.shortcuts.title', '키보드 단축키')}
              </CardTitle>
              <CardDescription>
                {t('accessibility.shortcuts.description', '주요 기능에 대한 키보드 단축키입니다.')}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>{t('accessibility.shortcuts.help', '도움말 표시/숨기기')}</span>
                  <kbd className="px-2 py-1 bg-muted rounded text-xs">Ctrl + /</kbd>
                </div>
                <div className="flex justify-between">
                  <span>{t('accessibility.shortcuts.sendMessage', '메시지 전송')}</span>
                  <kbd className="px-2 py-1 bg-muted rounded text-xs">Ctrl + Enter</kbd>
                </div>
                <div className="flex justify-between">
                  <span>{t('accessibility.shortcuts.focusInput', '입력창 포커스')}</span>
                  <kbd className="px-2 py-1 bg-muted rounded text-xs">Ctrl + I</kbd>
                </div>
                <div className="flex justify-between">
                  <span>{t('accessibility.shortcuts.clearChat', '채팅 지우기')}</span>
                  <kbd className="px-2 py-1 bg-muted rounded text-xs">Ctrl + Shift + C</kbd>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="flex justify-end space-x-2">
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {t('common.close', '닫기')}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default AccessibilitySettings;
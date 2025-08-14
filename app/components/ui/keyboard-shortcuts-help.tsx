import React from 'react';
import { useTranslation } from 'react-i18next';
import { useAccessibility } from '~/hooks/useAccessibility';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './dialog';
import { Button } from './button';
import { Badge } from './badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './card';

interface KeyboardShortcutsHelpProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function KeyboardShortcutsHelp({ open, onOpenChange }: KeyboardShortcutsHelpProps) {
  const { t } = useTranslation();
  const { shortcuts } = useAccessibility();

  // Group shortcuts by category
  const groupedShortcuts = shortcuts.reduce((acc, shortcut) => {
    if (!acc[shortcut.category]) {
      acc[shortcut.category] = [];
    }
    acc[shortcut.category].push(shortcut);
    return acc;
  }, {} as Record<string, typeof shortcuts>);

  const formatShortcut = (shortcut: typeof shortcuts[0]) => {
    const keys = [];
    if (shortcut.ctrlKey) keys.push('Ctrl');
    if (shortcut.shiftKey) keys.push('Shift');
    if (shortcut.altKey) keys.push('Alt');
    keys.push(shortcut.key);
    return keys.join(' + ');
  };

  const getCategoryTitle = (category: string) => {
    const titles = {
      chat: t('shortcuts.category.chat', 'AI 채팅'),
      editor: t('shortcuts.category.editor', '에디터'),
      navigation: t('shortcuts.category.navigation', '탐색'),
      general: t('shortcuts.category.general', '일반'),
    };
    return titles[category as keyof typeof titles] || category;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent 
        className="max-w-4xl max-h-[80vh] overflow-y-auto"
        aria-labelledby="shortcuts-help-title"
        aria-describedby="shortcuts-help-description"
      >
        <DialogHeader>
          <DialogTitle id="shortcuts-help-title">
            {t('shortcuts.title', '키보드 단축키')}
          </DialogTitle>
          <DialogDescription id="shortcuts-help-description">
            {t('shortcuts.description', '키보드만으로 모든 기능을 사용할 수 있습니다.')}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Default shortcuts that are always available */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                {getCategoryTitle('general')}
                <Badge variant="secondary" className="text-xs">
                  {t('shortcuts.alwaysAvailable', '항상 사용 가능')}
                </Badge>
              </CardTitle>
              <CardDescription>
                {t('shortcuts.general.description', '어디서나 사용할 수 있는 기본 단축키입니다.')}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3">
                <div className="flex items-center justify-between py-2 border-b">
                  <span className="font-medium">
                    {t('shortcuts.help.toggle', '도움말 표시/숨기기')}
                  </span>
                  <kbd className="px-3 py-1 bg-muted rounded-md text-sm font-mono">
                    Ctrl + /
                  </kbd>
                </div>
                <div className="flex items-center justify-between py-2 border-b">
                  <span className="font-medium">
                    {t('shortcuts.accessibility.settings', '접근성 설정')}
                  </span>
                  <kbd className="px-3 py-1 bg-muted rounded-md text-sm font-mono">
                    Ctrl + Alt + A
                  </kbd>
                </div>
                <div className="flex items-center justify-between py-2 border-b">
                  <span className="font-medium">
                    {t('shortcuts.language.toggle', '언어 전환')}
                  </span>
                  <kbd className="px-3 py-1 bg-muted rounded-md text-sm font-mono">
                    Ctrl + Shift + L
                  </kbd>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Dynamic shortcuts from registered components */}
          {Object.entries(groupedShortcuts).map(([category, categoryShortcuts]) => (
            <Card key={category}>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  {getCategoryTitle(category)}
                  <Badge variant="outline" className="text-xs">
                    {categoryShortcuts.length}개
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-3">
                  {categoryShortcuts.map((shortcut, index) => (
                    <div 
                      key={index}
                      className="flex items-center justify-between py-2 border-b last:border-b-0"
                    >
                      <span className="font-medium">
                        {shortcut.description}
                      </span>
                      <kbd className="px-3 py-1 bg-muted rounded-md text-sm font-mono">
                        {formatShortcut(shortcut)}
                      </kbd>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}

          {/* Navigation tips */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">
                {t('shortcuts.navigation.title', '키보드 탐색 팁')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 text-sm">
                <div className="flex items-start gap-3">
                  <Badge variant="outline" className="mt-0.5">Tab</Badge>
                  <span>{t('shortcuts.navigation.tab', '다음 요소로 이동')}</span>
                </div>
                <div className="flex items-start gap-3">
                  <Badge variant="outline" className="mt-0.5">Shift + Tab</Badge>
                  <span>{t('shortcuts.navigation.shiftTab', '이전 요소로 이동')}</span>
                </div>
                <div className="flex items-start gap-3">
                  <Badge variant="outline" className="mt-0.5">Enter</Badge>
                  <span>{t('shortcuts.navigation.enter', '버튼 클릭 또는 링크 활성화')}</span>
                </div>
                <div className="flex items-start gap-3">
                  <Badge variant="outline" className="mt-0.5">Space</Badge>
                  <span>{t('shortcuts.navigation.space', '체크박스 토글 또는 버튼 클릭')}</span>
                </div>
                <div className="flex items-start gap-3">
                  <Badge variant="outline" className="mt-0.5">Escape</Badge>
                  <span>{t('shortcuts.navigation.escape', '대화상자 닫기 또는 취소')}</span>
                </div>
                <div className="flex items-start gap-3">
                  <Badge variant="outline" className="mt-0.5">Arrow Keys</Badge>
                  <span>{t('shortcuts.navigation.arrows', '메뉴 또는 목록에서 항목 선택')}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Screen reader specific tips */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">
                {t('shortcuts.screenReader.title', '스크린 리더 사용자를 위한 팁')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm">
                <p>
                  {t('shortcuts.screenReader.tip1', '• 새로운 AI 응답이 도착하면 자동으로 알림이 제공됩니다.')}
                </p>
                <p>
                  {t('shortcuts.screenReader.tip2', '• 채팅 메시지는 시간순으로 탐색할 수 있습니다.')}
                </p>
                <p>
                  {t('shortcuts.screenReader.tip3', '• 모든 버튼과 입력 필드에는 적절한 라벨이 제공됩니다.')}
                </p>
                <p>
                  {t('shortcuts.screenReader.tip4', '• 로딩 상태와 오류 메시지가 음성으로 안내됩니다.')}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Close button */}
          <div className="flex justify-end">
            <Button
              onClick={() => onOpenChange(false)}
              className="min-w-[100px]"
            >
              {t('common.close', '닫기')}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default KeyboardShortcutsHelp;
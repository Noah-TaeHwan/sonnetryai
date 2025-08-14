import { useTranslation } from "react-i18next";

interface StatusBarProps {
  documentTitle: string;
  wordCount?: number;
  cursorPosition?: { line: number; column: number };
  mode?: 'normal' | 'aiAssisted' | 'focus';
  saveStatus?: 'saved' | 'saving' | 'error' | 'offline';
  lastSaved?: Date;
  hasUnsavedChanges?: boolean;
}

export function StatusBar({ 
  documentTitle, 
  wordCount, 
  cursorPosition = { line: 1, column: 1 },
  mode = "normal",
  saveStatus,
  lastSaved,
  hasUnsavedChanges = false
}: StatusBarProps) {
  const { t } = useTranslation();

  const getSaveStatusText = () => {
    if (!saveStatus) return '';
    
    switch (saveStatus) {
      case 'saved':
        if (lastSaved) {
          const now = new Date();
          const diffMs = now.getTime() - lastSaved.getTime();
          const diffSeconds = Math.floor(diffMs / 1000);
          const diffMinutes = Math.floor(diffSeconds / 60);
          
          if (diffSeconds < 60) {
            return t('common.savedJustNow');
          } else if (diffMinutes < 60) {
            return t('common.savedMinutesAgo', { minutes: diffMinutes });
          } else {
            return t('common.saved');
          }
        }
        return t('common.saved');
      case 'saving':
        return t('common.saving');
      case 'offline':
        return t('common.savedOffline');
      case 'error':
        return t('common.saveError');
      default:
        return '';
    }
  };

  const getSaveStatusColor = () => {
    switch (saveStatus) {
      case 'saved':
        return hasUnsavedChanges ? 'text-yellow-400' : 'text-green-400';
      case 'saving':
        return 'text-blue-400';
      case 'offline':
        return 'text-orange-400';
      case 'error':
        return 'text-red-400';
      default:
        return 'text-gray-400';
    }
  };

  return (
    <div className="border-t border-white/[0.08] bg-gray-900 px-4 py-1">
      <div className="flex items-center justify-between text-xs text-gray-400">
        <div className="flex items-center gap-4">
          <span>{documentTitle}</span>
          {wordCount !== undefined && (
            <>
              <span>•</span>
              <span>{wordCount.toLocaleString()} {t('common.words')}</span>
            </>
          )}
          {saveStatus && (
            <>
              <span>•</span>
              <span className={getSaveStatusColor()}>
                {getSaveStatusText()}
                {hasUnsavedChanges && saveStatus === 'saved' && ' *'}
              </span>
            </>
          )}
        </div>
        <div className="flex items-center gap-4">
          <span>{t('editor.line')} {cursorPosition.line}:{cursorPosition.column}</span>
          <span>•</span>
          <span>{t(`editor.modes.${mode}`)}</span>
        </div>
      </div>
    </div>
  );
}
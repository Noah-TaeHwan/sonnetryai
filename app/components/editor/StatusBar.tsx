import { useTranslation } from "react-i18next";

interface StatusBarProps {
  documentTitle: string;
  wordCount: number;
  cursorPosition?: { line: number; column: number };
  mode?: 'normal' | 'aiAssisted' | 'focus';
  saveStatus?: 'saved' | 'saving' | 'error';
}

export function StatusBar({ 
  documentTitle, 
  wordCount, 
  cursorPosition = { line: 1, column: 1 },
  mode = "normal",
  saveStatus
}: StatusBarProps) {
  const { t } = useTranslation();

  return (
    <div className="border-t border-white/[0.08] bg-gray-900 px-4 py-1">
      <div className="flex items-center justify-between text-xs text-gray-400">
        <div className="flex items-center gap-4">
          <span>{documentTitle}</span>
          <span>•</span>
          <span>{wordCount.toLocaleString()} {t('common.words')}</span>
          {saveStatus && (
            <>
              <span>•</span>
              <span className={
                saveStatus === 'saved' ? 'text-green-400' :
                saveStatus === 'saving' ? 'text-yellow-400' :
                'text-red-400'
              }>
                {saveStatus === 'saved' && t('common.saved')}
                {saveStatus === 'saving' && t('common.saving')}
                {saveStatus === 'error' && 'Error'}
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
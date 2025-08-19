import { AIChat } from "../AIChat";
import { useTranslation } from "react-i18next";
import { useUserSettings } from "~/hooks/useUserSettings";

interface RightPanelProps {
  projectId: string;
}

export function RightPanel({ projectId }: RightPanelProps) {
  const { t } = useTranslation();
  const { aiSettings } = useUserSettings();
  
  // AI 기능이 비활성화된 경우 대체 콘텐츠 표시
  const isAIEnabled = import.meta.env.VITE_ENABLE_AI_FEATURES === 'true';
  
  if (!isAIEnabled) {
    return (
      <div className="flex items-center justify-center h-full p-6 text-center">
        <div className="space-y-4">
          <div className="text-gray-400">
            <svg className="h-12 w-12 mx-auto mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-white mb-2">{t('editor.ai.preparing')}</h3>
          <p className="text-gray-400 text-sm">
            {t('editor.ai.inDevelopment')}<br />
            {t('editor.ai.comingSoon')}
          </p>
        </div>
      </div>
    );
  }
  
  return (
    <AIChat 
      projectId={projectId} 
      enabled={aiSettings.aiChatEnabled}
    />
  );
}
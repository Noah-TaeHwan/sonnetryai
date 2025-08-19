import { useTranslation } from "react-i18next";
import { useState } from "react";
import { TabBar } from "../TabBar";
import { ImprovedGhostText } from "../ImprovedGhostText";
import { GhostTextIndicator } from "../GhostText";
import { Settings, Code2 } from "lucide-react";
import { Button } from "~/components/ui/button";
import { ErrorBoundary } from "~/components/ui/error-boundary";
import { useUserSettings } from "~/hooks/useUserSettings";
import "~/styles/scrollbar.css";

interface Tab {
  id: string;
  title: string;
  documentId: string;
  content: string;
  isDirty?: boolean;
}

interface CenterPanelProps {
  tabs: Tab[];
  activeTabId: string;
  projectId: string;
  onTabChange: (tabId: string) => void;
  onTabClose: (tabId: string) => void;
  onContentChange: (tabId: string, content: string) => void;
  onSaveStatusChange?: (tabId: string, status: 'saved' | 'saving' | 'error' | 'offline') => void;
}

export function CenterPanel({
  tabs,
  activeTabId,
  projectId,
  onTabChange,
  onTabClose,
  onContentChange,
  onSaveStatusChange
}: CenterPanelProps) {
  const { t } = useTranslation();
  const { settings, updateSettings } = useUserSettings();
  const ghostTextEnabled = settings.ghostTextEnabled;

  // Toggle Ghost Text setting
  const setGhostTextEnabled = (enabled: boolean) => {
    updateSettings({ ghostTextEnabled: enabled });
  };

  const activeTab = tabs.find(tab => tab.id === activeTabId);
  
  // Safety check for missing props
  if (!projectId) {
    console.warn('⚠️ CenterPanel: projectId is missing');
  }

  return (
    <div className="h-full flex flex-col bg-gray-950">
      {/* Tab Bar */}
      {tabs.length > 0 && (
        <TabBar
          tabs={tabs}
          activeTabId={activeTabId}
          onTabChange={onTabChange}
          onTabClose={onTabClose}
        />
      )}
      
      {/* Ghost Text Settings Bar */}
      <div className="border-b border-white/[0.08] px-6 py-2 flex items-center justify-between bg-gray-900/50">
        <div className="flex items-center gap-3">
          <Code2 className="w-4 h-4 text-purple-400" />
          <span className="text-sm text-gray-300">AI Code Completion</span>
          <GhostTextIndicator enabled={ghostTextEnabled} />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-500">Powered by AI</span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setGhostTextEnabled(!ghostTextEnabled)}
            className="text-xs text-gray-400 hover:text-white"
          >
            <Settings className="w-3 h-3 mr-1" />
            {t("editor.ghostTextSettings")}
          </Button>
        </div>
      </div>
      
      {/* Main Editor Area */}
      <div className="flex-1 overflow-y-auto scrollbar-hide relative">
        <ErrorBoundary>
          {activeTab ? (
            <div className="max-w-4xl mx-auto p-8">
              <ImprovedGhostText
                value={activeTab.content}
                onChange={(newContent) => onContentChange(activeTab.id, newContent)}
                documentId={activeTab.documentId}
                projectId={projectId}
                ghostTextEnabled={ghostTextEnabled}
                autoSave={true}
                onSaveStatusChange={(status) => onSaveStatusChange?.(activeTab.id, status)}
              />
            </div>
          ) : (
            <div className="absolute inset-0 flex items-center justify-center text-gray-500">
              <div className="text-center">
                <p>{t("editor.noChapterOpen")}</p>
                <p className="text-sm text-gray-600 mt-2">
                  {t("editor.noChapterOpenDescription")}
                </p>
              </div>
            </div>
          )}
        </ErrorBoundary>
      </div>
    </div>
  );
}
import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "~/lib/auth-context";
import { useUserSettings } from "~/hooks/useUserSettings";
import { ImprovedGhostText } from "./ImprovedGhostText";
import { StatusBar } from "./StatusBar";
import type { SaveStatus } from "~/lib/auto-save";

interface DocumentEditorProps {
  documentId: string;
  projectId: string;
  documentTitle: string;
  initialContent: string;
  onContentChange?: (content: string) => void;
  className?: string;
}

export function DocumentEditor({
  documentId,
  projectId,
  documentTitle,
  initialContent,
  onContentChange,
  className,
}: DocumentEditorProps) {
  const { t } = useTranslation();
  const { getEditorStyles, editorSettings, aiSettings } = useUserSettings();
  const [content, setContent] = useState(initialContent);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const [lastSaved, setLastSaved] = useState<Date | undefined>();
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [cursorPosition, setCursorPosition] = useState({ line: 1, column: 1 });

  // Handle content changes
  const handleContentChange = (newContent: string) => {
    setContent(newContent);
    onContentChange?.(newContent);

    // Mark as having unsaved changes if content actually changed
    if (newContent !== initialContent) {
      setHasUnsavedChanges(true);
    }
  };

  // Handle save status changes from the editor
  const handleSaveStatusChange = (status: SaveStatus) => {
    setSaveStatus(status);

    if (status === "saved" || status === "offline") {
      setHasUnsavedChanges(false);
      setLastSaved(new Date());
    }
  };

  // Calculate word count
  const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0;

  // Handle beforeunload to warn about unsaved changes
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = "";
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasUnsavedChanges]);

  return (
    <div className={`h-full flex flex-col ${className}`}>
      {/* Main Editor Area */}
      <div className="flex-1 overflow-hidden">
        <ImprovedGhostText
          value={content}
          onChange={handleContentChange}
          documentId={documentId}
          projectId={projectId}
          onSaveStatusChange={handleSaveStatusChange}
          placeholder={t("editor.startWriting")}
          className="h-full"
          style={getEditorStyles()}
          autoSave={editorSettings.autoSave}
          showWordCount={editorSettings.showWordCount}
          ghostTextEnabled={aiSettings.ghostTextEnabled}
          ghostTextSensitivity={aiSettings.ghostTextSensitivity}
          ghostTextLength={aiSettings.ghostTextLength}
        />
      </div>

      {/* Status Bar */}
      <StatusBar
        documentTitle={documentTitle}
        {...(editorSettings.showWordCount && { wordCount })}
        cursorPosition={cursorPosition}
        saveStatus={saveStatus}
        lastSaved={lastSaved}
        hasUnsavedChanges={hasUnsavedChanges}
      />
    </div>
  );
}

// Hook for managing document state with auto-save
export function useDocumentEditor(
  documentId: string,
  projectId: string,
  initialContent: string
) {
  const [content, setContent] = useState(initialContent);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const [lastSaved, setLastSaved] = useState<Date | undefined>();
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  const handleContentChange = (newContent: string) => {
    setContent(newContent);
    if (newContent !== initialContent) {
      setHasUnsavedChanges(true);
    }
  };

  const handleSaveStatusChange = (status: SaveStatus) => {
    setSaveStatus(status);
    if (status === "saved" || status === "offline") {
      setHasUnsavedChanges(false);
      setLastSaved(new Date());
    }
  };

  return {
    content,
    saveStatus,
    lastSaved,
    hasUnsavedChanges,
    handleContentChange,
    handleSaveStatusChange,
    wordCount: content.trim() ? content.trim().split(/\s+/).length : 0,
  };
}

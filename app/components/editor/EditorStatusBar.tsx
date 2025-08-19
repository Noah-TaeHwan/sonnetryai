/**
 * Editor Status Bar
 * Shows save status, word count, cursor position, and editor controls
 */

import { 
  Save, 
  RotateCcw, 
  RotateCw, 
  FileText, 
  Clock,
  Wifi,
  WifiOff,
  AlertCircle,
  CheckCircle,
  Zap
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "~/lib/utils";

export interface StatusBarProps {
  // Save status
  saveStatus: 'saved' | 'saving' | 'error' | 'offline' | 'pending';
  saveStatusText: string;
  lastSaved?: Date;
  pendingChanges: boolean;
  
  // Statistics
  wordCount: number;
  characterCount: number;
  cursorPosition: number;
  selectedText?: string;
  
  // Undo/Redo
  canUndo: boolean;
  canRedo: boolean;
  
  // Network status
  isOnline: boolean;
  
  // Actions
  onSave: () => void;
  onUndo: () => void;
  onRedo: () => void;
  
  // Options
  showWordCount?: boolean;
  showCursorPosition?: boolean;
  showNetworkStatus?: boolean;
  className?: string;
}

export function EditorStatusBar({
  saveStatus,
  saveStatusText,
  lastSaved,
  pendingChanges,
  wordCount,
  characterCount,
  cursorPosition,
  selectedText,
  canUndo,
  canRedo,
  isOnline,
  onSave,
  onUndo,
  onRedo,
  showWordCount = true,
  showCursorPosition = true,
  showNetworkStatus = true,
  className
}: StatusBarProps) {
  const { t } = useTranslation();
  
  // Get save status icon and color
  const getSaveStatusIcon = () => {
    switch (saveStatus) {
      case 'saved':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'saving':
        return <Clock className="w-4 h-4 text-blue-500 animate-spin" />;
      case 'pending':
        return <FileText className="w-4 h-4 text-yellow-500" />;
      case 'error':
        return <AlertCircle className="w-4 h-4 text-red-500" />;
      case 'offline':
        return <WifiOff className="w-4 h-4 text-orange-500" />;
      default:
        return <FileText className="w-4 h-4 text-gray-500" />;
    }
  };

  const getSaveStatusColor = () => {
    switch (saveStatus) {
      case 'saved':
        return 'text-green-500';
      case 'saving':
        return 'text-blue-500';
      case 'pending':
        return 'text-yellow-500';
      case 'error':
        return 'text-red-500';
      case 'offline':
        return 'text-orange-500';
      default:
        return 'text-gray-500';
    }
  };

  return (
    <div className={cn(
      "flex items-center justify-between px-4 py-2 bg-gray-800 border-t border-gray-700 text-sm",
      className
    )}>
      {/* Left side - Save status and actions */}
      <div className="flex items-center space-x-4">
        {/* Save status */}
        <div className="flex items-center space-x-2">
          {getSaveStatusIcon()}
          <span className={getSaveStatusColor()}>
            {saveStatusText}
          </span>
          {lastSaved && saveStatus === 'saved' && (
            <span className="text-xs text-gray-400">
              ({lastSaved.toLocaleTimeString()})
            </span>
          )}
        </div>

        {/* Manual save button */}
        <button
          onClick={onSave}
          disabled={saveStatus === 'saving' || !pendingChanges}
          className={cn(
            "flex items-center space-x-1 px-2 py-1 rounded text-xs transition-colors",
            "bg-gray-700 hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed",
            pendingChanges && saveStatus !== 'saving' && "bg-blue-600 hover:bg-blue-500"
          )}
          title={t('editor.status.saveTooltip')}
        >
          <Save className="w-3 h-3" />
          <span>{t('editor.status.save')}</span>
        </button>

        {/* Undo/Redo buttons */}
        <div className="flex items-center space-x-1">
          <button
            onClick={onUndo}
            disabled={!canUndo}
            className="p-1 rounded text-xs bg-gray-700 hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            title={t('editor.status.undoTooltip')}
          >
            <RotateCcw className="w-3 h-3" />
          </button>
          <button
            onClick={onRedo}
            disabled={!canRedo}
            className="p-1 rounded text-xs bg-gray-700 hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            title={t('editor.status.redoTooltip')}
          >
            <RotateCw className="w-3 h-3" />
          </button>
        </div>

        {/* Network status */}
        {showNetworkStatus && (
          <div className="flex items-center space-x-1">
            {isOnline ? (
              <div className="flex items-center space-x-1 text-green-500" title={t('editor.status.online')}>
                <Wifi className="w-4 h-4" />
                <span className="text-xs">{t('editor.status.online')}</span>
              </div>
            ) : (
              <div className="flex items-center space-x-1 text-red-500" title={t('editor.status.offline')}>
                <WifiOff className="w-4 h-4" />
                <span className="text-xs">{t('editor.status.offline')}</span>
              </div>
            )}
          </div>
        )}

        {/* Auto-save indicator */}
        {saveStatus === 'pending' && (
          <div className="flex items-center space-x-1 text-yellow-500" title={t('editor.status.autoSavePending')}>
            <Zap className="w-3 h-3" />
            <span className="text-xs">{t('editor.status.autoSave')}</span>
          </div>
        )}
      </div>

      {/* Right side - Statistics */}
      <div className="flex items-center space-x-4 text-gray-400">
        {/* Selection info */}
        {selectedText && (
          <div className="text-xs">
            <span className="text-blue-400">{t('editor.status.selected')}:</span> {selectedText.length} chars
          </div>
        )}

        {/* Cursor position */}
        {showCursorPosition && (
          <div className="text-xs">
            <span className="text-gray-500">{t('editor.status.position')}:</span> {cursorPosition.toLocaleString()}
          </div>
        )}

        {/* Word and character count */}
        {showWordCount && (
          <div className="flex items-center space-x-3 text-xs">
            <div>
              <span className="text-gray-500">{t('editor.status.words')}:</span>{' '}
              <span className="text-white font-medium">{wordCount.toLocaleString()}</span>
            </div>
            <div>
              <span className="text-gray-500">{t('editor.status.chars')}:</span>{' '}
              <span className="text-white font-medium">{characterCount.toLocaleString()}</span>
            </div>
          </div>
        )}

        {/* Reading time estimate */}
        {showWordCount && wordCount > 0 && (
          <div className="text-xs text-gray-500">
            {t('editor.status.readTime', { minutes: Math.ceil(wordCount / 200) })}
          </div>
        )}
      </div>
    </div>
  );
}
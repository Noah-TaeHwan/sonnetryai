/**
 * Keyboard Shortcuts Help
 * Shows available keyboard shortcuts for the editor
 */

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { 
  Keyboard, 
  Command,
  Save,
  RotateCcw,
  RotateCw,
  Sidebar,
  PanelRight,
  Maximize2,
  Focus,
  Type,
  Zap
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "~/components/ui/dialog";
import { Button } from "~/components/ui/button";
import { Badge } from "~/components/ui/badge";

interface ShortcutGroup {
  title: string;
  icon: React.ReactNode;
  shortcuts: {
    keys: string[];
    description: string;
    icon?: React.ReactNode;
  }[];
}

interface KeyboardShortcutsHelpProps {
  trigger?: React.ReactNode;
  className?: string;
}

export function KeyboardShortcutsHelp({ 
  trigger,
  className 
}: KeyboardShortcutsHelpProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  const shortcutGroups: ShortcutGroup[] = [
    {
      title: t('editor.shortcuts.fileOperations'),
      icon: <Save className="w-4 h-4" />,
      shortcuts: [
        {
          keys: ["Ctrl", "S"],
          description: t('editor.shortcuts.saveDocument'),
          icon: <Save className="w-3 h-3" />
        },
        {
          keys: ["Ctrl", "Shift", "S"],
          description: t('editor.shortcuts.saveAllDocuments')
        }
      ]
    },
    {
      title: t('editor.shortcuts.editing'),
      icon: <Type className="w-4 h-4" />,
      shortcuts: [
        {
          keys: ["Ctrl", "Z"],
          description: t('editor.shortcuts.undo'),
          icon: <RotateCcw className="w-3 h-3" />
        },
        {
          keys: ["Ctrl", "Y"],
          description: t('editor.shortcuts.redo'),
          icon: <RotateCw className="w-3 h-3" />
        },
        {
          keys: ["Ctrl", "Shift", "Z"],
          description: t('editor.shortcuts.redoAlt')
        },
        {
          keys: ["Tab"],
          description: t('editor.shortcuts.acceptGhostText'),
          icon: <Zap className="w-3 h-3" />
        },
        {
          keys: ["Escape"],
          description: t('editor.shortcuts.dismissGhostText')
        }
      ]
    },
    {
      title: t('editor.shortcuts.layoutNavigation'),
      icon: <Sidebar className="w-4 h-4" />,
      shortcuts: [
        {
          keys: ["Ctrl", "B"],
          description: t('editor.shortcuts.toggleLeftSidebar'),
          icon: <Sidebar className="w-3 h-3" />
        },
        {
          keys: ["Ctrl", "J"],
          description: t('editor.shortcuts.toggleRightPanel'),
          icon: <PanelRight className="w-3 h-3" />
        },
        {
          keys: ["Ctrl", "Alt", "K"],
          description: t('editor.shortcuts.toggleFocusMode'),
          icon: <Maximize2 className="w-3 h-3" />
        },
        {
          keys: ["Alt", "1"],
          description: t('editor.shortcuts.focusLeftPanel')
        },
        {
          keys: ["Alt", "2"],
          description: t('editor.shortcuts.focusEditor')
        },
        {
          keys: ["Alt", "3"],
          description: t('editor.shortcuts.focusRightPanel')
        }
      ]
    },
    {
      title: t('editor.shortcuts.aiFeatures'),
      icon: <Zap className="w-4 h-4" />,
      shortcuts: [
        {
          keys: ["Ctrl", "Shift", "A"],
          description: t('editor.shortcuts.openAIChat')
        },
        {
          keys: ["Ctrl", "Shift", "G"],
          description: t('editor.shortcuts.toggleGhostText')
        },
        {
          keys: ["Ctrl", "Shift", "I"],
          description: t('editor.shortcuts.aiWritingSuggestions')
        }
      ]
    },
    {
      title: t('editor.shortcuts.searchReplace'),
      icon: <Focus className="w-4 h-4" />,
      shortcuts: [
        {
          keys: ["Ctrl", "F"],
          description: t('editor.shortcuts.findInDocument')
        },
        {
          keys: ["Ctrl", "H"],
          description: t('editor.shortcuts.findAndReplace')
        },
        {
          keys: ["Ctrl", "Shift", "F"],
          description: t('editor.shortcuts.findInAllDocuments')
        },
        {
          keys: ["F3"],
          description: t('editor.shortcuts.findNext')
        },
        {
          keys: ["Shift", "F3"],
          description: t('editor.shortcuts.findPrevious')
        }
      ]
    }
  ];

  const defaultTrigger = (
    <Button
      variant="ghost"
      size="sm"
      className={className}
      title={t('editor.shortcuts.title')}
    >
      <Keyboard className="w-4 h-4" />
    </Button>
  );

  const getKeyDisplay = (key: string) => {
    const keyMap: Record<string, string> = {
      'Ctrl': '⌃',
      'Alt': '⌥',
      'Shift': '⇧',
      'Cmd': '⌘',
      'Command': '⌘',
      'Tab': '⇥',
      'Escape': '⎋',
      'Enter': '↵',
      'Space': '␣'
    };

    return keyMap[key] || key;
  };

  const isMac = typeof window !== 'undefined' && typeof navigator !== 'undefined' && navigator.platform.toUpperCase().indexOf('MAC') >= 0;

  const formatShortcut = (keys: string[]) => {
    return keys.map(key => {
      // Replace Ctrl with Cmd on Mac
      if (key === 'Ctrl' && isMac) {
        return 'Cmd';
      }
      return key;
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || defaultTrigger}
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Keyboard className="w-5 h-5" />
            <span>{t('editor.shortcuts.title')}</span>
          </DialogTitle>
          <DialogDescription>
            {t('editor.shortcuts.description')}
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
          {shortcutGroups.map((group, groupIndex) => (
            <div key={groupIndex} className="space-y-3">
              <div className="flex items-center space-x-2 text-sm font-semibold text-gray-300 border-b border-gray-700 pb-2">
                {group.icon}
                <span>{group.title}</span>
              </div>
              
              <div className="space-y-2">
                {group.shortcuts.map((shortcut, shortcutIndex) => (
                  <div 
                    key={shortcutIndex}
                    className="flex items-center justify-between py-2 px-3 rounded-lg bg-gray-800/50 hover:bg-gray-800 transition-colors"
                  >
                    <div className="flex items-center space-x-2">
                      {shortcut.icon && (
                        <div className="text-gray-400">
                          {shortcut.icon}
                        </div>
                      )}
                      <span className="text-sm text-gray-300">
                        {shortcut.description}
                      </span>
                    </div>
                    
                    <div className="flex items-center space-x-1">
                      {formatShortcut(shortcut.keys).map((key, keyIndex) => (
                        <div key={keyIndex} className="flex items-center space-x-1">
                          <Badge 
                            variant="secondary" 
                            className="px-2 py-1 text-xs font-mono bg-gray-700 text-gray-200 border border-gray-600"
                          >
                            {getKeyDisplay(key)}
                          </Badge>
                          {keyIndex < shortcut.keys.length - 1 && (
                            <span className="text-gray-500 text-xs">+</span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Platform-specific note */}
        <div className="mt-6 p-4 bg-blue-900/20 border border-blue-700/30 rounded-lg">
          <div className="flex items-start space-x-2">
            <Command className="w-4 h-4 text-blue-400 mt-0.5" />
            <div className="text-sm">
              <p className="text-blue-300 font-medium">{t('editor.shortcuts.platformNote')}</p>
              <p className="text-blue-200 mt-1">
                {isMac 
                  ? t('editor.shortcuts.platformNoteMac')
                  : t('editor.shortcuts.platformNoteWindows')
                }
              </p>
            </div>
          </div>
        </div>

        {/* Tips */}
        <div className="mt-4 p-4 bg-purple-900/20 border border-purple-700/30 rounded-lg">
          <div className="flex items-start space-x-2">
            <Zap className="w-4 h-4 text-purple-400 mt-0.5" />
            <div className="text-sm">
              <p className="text-purple-300 font-medium">{t('editor.shortcuts.proTips')}</p>
              <ul className="text-purple-200 mt-1 space-y-1 list-disc list-inside">
                <li>{t('editor.shortcuts.tip1')}</li>
                <li>{t('editor.shortcuts.tip2')}</li>
                <li>{t('editor.shortcuts.tip3')}</li>
                <li>{t('editor.shortcuts.tip4')}</li>
              </ul>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// Standalone keyboard shortcuts display (for status bar or help sections)
export function KeyboardShortcutsBadge({ 
  shortcut, 
  className 
}: { 
  shortcut: string[]; 
  className?: string; 
}) {
  const isMac = typeof window !== 'undefined' && typeof navigator !== 'undefined' && navigator.platform.toUpperCase().indexOf('MAC') >= 0;
  
  const getKeyDisplay = (key: string) => {
    const keyMap: Record<string, string> = {
      'Ctrl': isMac ? '⌘' : '⌃',
      'Alt': '⌥',
      'Shift': '⇧',
      'Cmd': '⌘',
      'Command': '⌘',
      'Tab': '⇥',
      'Escape': '⎋',
      'Enter': '↵',
      'Space': '␣'
    };

    return keyMap[key] || key;
  };

  return (
    <div className={`flex items-center space-x-1 ${className}`}>
      {shortcut.map((key, index) => (
        <div key={index} className="flex items-center space-x-1">
          <Badge 
            variant="secondary" 
            className="px-1.5 py-0.5 text-xs font-mono bg-gray-700 text-gray-300 border border-gray-600"
          >
            {getKeyDisplay(key)}
          </Badge>
          {index < shortcut.length - 1 && (
            <span className="text-gray-500 text-xs">+</span>
          )}
        </div>
      ))}
    </div>
  );
}
/**
 * Keyboard Shortcuts Help
 * Shows available keyboard shortcuts for the editor
 */

import { useState } from "react";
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

const shortcutGroups: ShortcutGroup[] = [
  {
    title: "File Operations",
    icon: <Save className="w-4 h-4" />,
    shortcuts: [
      {
        keys: ["Ctrl", "S"],
        description: "Save document",
        icon: <Save className="w-3 h-3" />
      },
      {
        keys: ["Ctrl", "Shift", "S"],
        description: "Save all documents"
      }
    ]
  },
  {
    title: "Editing",
    icon: <Type className="w-4 h-4" />,
    shortcuts: [
      {
        keys: ["Ctrl", "Z"],
        description: "Undo",
        icon: <RotateCcw className="w-3 h-3" />
      },
      {
        keys: ["Ctrl", "Y"],
        description: "Redo",
        icon: <RotateCw className="w-3 h-3" />
      },
      {
        keys: ["Ctrl", "Shift", "Z"],
        description: "Redo (alternative)"
      },
      {
        keys: ["Tab"],
        description: "Accept Ghost Text suggestion",
        icon: <Zap className="w-3 h-3" />
      },
      {
        keys: ["Escape"],
        description: "Dismiss Ghost Text suggestion"
      }
    ]
  },
  {
    title: "Layout & Navigation",
    icon: <Sidebar className="w-4 h-4" />,
    shortcuts: [
      {
        keys: ["Ctrl", "B"],
        description: "Toggle left sidebar",
        icon: <Sidebar className="w-3 h-3" />
      },
      {
        keys: ["Ctrl", "J"],
        description: "Toggle right panel",
        icon: <PanelRight className="w-3 h-3" />
      },
      {
        keys: ["Ctrl", "Alt", "K"],
        description: "Toggle focus mode",
        icon: <Maximize2 className="w-3 h-3" />
      },
      {
        keys: ["Alt", "1"],
        description: "Focus left panel"
      },
      {
        keys: ["Alt", "2"],
        description: "Focus editor"
      },
      {
        keys: ["Alt", "3"],
        description: "Focus right panel"
      }
    ]
  },
  {
    title: "AI Features",
    icon: <Zap className="w-4 h-4" />,
    shortcuts: [
      {
        keys: ["Ctrl", "Shift", "A"],
        description: "Open AI chat"
      },
      {
        keys: ["Ctrl", "Shift", "G"],
        description: "Toggle Ghost Text"
      },
      {
        keys: ["Ctrl", "Shift", "I"],
        description: "AI writing suggestions"
      }
    ]
  },
  {
    title: "Search & Replace",
    icon: <Focus className="w-4 h-4" />,
    shortcuts: [
      {
        keys: ["Ctrl", "F"],
        description: "Find in document"
      },
      {
        keys: ["Ctrl", "H"],
        description: "Find and replace"
      },
      {
        keys: ["Ctrl", "Shift", "F"],
        description: "Find in all documents"
      },
      {
        keys: ["F3"],
        description: "Find next"
      },
      {
        keys: ["Shift", "F3"],
        description: "Find previous"
      }
    ]
  }
];

interface KeyboardShortcutsHelpProps {
  trigger?: React.ReactNode;
  className?: string;
}

export function KeyboardShortcutsHelp({ 
  trigger,
  className 
}: KeyboardShortcutsHelpProps) {
  const [open, setOpen] = useState(false);

  const defaultTrigger = (
    <Button
      variant="ghost"
      size="sm"
      className={className}
      title="Keyboard Shortcuts"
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
            <span>Keyboard Shortcuts</span>
          </DialogTitle>
          <DialogDescription>
            Master these shortcuts to boost your writing productivity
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
              <p className="text-blue-300 font-medium">Platform Note</p>
              <p className="text-blue-200 mt-1">
                {isMac 
                  ? "On Mac, Ctrl is replaced with Cmd (⌘) for most shortcuts."
                  : "On Windows/Linux, use Ctrl for most shortcuts."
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
              <p className="text-purple-300 font-medium">Pro Tips</p>
              <ul className="text-purple-200 mt-1 space-y-1 list-disc list-inside">
                <li>Use Tab to quickly accept Ghost Text suggestions</li>
                <li>Focus mode (Ctrl+Alt+K) hides all panels for distraction-free writing</li>
                <li>Panel toggles remember their state between sessions</li>
                <li>Auto-save works every 2 seconds, but Ctrl+S forces immediate save</li>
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
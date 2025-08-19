/**
 * Enhanced Editor Layout
 * VSCode-style layout with keyboard shortcuts, persistence, and responsive design
 */

import type { ReactNode } from "react";
import { useState, useEffect, useCallback } from "react";
import { Panel, PanelGroup, PanelResizeHandle } from "react-resizable-panels";
import { useTranslation } from "react-i18next";
import { cn } from "~/lib/utils";
import { 
  Sidebar, 
  PanelRight, 
  Maximize2, 
  Minimize2,
  Monitor,
  Tablet,
  Smartphone
} from "lucide-react";

interface LayoutState {
  leftPanelSize: number;
  rightPanelSize: number;
  leftCollapsed: boolean;
  rightCollapsed: boolean;
  focusMode: boolean;
}

interface EnhancedEditorLayoutProps {
  leftPanel: ReactNode;
  centerPanel: ReactNode;
  rightPanel: ReactNode;
  statusBar?: ReactNode;
  
  // Layout options
  defaultLayout?: [number, number, number]; // [left%, center%, right%]
  focusMode?: boolean;
  enableKeyboardShortcuts?: boolean;
  persistLayout?: boolean;
  persistKey?: string;
  
  // Responsive options
  enableResponsive?: boolean;
  mobileBreakpoint?: number;
  tabletBreakpoint?: number;
  
  // Callbacks
  onLayoutChange?: (sizes: number[]) => void;
  onFocusModeChange?: (focusMode: boolean) => void;
  onPanelToggle?: (panel: 'left' | 'right', collapsed: boolean) => void;
  
  // Styling
  className?: string;
  leftPanelClassName?: string;
  centerPanelClassName?: string;
  rightPanelClassName?: string;
}

export function EnhancedEditorLayout({
  leftPanel,
  centerPanel,
  rightPanel,
  statusBar,
  defaultLayout = [25, 50, 25],
  focusMode = false,
  enableKeyboardShortcuts = true,
  persistLayout = true,
  persistKey = 'editor-layout',
  enableResponsive = true,
  mobileBreakpoint = 768,
  tabletBreakpoint = 1024,
  onLayoutChange,
  onFocusModeChange,
  onPanelToggle,
  className,
  leftPanelClassName,
  centerPanelClassName,
  rightPanelClassName
}: EnhancedEditorLayoutProps) {
  const { t } = useTranslation();
  
  // Load persisted layout state
  const loadLayoutState = useCallback((): LayoutState => {
    if (!persistLayout) {
      return {
        leftPanelSize: defaultLayout[0],
        rightPanelSize: defaultLayout[2],
        leftCollapsed: false,
        rightCollapsed: false,
        focusMode
      };
    }

    try {
      const saved = localStorage.getItem(`sonnetryai_${persistKey}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          leftPanelSize: parsed.leftPanelSize || defaultLayout[0],
          rightPanelSize: parsed.rightPanelSize || defaultLayout[2],
          leftCollapsed: parsed.leftCollapsed || false,
          rightCollapsed: parsed.rightCollapsed || false,
          focusMode: parsed.focusMode || focusMode
        };
      }
    } catch (error) {
      console.warn('Failed to load layout state:', error);
    }

    return {
      leftPanelSize: defaultLayout[0],
      rightPanelSize: defaultLayout[2],
      leftCollapsed: false,
      rightCollapsed: false,
      focusMode
    };
  }, [persistLayout, persistKey, defaultLayout, focusMode]);

  // State
  const [layoutState, setLayoutState] = useState<LayoutState>(loadLayoutState);
  const [screenSize, setScreenSize] = useState<'mobile' | 'tablet' | 'desktop'>('desktop');
  const [windowWidth, setWindowWidth] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.innerWidth;
    }
    return 1200; // Default width for SSR
  });

  // Save layout state
  const saveLayoutState = useCallback((state: LayoutState) => {
    if (!persistLayout) return;

    try {
      localStorage.setItem(`sonnetryai_${persistKey}`, JSON.stringify(state));
    } catch (error) {
      console.warn('Failed to save layout state:', error);
    }
  }, [persistLayout, persistKey]);

  // Update layout state
  const updateLayoutState = useCallback((updates: Partial<LayoutState>) => {
    setLayoutState(prev => {
      const newState = { ...prev, ...updates };
      saveLayoutState(newState);
      return newState;
    });
  }, [saveLayoutState]);

  // Handle window resize
  useEffect(() => {
    if (!enableResponsive) return;

    const handleResize = () => {
      const width = window.innerWidth;
      setWindowWidth(width);

      let newScreenSize: 'mobile' | 'tablet' | 'desktop';
      if (width < mobileBreakpoint) {
        newScreenSize = 'mobile';
      } else if (width < tabletBreakpoint) {
        newScreenSize = 'tablet';
      } else {
        newScreenSize = 'desktop';
      }

      if (newScreenSize !== screenSize) {
        setScreenSize(newScreenSize);

        // Auto-collapse panels on smaller screens
        if (newScreenSize === 'mobile') {
          updateLayoutState({
            leftCollapsed: true,
            rightCollapsed: true
          });
        } else if (newScreenSize === 'tablet') {
          updateLayoutState({
            rightCollapsed: true
          });
        }
      }
    };

    handleResize(); // Initial check
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [enableResponsive, mobileBreakpoint, tabletBreakpoint, screenSize, updateLayoutState]);

  // Handle panel resize
  const handleLayoutChange = useCallback((sizes: number[]) => {
    const [leftSize, centerSize, rightSize] = sizes;
    
    const updates: Partial<LayoutState> = {};
    
    if (leftSize !== undefined && leftSize !== layoutState.leftPanelSize) {
      updates.leftPanelSize = leftSize;
      
      // Auto-collapse if size is very small
      if (leftSize < 3 && !layoutState.leftCollapsed) {
        updates.leftCollapsed = true;
      } else if (leftSize >= 3 && layoutState.leftCollapsed) {
        updates.leftCollapsed = false;
      }
    }
    
    if (rightSize !== undefined && rightSize !== layoutState.rightPanelSize) {
      updates.rightPanelSize = rightSize;
      
      // Auto-collapse if size is very small
      if (rightSize < 3 && !layoutState.rightCollapsed) {
        updates.rightCollapsed = true;
      } else if (rightSize >= 3 && layoutState.rightCollapsed) {
        updates.rightCollapsed = false;
      }
    }

    if (Object.keys(updates).length > 0) {
      updateLayoutState(updates);
    }

    onLayoutChange?.(sizes);
  }, [layoutState, updateLayoutState, onLayoutChange]);

  // Toggle panels
  const toggleLeftPanel = useCallback(() => {
    const newCollapsed = !layoutState.leftCollapsed;
    updateLayoutState({ leftCollapsed: newCollapsed });
    onPanelToggle?.('left', newCollapsed);
  }, [layoutState.leftCollapsed, updateLayoutState, onPanelToggle]);

  const toggleRightPanel = useCallback(() => {
    const newCollapsed = !layoutState.rightCollapsed;
    updateLayoutState({ rightCollapsed: newCollapsed });
    onPanelToggle?.('right', newCollapsed);
  }, [layoutState.rightCollapsed, updateLayoutState, onPanelToggle]);

  // Toggle focus mode
  const toggleFocusMode = useCallback(() => {
    const newFocusMode = !layoutState.focusMode;
    updateLayoutState({ focusMode: newFocusMode });
    onFocusModeChange?.(newFocusMode);
  }, [layoutState.focusMode, updateLayoutState, onFocusModeChange]);

  // Keyboard shortcuts
  useEffect(() => {
    if (!enableKeyboardShortcuts) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey) {
        switch (e.key) {
          case 'b':
            e.preventDefault();
            toggleLeftPanel();
            break;
          case 'j':
            e.preventDefault();
            toggleRightPanel();
            break;
          case '1':
            if (e.altKey) {
              e.preventDefault();
              // Focus left panel
              const leftPanelElement = document.querySelector('[data-panel="left"]');
              if (leftPanelElement) {
                (leftPanelElement as HTMLElement).focus();
              }
            }
            break;
          case '2':
            if (e.altKey) {
              e.preventDefault();
              // Focus center panel
              const centerPanelElement = document.querySelector('[data-panel="center"]');
              if (centerPanelElement) {
                (centerPanelElement as HTMLElement).focus();
              }
            }
            break;
          case '3':
            if (e.altKey) {
              e.preventDefault();
              // Focus right panel
              const rightPanelElement = document.querySelector('[data-panel="right"]');
              if (rightPanelElement) {
                (rightPanelElement as HTMLElement).focus();
              }
            }
            break;
          case 'k':
            if (e.altKey) {
              e.preventDefault();
              toggleFocusMode();
            }
            break;
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [enableKeyboardShortcuts, toggleLeftPanel, toggleRightPanel, toggleFocusMode]);

  // Get responsive layout adjustments
  const getResponsiveLayout = () => {
    if (!enableResponsive) return defaultLayout;

    switch (screenSize) {
      case 'mobile':
        return [0, 100, 0]; // Full width center panel on mobile
      case 'tablet':
        return [30, 70, 0]; // Left panel + center, no right panel
      default:
        return [
          layoutState.leftCollapsed ? 0 : layoutState.leftPanelSize,
          layoutState.leftCollapsed && layoutState.rightCollapsed ? 100 : 
            layoutState.leftCollapsed ? 100 - layoutState.rightPanelSize :
            layoutState.rightCollapsed ? 100 - layoutState.leftPanelSize :
            100 - layoutState.leftPanelSize - layoutState.rightPanelSize,
          layoutState.rightCollapsed ? 0 : layoutState.rightPanelSize
        ];
    }
  };

  // Focus mode - only show center panel
  if (layoutState.focusMode) {
    return (
      <div className={cn("flex flex-col h-full w-full", className)}>
        {/* Focus mode header */}
        <div className="flex items-center justify-between px-4 py-2 bg-gray-800 border-b border-gray-700">
          <div className="flex items-center space-x-2 text-sm text-gray-400">
            <Maximize2 className="w-4 h-4" />
            <span>{t('editor.layout.focusMode')}</span>
          </div>
          <button
            onClick={toggleFocusMode}
            className="flex items-center space-x-1 px-2 py-1 text-xs bg-gray-700 hover:bg-gray-600 rounded"
            title={t('editor.layout.exitFocusModeTooltip')}
          >
            <Minimize2 className="w-3 h-3" />
            <span>{t('editor.layout.exit')}</span>
          </button>
        </div>
        
        {/* Center panel full screen */}
        <div className="flex-1" data-panel="center">
          {centerPanel}
        </div>
        
        {/* Status bar */}
        {statusBar && (
          <div className="border-t border-gray-700">
            {statusBar}
          </div>
        )}
      </div>
    );
  }

  const responsiveLayout = getResponsiveLayout();

  return (
    <div className={cn("flex flex-col h-full w-full", className)}>
      {/* Layout controls (desktop only) */}
      {screenSize === 'desktop' && (
        <div className="flex items-center justify-between px-2 py-1 bg-gray-800 border-b border-gray-700 text-xs">
          <div className="flex items-center space-x-2">
            {/* Panel toggles */}
            <button
              onClick={toggleLeftPanel}
              className={cn(
                "p-1 rounded hover:bg-gray-700",
                layoutState.leftCollapsed ? "text-gray-500" : "text-blue-400"
              )}
              title={t('editor.layout.toggleLeftPanelTooltip')}
            >
              <Sidebar className="w-3 h-3" />
            </button>
            <button
              onClick={toggleRightPanel}
              className={cn(
                "p-1 rounded hover:bg-gray-700",
                layoutState.rightCollapsed ? "text-gray-500" : "text-blue-400"
              )}
              title={t('editor.layout.toggleRightPanelTooltip')}
            >
              <PanelRight className="w-3 h-3" />
            </button>
            <button
              onClick={toggleFocusMode}
              className="p-1 rounded hover:bg-gray-700 text-gray-400"
              title={t('editor.layout.focusModeTooltip')}
            >
              <Maximize2 className="w-3 h-3" />
            </button>
          </div>
          
          {/* Screen size indicator */}
          <div className="flex items-center space-x-1 text-gray-500">
            {screenSize === 'mobile' && <Smartphone className="w-3 h-3" />}
            {screenSize === 'tablet' && <Tablet className="w-3 h-3" />}
            {screenSize === 'desktop' && <Monitor className="w-3 h-3" />}
            <span>{windowWidth}px</span>
          </div>
        </div>
      )}

      {/* Main layout */}
      <div className="flex-1">
        <PanelGroup
          direction="horizontal"
          className="h-full"
          onLayout={handleLayoutChange}
        >
          {/* Left Panel */}
          {(screenSize !== 'mobile' && !layoutState.leftCollapsed) && (
            <>
              <Panel
                defaultSize={responsiveLayout[0]}
                minSize={screenSize === 'tablet' ? 25 : 15}
                maxSize={screenSize === 'tablet' ? 50 : 35}
                collapsible
                onCollapse={() => updateLayoutState({ leftCollapsed: true })}
                onExpand={() => updateLayoutState({ leftCollapsed: false })}
                className={cn("bg-gray-900", leftPanelClassName)}
                data-panel="left"
              >
                {leftPanel}
              </Panel>
              
              {/* Left Resize Handle - Hover effects disabled to prevent editor layout shifts */}
              <PanelResizeHandle className="group w-1 bg-gray-800 data-[resize-handle-state=drag]:bg-purple-500">
                <div className="h-full w-full flex items-center justify-center">
                  <div className="h-8 w-0.5 bg-gray-600 data-[resize-handle-state=drag]:bg-purple-400" />
                </div>
              </PanelResizeHandle>
            </>
          )}
          
          {/* Center Panel */}
          <Panel 
            defaultSize={responsiveLayout[1]} 
            minSize={40}
            className={cn("bg-gray-950", centerPanelClassName)}
            data-panel="center"
          >
            {centerPanel}
          </Panel>
          
          {/* Right Panel */}
          {(screenSize === 'desktop' && !layoutState.rightCollapsed) && (
            <>
              {/* Right Resize Handle - Hover effects disabled to prevent editor layout shifts */}
              <PanelResizeHandle className="group w-1 bg-gray-800 data-[resize-handle-state=drag]:bg-purple-500">
                <div className="h-full w-full flex items-center justify-center">
                  <div className="h-8 w-0.5 bg-gray-600 data-[resize-handle-state=drag]:bg-purple-400" />
                </div>
              </PanelResizeHandle>
              
              <Panel
                defaultSize={responsiveLayout[2]}
                minSize={15}
                maxSize={40}
                collapsible
                onCollapse={() => updateLayoutState({ rightCollapsed: true })}
                onExpand={() => updateLayoutState({ rightCollapsed: false })}
                className={cn("bg-gray-900", rightPanelClassName)}
                data-panel="right"
              >
                {rightPanel}
              </Panel>
            </>
          )}
        </PanelGroup>
      </div>

      {/* Status bar */}
      {statusBar && (
        <div className="border-t border-gray-700">
          {statusBar}
        </div>
      )}
    </div>
  );
}

// Hook for layout state management
export function useEditorLayout(persistKey: string = 'editor-layout') {
  const [layoutState, setLayoutState] = useState<LayoutState>({
    leftPanelSize: 25,
    rightPanelSize: 25,
    leftCollapsed: false,
    rightCollapsed: false,
    focusMode: false
  });

  // Load state on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(`sonnetryai_${persistKey}`);
      if (saved) {
        setLayoutState(JSON.parse(saved));
      }
    } catch (error) {
      console.warn('Failed to load layout state:', error);
    }
  }, [persistKey]);

  // Save state when it changes
  useEffect(() => {
    try {
      localStorage.setItem(`sonnetryai_${persistKey}`, JSON.stringify(layoutState));
    } catch (error) {
      console.warn('Failed to save layout state:', error);
    }
  }, [layoutState, persistKey]);

  return {
    layoutState,
    updateLayout: (updates: Partial<LayoutState>) => {
      setLayoutState(prev => ({ ...prev, ...updates }));
    },
    toggleLeftPanel: () => {
      setLayoutState(prev => ({ ...prev, leftCollapsed: !prev.leftCollapsed }));
    },
    toggleRightPanel: () => {
      setLayoutState(prev => ({ ...prev, rightCollapsed: !prev.rightCollapsed }));
    },
    toggleFocusMode: () => {
      setLayoutState(prev => ({ ...prev, focusMode: !prev.focusMode }));
    }
  };
}
import type { ReactNode } from "react";
import { useState, useEffect } from "react";
import { Panel, PanelGroup, PanelResizeHandle } from "react-resizable-panels";
import { cn } from "~/lib/utils";

interface EditorLayoutProps {
  leftPanel: ReactNode;
  centerPanel: ReactNode;
  rightPanel: ReactNode;
  focusMode?: boolean;
  onLayoutChange?: (sizes: number[]) => void;
}

export function EditorLayout({
  leftPanel,
  centerPanel,
  rightPanel,
  focusMode = false,
  onLayoutChange,
}: EditorLayoutProps) {
  const defaultLayout = [20, 60, 20]; // 20% left, 60% center, 20% right
  const [leftPanelSize, setLeftPanelSize] = useState(defaultLayout[0]);
  const [rightPanelSize, setRightPanelSize] = useState(defaultLayout[2]);
  const [leftCollapsed, setLeftCollapsed] = useState(false);
  const [rightCollapsed, setRightCollapsed] = useState(false);
  
  // Auto-collapse panels when they reach minimum size
  const handleLayoutChange = (sizes: number[]) => {
    if (sizes[0] !== undefined) {
      setLeftPanelSize(sizes[0]);
      // Auto-collapse if size is less than 5%
      if (sizes[0] < 5 && !leftCollapsed) {
        setLeftCollapsed(true);
      } else if (sizes[0] >= 5 && leftCollapsed) {
        setLeftCollapsed(false);
      }
    }
    
    if (sizes[2] !== undefined) {
      setRightPanelSize(sizes[2]);
      // Auto-collapse if size is less than 5%
      if (sizes[2] < 5 && !rightCollapsed) {
        setRightCollapsed(true);
      } else if (sizes[2] >= 5 && rightCollapsed) {
        setRightCollapsed(false);
      }
    }
    
    onLayoutChange?.(sizes);
  };

  if (focusMode) {
    // In focus mode, only show the center panel
    return <div className="h-full w-full">{centerPanel}</div>;
  }

  return (
    <PanelGroup
      direction="horizontal"
      className="h-full"
      onLayout={handleLayoutChange}
    >
      {/* Left Panel */}
      <Panel
        defaultSize={defaultLayout[0]}
        minSize={3}
        maxSize={30}
        collapsible
        {...(leftCollapsed ? { collapsed: true } : {})}
        onCollapse={() => setLeftCollapsed(true)}
        onExpand={() => setLeftCollapsed(false)}
        className="bg-gray-900"
      >
        {leftPanel}
      </Panel>
      
      {/* Left Resize Handle */}
      <PanelResizeHandle className="group w-1 bg-gray-800 hover:bg-purple-500/50 transition-colors data-[resize-handle-state=drag]:bg-purple-500">
        <div className="h-full w-full flex items-center justify-center">
          <div className="h-8 w-0.5 bg-gray-600 group-hover:bg-purple-400 transition-colors" />
        </div>
      </PanelResizeHandle>
      
      {/* Center Panel */}
      <Panel 
        defaultSize={defaultLayout[1]} 
        minSize={50}
        className="bg-gray-950"
      >
        {centerPanel}
      </Panel>
      
      {/* Right Resize Handle */}
      <PanelResizeHandle className="group w-1 bg-gray-800 hover:bg-purple-500/50 transition-colors data-[resize-handle-state=drag]:bg-purple-500">
        <div className="h-full w-full flex items-center justify-center">
          <div className="h-8 w-0.5 bg-gray-600 group-hover:bg-purple-400 transition-colors" />
        </div>
      </PanelResizeHandle>
      
      {/* Right Panel */}
      <Panel
        defaultSize={defaultLayout[2]}
        minSize={3}
        maxSize={40}
        collapsible
        {...(rightCollapsed ? { collapsed: true } : {})}
        onCollapse={() => setRightCollapsed(true)}
        onExpand={() => setRightCollapsed(false)}
        className="bg-gray-900"
      >
        {rightPanel}
      </Panel>
    </PanelGroup>
  );
}
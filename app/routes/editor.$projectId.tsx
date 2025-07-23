import type { Route } from "./+types/editor.$projectId";
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { 
  FileText,
  Save,
  Settings,
  ChevronLeft,
  Maximize2,
  Minimize2
} from "lucide-react";
import { Button } from "~/components/ui/button";
import { cn } from "~/lib/utils";
import { EditorLayout } from "~/components/editor/EditorLayout";
import { LeftPanel } from "~/components/editor/panels/LeftPanel";
import { CenterPanel } from "~/components/editor/panels/CenterPanel";
import { RightPanel } from "~/components/editor/panels/RightPanel";
import { StatusBar } from "~/components/editor/StatusBar";

export function meta({ params }: Route.MetaArgs): Route.Meta {
  return [
    { title: "Editor - SonnetryAI" },
    { name: "description", content: "Write with AI assistance" }
  ];
}

export async function loader({ params, request }: Route.LoaderArgs) {
  // TODO: Load project and documents from Supabase
  const mockProject = {
    id: params.projectId,
    title: "The Last Kingdom",
    genre: "Fantasy",
    wordCount: 45230
  };
  
  const mockDocument = {
    id: "doc-1",
    projectId: params.projectId,
    title: "Chapter 3: The Journey Begins",
    content: `Chapter 3: The Journey Begins

Elena stood at the edge of the crystal city, watching the sun set behind the towering spires. The weight of the prophecy pressed heavily on her mind, its words echoing in the silence of the evening.

"You're not ready for this," Marcus said, appearing beside her. His weathered face showed concern, the kind that comes from years of watching young heroes march toward their destiny.

"No one ever is," Elena replied, her voice barely above a whisper. "But the darkness won't wait for me to be ready."

The old mentor placed a hand on her shoulder. "Then we prepare as best we can. Tomorrow, we begin your training in earnest."

As the last rays of sunlight faded, Elena felt the first stirrings of power within her. It was a strange sensation, like lightning trapped beneath her skin, waiting to be released. She clenched her fists, trying to control the energy that threatened to burst forth.

"Control will come with time," Marcus assured her, sensing her struggle. "For now, just breathe."`,
    lastSaved: new Date().toISOString(),
    wordCount: 180
  };
  
  const mockCharacters = [
    { id: "char-1", name: "Elena", role: "Protagonist", mentions: 3 },
    { id: "char-2", name: "Marcus", role: "Mentor", mentions: 2 }
  ];
  
  return { 
    project: mockProject, 
    document: mockDocument,
    characters: mockCharacters
  };
}

export default function EditorPage({ loaderData }: Route.ComponentProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { project, document, characters } = loaderData;
  
  // Layout state
  const [focusMode, setFocusMode] = useState(false);
  const [focusModeStartTime, setFocusModeStartTime] = useState<Date | null>(null);
  const [focusModeElapsed, setFocusModeElapsed] = useState(0);
  
  // Editor state
  const [content, setContent] = useState(document.content);
  const [isDirty, setIsDirty] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'error'>('saved');
  
  // Tab state with demo content
  const demoContent = `// Welcome to SonnetryAI Editor with AI Code Completion
// Start typing to see AI suggestions. Try these examples:

// 1. Type: import { 
// 2. Type: export function MyComponent
// 3. Type: const [count, setCount] = 
// 4. Type: useEffect(() => {

// Let's create a simple React component:
import { useState } from "react";

export function TodoList() {
  const [todos, setTodos] = useState([]);
  const [input, setInput] = 
  
  // Try typing here and see the AI suggestions!
}`;

  const [tabs, setTabs] = useState([{
    id: 'tab-1',
    title: document.title,
    chapterId: document.id,
    content: document.content || demoContent,
    isDirty: false
  }]);
  const [activeTabId, setActiveTabId] = useState('tab-1');
  
  // Word count
  const wordCount = content.split(/\s+/).filter(Boolean).length;
  
  // Auto-save effect (placeholder)
  useEffect(() => {
    if (isDirty) {
      const timeout = setTimeout(() => {
        setSaveStatus('saving');
        // TODO: Implement actual save
        setTimeout(() => {
          setSaveStatus('saved');
          setIsDirty(false);
        }, 1000);
      }, 2000);
      
      return () => clearTimeout(timeout);
    }
  }, [content, isDirty]);
  
  const handleContentChange = (newContent: string) => {
    setContent(newContent);
    setIsDirty(true);
  };
  
  // Focus mode time tracking
  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (focusMode && focusModeStartTime) {
      interval = setInterval(() => {
        const elapsed = new Date().getTime() - focusModeStartTime.getTime();
        setFocusModeElapsed(Math.floor(elapsed / 1000));
      }, 1000);
    }
    
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [focusMode, focusModeStartTime]);
  
  // ESC key to exit focus mode
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && focusMode) {
        setFocusMode(false);
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [focusMode]);
  
  const toggleFocusMode = () => {
    if (!focusMode) {
      setFocusModeStartTime(new Date());
      setFocusModeElapsed(0);
    } else {
      // TODO: Save focus mode duration to stats
      console.log('Focus mode duration:', focusModeElapsed, 'seconds');
    }
    setFocusMode(!focusMode);
  };
  
  // Tab management functions
  const handleTabChange = (tabId: string) => {
    setActiveTabId(tabId);
    const tab = tabs.find(t => t.id === tabId);
    if (tab) {
      setContent(tab.content);
      setIsDirty(tab.isDirty || false);
    }
  };
  
  const handleTabClose = (tabId: string) => {
    const newTabs = tabs.filter(t => t.id !== tabId);
    setTabs(newTabs);
    
    // If closing the active tab, switch to another tab
    if (tabId === activeTabId && newTabs.length > 0) {
      const newActiveTab = newTabs[0];
      setActiveTabId(newActiveTab.id);
      setContent(newActiveTab.content);
      setIsDirty(newActiveTab.isDirty || false);
    }
  };
  
  const handleContentChangeForTab = (tabId: string, newContent: string) => {
    setTabs(prevTabs => 
      prevTabs.map(tab => 
        tab.id === tabId 
          ? { ...tab, content: newContent, isDirty: true }
          : tab
      )
    );
    
    if (tabId === activeTabId) {
      setContent(newContent);
      setIsDirty(true);
    }
  };
  
  const handleChapterNavigate = (chapterId: string) => {
    // Check if chapter is already open in a tab
    const existingTab = tabs.find(t => t.chapterId === chapterId);
    if (existingTab) {
      handleTabChange(existingTab.id);
      return;
    }
    
    // TODO: Load chapter data from API
    // For now, create a mock new tab
    const newTab = {
      id: `tab-${Date.now()}`,
      title: `Chapter ${chapterId}`,
      chapterId: chapterId,
      content: '',
      isDirty: false
    };
    
    setTabs([...tabs, newTab]);
    handleTabChange(newTab.id);
  };
  
  return (
    <div className={cn(
      "h-screen flex flex-col bg-gray-950",
      focusMode && "focus-mode"
    )}>
      {/* Editor Header */}
      {!focusMode && (
        <header className="border-b border-white/[0.08] bg-gray-950/50 backdrop-blur-xl">
        <div className="flex items-center justify-between px-4 py-2">
          {/* Left side */}
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/dashboard')}
              className="text-gray-400 hover:text-white"
            >
              <ChevronLeft className="h-4 w-4 mr-1" />
              {t('common.dashboard')}
            </Button>
            
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-purple-400" />
              <span className="font-medium text-white">{project.title}</span>
              <span className="text-gray-500">•</span>
              <span className="text-gray-400">{document.title}</span>
            </div>
          </div>
          
          {/* Right side */}
          <div className="flex items-center gap-2">
            {/* Save indicator */}
            <div className="flex items-center gap-2 text-sm">
              {saveStatus === 'saving' && (
                <span className="text-gray-400 flex items-center gap-1">
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                  >
                    <Save className="h-3 w-3" />
                  </motion.div>
                  {t('common.saving')}...
                </span>
              )}
              {saveStatus === 'saved' && !isDirty && (
                <span className="text-green-400 flex items-center gap-1">
                  <Save className="h-3 w-3" />
                  {t('common.saved')}
                </span>
              )}
              {isDirty && (
                <span className="text-yellow-400 flex items-center gap-1">
                  <Save className="h-3 w-3" />
                  {t('editor.unsaved')}
                </span>
              )}
            </div>
            
            {/* Focus mode toggle */}
            <Button
              variant="ghost"
              size="sm"
              onClick={toggleFocusMode}
              className="text-gray-400 hover:text-white px-3"
            >
              {t('editor.modes.focus')}
            </Button>
            
            {/* Settings */}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/settings')}
              className="text-gray-400 hover:text-white"
            >
              <Settings className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>
      )}
      
      {/* Main Editor Area */}
      <EditorLayout
        focusMode={focusMode}
        leftPanel={
          <LeftPanel
            project={project}
            document={document}
            characters={characters}
            locations={[]}
            chapters={[]}
            wordCount={wordCount}
            todayWords={0}
            writingTime={0}
            streak={0}
            onNavigate={handleChapterNavigate}
          />
        }
        centerPanel={
          <CenterPanel
            tabs={tabs}
            activeTabId={activeTabId}
            onTabChange={handleTabChange}
            onTabClose={handleTabClose}
            onContentChange={handleContentChangeForTab}
          />
        }
        rightPanel={
          <RightPanel projectId={project.id} />
        }
      />
      
      {/* Status Bar */}
      {!focusMode && (
        <StatusBar
          documentTitle={document.title}
          wordCount={wordCount}
          saveStatus={saveStatus}
        />
      )}
      
      {/* Focus Mode Indicator */}
      {focusMode && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          className="fixed top-4 right-4 bg-gray-900/90 backdrop-blur-sm rounded-lg px-4 py-2 text-sm text-gray-300 z-50"
        >
          <div className="flex items-center gap-3">
            <span>{t('editor.modes.focus')}</span>
            <span className="text-purple-400">
              {Math.floor(focusModeElapsed / 60)}:{String(focusModeElapsed % 60).padStart(2, '0')}
            </span>
            <span className="text-gray-500">ESC {t('common.toExit')}</span>
          </div>
        </motion.div>
      )}
    </div>
  );
}
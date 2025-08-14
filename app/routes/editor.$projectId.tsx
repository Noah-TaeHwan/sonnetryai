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
  Minimize2,
  TrendingUp
} from "lucide-react";
import { Button } from "~/components/ui/button";
import { cn } from "~/lib/utils";
import { EditorLayout } from "~/components/editor/EditorLayout";
import { LeftPanel } from "~/components/editor/panels/LeftPanel";
import { CenterPanel } from "~/components/editor/panels/CenterPanel";
import { RightPanel } from "~/components/editor/panels/RightPanel";
import { StatusBar } from "~/components/editor/StatusBar";
import { FocusModeTimer } from "~/components/editor/FocusModeTimer";
import { FocusModeSummary } from "~/components/editor/FocusModeSummary";
import { FocusStats } from "~/components/editor/FocusStats";
import { KeyboardShortcutsHelp } from "~/components/editor/KeyboardShortcutsHelp";
import { WritingInsights } from "~/components/editor/WritingInsights";
import { useEditorShortcuts, usePanelFocus, useFindReplace } from "~/hooks/useEditorShortcuts";
import { useActivityTracking } from "~/hooks/useActivityTracking";
import type { FocusSessionSummary } from "~/lib/focus-mode-manager";
import { ProtectedRoute } from "~/components/auth/ProtectedRoute";
import { useAuth } from "~/lib/auth-context";
import { useNotification } from "~/lib/notification-context";
import { projectService, documentService, characterService } from "~/lib/database";
import type { Project, Document, Character } from "~/lib/database.types";

export function meta({ params }: Route.MetaArgs): Route.Meta {
  return [
    { title: "Editor - SonnetryAI" },
    { name: "description", content: "Write with AI assistance" }
  ];
}

export async function loader({ params, request }: Route.LoaderArgs) {
  // Data will be loaded client-side with authentication
  return {
    projectId: params.projectId
  };
}

export default function EditorPage({ loaderData }: Route.ComponentProps) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showError } = useNotification();
  const { projectId } = loaderData;
  
  // Data state
  const [project, setProject] = useState<Project | null>(null);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [characters, setCharacters] = useState<Character[]>([]);
  const [currentDocument, setCurrentDocument] = useState<Document | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Layout state
  const [focusMode, setFocusMode] = useState(false);
  const [focusSessionSummary, setFocusSessionSummary] = useState<FocusSessionSummary | null>(null);
  const [showFocusStats, setShowFocusStats] = useState(false);
  const [showShortcutsHelp, setShowShortcutsHelp] = useState(false);
  const [showWritingInsights, setShowWritingInsights] = useState(false);
  
  // Editor state
  const [content, setContent] = useState('');
  const [isDirty, setIsDirty] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'error'>('saved');

  // Load project data
  useEffect(() => {
    if (!user || !projectId) return;

    const loadProjectData = async () => {
      try {
        setIsLoading(true);
        setError(null);

        // Load project
        const projectData = await projectService.getProject(projectId);
        if (!projectData) {
          setError('프로젝트를 찾을 수 없습니다.');
          return;
        }
        setProject(projectData);

        // Load documents
        const documentsData = await documentService.getProjectDocuments(projectId);
        setDocuments(documentsData);

        // Load characters
        const charactersData = await characterService.getProjectCharacters(projectId);
        setCharacters(charactersData);

        // Set first document as current if available
        if (documentsData.length > 0) {
          const firstDoc = documentsData[0];
          setCurrentDocument(firstDoc);
          setContent(firstDoc.content || '');
        }

      } catch (err) {
        console.error('Error loading project data:', err);
        setError('프로젝트 데이터를 불러오는 중 오류가 발생했습니다.');
      } finally {
        setIsLoading(false);
      }
    };

    loadProjectData();
  }, [user, projectId]);
  
  // Tab state
  const [tabs, setTabs] = useState<Array<{
    id: string;
    title: string;
    documentId: string;
    content: string;
    isDirty: boolean;
  }>>([]);
  const [activeTabId, setActiveTabId] = useState<string | null>(null);

  // Update tabs when current document changes
  useEffect(() => {
    if (currentDocument) {
      const existingTab = tabs.find(tab => tab.documentId === currentDocument.id);
      
      if (!existingTab) {
        // Create new tab
        const newTab = {
          id: `tab-${currentDocument.id}`,
          title: currentDocument.title,
          documentId: currentDocument.id,
          content: currentDocument.content || '',
          isDirty: false
        };
        
        setTabs(prev => [...prev, newTab]);
        setActiveTabId(newTab.id);
      } else {
        // Switch to existing tab
        setActiveTabId(existingTab.id);
        setContent(existingTab.content);
      }
    }
  }, [currentDocument]);
  
  // Word count
  const wordCount = content.split(/\s+/).filter(Boolean).length;
  
  // Auto-save effect
  useEffect(() => {
    if (isDirty && currentDocument) {
      const timeout = setTimeout(async () => {
        try {
          setSaveStatus('saving');
          
          // Update document in database
          const updatedDocument = await documentService.updateDocument(currentDocument.id, {
            content: content
          });
          
          if (updatedDocument) {
            // Update local state
            setCurrentDocument(updatedDocument);
            
            // Update tab content
            setTabs(prev => prev.map(tab => 
              tab.documentId === currentDocument.id 
                ? { ...tab, content: content, isDirty: false }
                : tab
            ));
            
            setSaveStatus('saved');
            setIsDirty(false);
          }
        } catch (error) {
          console.error('Error saving document:', error);
          setSaveStatus('error');
        }
      }, 2000);
      
      return () => clearTimeout(timeout);
    }
  }, [content, isDirty, currentDocument]);
  
  const handleContentChange = (newContent: string) => {
    setContent(newContent);
    setIsDirty(true);
    setSaveStatus('saved'); // Reset status when user types
    
    // Update active tab content
    if (activeTabId) {
      setTabs(prev => prev.map(tab => 
        tab.id === activeTabId 
          ? { ...tab, content: newContent, isDirty: true }
          : tab
      ));
    }
  };
  
  // Focus mode handlers
  const handleFocusSessionEnd = (summary: FocusSessionSummary | null) => {
    setFocusMode(false);
    if (summary) {
      setFocusSessionSummary(summary);
    }
  };

  const handleCloseFocusSummary = () => {
    setFocusSessionSummary(null);
  };

  const handleViewFocusStats = () => {
    setFocusSessionSummary(null);
    setShowFocusStats(true);
  };

  // Panel focus management
  const { focusPanel } = usePanelFocus();
  
  // Find and replace functionality
  const { showFindDialog, showReplaceDialog } = useFindReplace();

  // Activity tracking
  const {
    activityStats,
    writingPattern,
    insights,
    dailyStats,
    recordKeystroke,
    updateWordCount,
    recordPause,
    getCurrentWPM,
    refreshAnalytics
  } = useActivityTracking({
    userId: user?.id || '',
    projectId: projectId || '',
    documentId: currentDocument?.id || '',
    isActive: !focusMode && !!currentDocument
  });

  // Update word count tracking
  useEffect(() => {
    updateWordCount(wordCount);
  }, [wordCount, updateWordCount]);

  // Keyboard shortcuts
  useEditorShortcuts({
    onSave: () => {
      // Auto-save is already handled, but we can trigger manual save here
      console.log('Manual save triggered');
    },
    onFind: showFindDialog,
    onReplace: showReplaceDialog,
    onToggleFocusMode: () => setFocusMode(true),
    onExitFocusMode: () => setFocusMode(false),
    onFocusLeftPanel: () => focusPanel('left'),
    onFocusCenterPanel: () => focusPanel('center'),
    onFocusRightPanel: () => focusPanel('right'),
    onOpenAIChat: () => {
      // Focus right panel where AI chat is located
      focusPanel('right');
    },
    onToggleLanguage: () => {
      const currentLang = i18n.language;
      const newLang = currentLang === 'ko' ? 'en' : 'ko';
      i18n.changeLanguage(newLang);
    },
    onShowShortcuts: () => setShowShortcutsHelp(true),
    focusMode
  });
  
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
    setFocusMode(!focusMode);
  };
  
  // Tab management functions
  const handleTabChange = (tabId: string) => {
    setActiveTabId(tabId);
    const tab = tabs.find(t => t.id === tabId);
    if (tab) {
      setContent(tab.content);
      setIsDirty(tab.isDirty || false);
      
      // Update current document
      const document = documents.find(d => d.id === tab.documentId);
      if (document) {
        setCurrentDocument(document);
      }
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
      
      // Update current document
      const document = documents.find(d => d.id === newActiveTab.documentId);
      if (document) {
        setCurrentDocument(document);
      }
    } else if (newTabs.length === 0) {
      setActiveTabId(null);
      setCurrentDocument(null);
      setContent('');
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
  
  const handleDocumentNavigate = (documentId: string) => {
    // Check if document is already open in a tab
    const existingTab = tabs.find(t => t.documentId === documentId);
    if (existingTab) {
      handleTabChange(existingTab.id);
      return;
    }
    
    // Find document in documents array
    const document = documents.find(d => d.id === documentId);
    if (document) {
      const newTab = {
        id: `tab-${document.id}`,
        title: document.title,
        documentId: document.id,
        content: document.content || '',
        isDirty: false
      };
      
      setTabs(prev => [...prev, newTab]);
      setActiveTabId(newTab.id);
      setCurrentDocument(document);
      setContent(document.content || '');
    }
  };

  const handleCreateDocument = async (title: string, documentType: 'part' | 'chapter' | 'scene' | 'note' = 'chapter') => {
    if (!project) return;

    try {
      const newDocument = await documentService.createDocument({
        project_id: project.id,
        title: title,
        document_type: documentType,
        content: '',
        order_index: documents.length
      });

      if (newDocument) {
        // Add to documents list
        setDocuments(prev => [...prev, newDocument]);
        
        // Open in new tab
        const newTab = {
          id: `tab-${newDocument.id}`,
          title: newDocument.title,
          documentId: newDocument.id,
          content: '',
          isDirty: false
        };
        
        setTabs(prev => [...prev, newTab]);
        setActiveTabId(newTab.id);
        setCurrentDocument(newDocument);
        setContent('');
      }
    } catch (error) {
      console.error('Error creating document:', error);
      showError('문서 생성 중 오류가 발생했습니다.');
    }
  };
  
  return (
    <ProtectedRoute>
      <div className={cn(
        "h-screen flex flex-col bg-gray-950",
        focusMode && "focus-mode"
      )}>
        {/* Loading State */}
        {isLoading && (
          <div className="h-screen flex items-center justify-center">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-400 mx-auto mb-4"></div>
              <p className="text-gray-400">프로젝트를 불러오는 중...</p>
            </div>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="h-screen flex items-center justify-center">
            <div className="text-center">
              <div className="text-red-400 mb-4">
                <svg className="h-12 w-12 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 18.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
              </div>
              <p className="text-white mb-2">프로젝트를 불러올 수 없습니다</p>
              <p className="text-gray-400 text-sm mb-4">{error}</p>
              <Button 
                onClick={() => navigate('/dashboard')} 
                variant="outline"
                className="btn-outline-premium"
              >
                대시보드로 돌아가기
              </Button>
            </div>
          </div>
        )}

        {/* Editor Content */}
        {!isLoading && !error && project && (
          <>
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
                    {currentDocument && (
                      <>
                        <span className="text-gray-500">•</span>
                        <span className="text-gray-400">{currentDocument.title}</span>
                      </>
                    )}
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
              onClick={() => setShowWritingInsights(true)}
              className="text-gray-400 hover:text-white px-3"
              title="Writing Analytics"
            >
              <TrendingUp className="w-4 h-4" />
            </Button>
            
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
          <div data-panel="left">
            <LeftPanel
            project={project}
            document={currentDocument}
            characters={characters}
            locations={[]}
            documents={documents}
            wordCount={content.split(/\s+/).filter(Boolean).length}
            todayWords={0}
            writingTime={0}
            streak={0}
            onNavigate={handleDocumentNavigate}
            onCreateDocument={handleCreateDocument}
          />
          </div>
        }
        centerPanel={
          <div data-panel="center">
            <CenterPanel
            tabs={tabs}
            activeTabId={activeTabId}
            onTabChange={handleTabChange}
            onTabClose={handleTabClose}
            onContentChange={handleContentChangeForTab}
          />
          </div>
        }
        rightPanel={
          <div data-panel="right">
            <RightPanel projectId={project?.id || projectId} />
          </div>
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
      
      {/* Focus Mode Timer */}
      <FocusModeTimer
        isActive={focusMode}
        onEnd={handleFocusSessionEnd}
        userId={user.id}
        projectId={projectId}
        currentWordCount={wordCount}
      />

      {/* Focus Mode Summary Dialog */}
      {focusSessionSummary && (
        <FocusModeSummary
          summary={focusSessionSummary}
          onClose={handleCloseFocusSummary}
          onViewStats={handleViewFocusStats}
        />
      )}

      {/* Focus Stats Dialog */}
      {showFocusStats && (
        <FocusStats
          userId={user.id}
          projectId={projectId}
          onClose={() => setShowFocusStats(false)}
        />
      )}

      {/* Keyboard Shortcuts Help */}
      <KeyboardShortcutsHelp
        isOpen={showShortcutsHelp}
        onClose={() => setShowShortcutsHelp(false)}
      />

      {/* Writing Insights Dialog */}
      {showWritingInsights && (
        <WritingInsights
          pattern={writingPattern}
          insights={insights}
          dailyStats={dailyStats}
          onClose={() => setShowWritingInsights(false)}
        />
      )}
          </>
        )}
      </div>
    </ProtectedRoute>
  );
}
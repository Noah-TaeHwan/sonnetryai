import type { Route } from "./+types/editor.$projectId";
import { useState, useEffect, useRef, createContext, useContext, useMemo } from "react";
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
  TrendingUp,
  Keyboard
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
import KeyboardShortcutsHelp from "~/components/ui/keyboard-shortcuts-help";
import { WritingInsights } from "~/components/editor/WritingInsights";
import { useEditorShortcuts, usePanelFocus, useFindReplace } from "~/hooks/useEditorShortcuts";
import { useActivityTracking } from "~/hooks/useActivityTracking";
import type { FocusSessionSummary } from "~/lib/focus-mode-manager";
import { ProtectedRoute } from "~/components/auth/ProtectedRoute";
import { useAuth } from "~/lib/auth-context";
import { useNotification } from "~/lib/notification-context";
import { projectService, documentService, characterService } from "~/lib/database";
import { LocalStorageManager } from "~/lib/local-storage-manager";
import { GracefulDegradationService } from "~/lib/graceful-degradation";
import type { Project, Document, Character } from "~/lib/database.types";

// Test Mode Context for handling test mode functionality
const TestModeContext = createContext<{
  isTestMode: boolean;
  localStorageManager: LocalStorageManager | null;
}>({
  isTestMode: false,
  localStorageManager: null
});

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
  const { user, loading } = useAuth();
  const { showError } = useNotification();
  const { projectId } = loaderData;
  
  // Test mode detection
  const bypassAuth = import.meta.env.VITE_BYPASS_AUTH_FOR_TESTING === 'true';
  const [isTestMode, setIsTestMode] = useState(false);
  
  // Memoized LocalStorageManager to prevent recreating on every render
  const localStorageManager = useMemo(() => {
    return bypassAuth ? new LocalStorageManager() : null;
  }, [bypassAuth]);
  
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
  
  const isLoadingProjectRef = useRef(false);

  // Initialize test mode and create mock project if needed
  useEffect(() => {
    const initializeTestMode = async () => {
      if (bypassAuth && localStorageManager) {
        console.log('🧪 Test Mode: Initializing LocalStorageManager');
        setIsTestMode(true);
        
        // Check if this is a test project ID (UUID format from test mode)
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        if (uuidRegex.test(projectId)) {
          console.log('🧪 Test Mode: Detected test project ID, checking if already exists');
          
          // Check if project already exists in LocalStorage
          const existingProject = await localStorageManager.loadProject(projectId);
          
          if (!existingProject) {
            console.log('🧪 Test Mode: Project not found, creating mock project');
            
            // Create a mock project using the provided projectId
            try {
              const mockProject: Project = {
                id: projectId, // Use the provided UUID
                user_id: 'test-user', 
                title: 'Test Project',
                description: '테스트 모드에서 생성된 프로젝트',
                genre: 'fantasy',
                project_type: 'novel',
                target_word_count: 50000,
                current_word_count: 0,
                status: 'draft',
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
                settings: {
                  language: 'ko',
                  theme: 'dark',
                  autoSave: true,
                  autoSaveInterval: 2000,
                  notifications: true
                },
                metadata: { 
                  isTestProject: true
                }
              };
              
              // Save the project with the specific ID
              await localStorageManager.saveProject(mockProject);
              
              // Create a sample document
              await localStorageManager.createDocument({
                project_id: projectId,
                title: '첫 번째 챕터',
                content: '여기서 이야기가 시작됩니다...',
                document_type: 'chapter',
                order_index: 0
              });
              
              console.log('🧪 Test Mode: Mock project and document created with ID:', projectId);
            } catch (error) {
              console.warn('🧪 Test Mode: Could not create mock project:', error);
            }
          } else {
            console.log('🧪 Test Mode: Project already exists, using existing data');
          }
        }
      }
    };
    
    initializeTestMode();
  }, [bypassAuth, projectId, localStorageManager]);

  // Load project data
  useEffect(() => {
    console.log('🔍 [EDITOR_LOAD] useEffect triggered:', {
      hasUser: !!user,
      userId: user?.id,
      projectId,
      loading,
      isTestMode,
      bypassAuth,
      isLoadingProject: isLoadingProjectRef.current,
      timestamp: new Date().toISOString()
    });

    // 인증 로딩 중이면 대기
    if (loading) {
      console.log('⏳ [EDITOR_LOAD] Waiting for auth to load...');
      return;
    }

    // 이미 로딩 중이면 중복 실행 방지
    if (isLoadingProjectRef.current) {
      console.log('⏳ [EDITOR_LOAD] Already loading project, skipping...');
      return;
    }

    if (!user || !projectId) {
      console.log('❌ [EDITOR_LOAD] Missing required data:', {
        hasUser: !!user,
        userId: user?.id,
        hasProjectId: !!projectId,
        projectId
      });
      return;
    }

    console.log('✅ [EDITOR_LOAD] Starting project data load for:', {
      userId: user.id,
      projectId,
      isTestMode,
      bypassAuth
    });

    const loadProjectData = async (isCancelled: { current: boolean }) => {
      try {
        if (isCancelled.current) {
          console.log('⏹️ [EDITOR_LOAD] Operation cancelled before start');
          return;
        }
        
        isLoadingProjectRef.current = true;
        setIsLoading(true);
        setError(null);

        if (isTestMode && localStorageManager) {
          // Test Mode: Use LocalStorageManager
          console.log('🧪 Test Mode: Loading data from LocalStorageManager');
          
          try {
            // Find project by original ID in metadata or by actual ID
            const projects = await localStorageManager.listProjects();
            let targetProject = null;
            
            for (const projectSummary of projects) {
              const fullProject = await localStorageManager.loadProject(projectSummary.id);
              if (fullProject && 
                  (fullProject.id === projectId || 
                   fullProject.metadata?.originalId === projectId)) {
                targetProject = fullProject;
                break;
              }
            }
            
            if (!targetProject) {
              // Create a mock project if none found
              targetProject = {
                id: projectId,
                title: 'Test Project',
                description: 'Test mode project',
                genre: 'fantasy',
                project_type: 'novel',
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
                current_word_count: 0,
                target_word_count: 50000,
                status: 'draft' as const,
                settings: {
                  language: 'ko',
                  theme: 'dark',
                  autoSave: true,
                  autoSaveInterval: 2000,
                  notifications: true
                },
                metadata: { isTestProject: true }
              };
            }
            
            setProject(targetProject);

            // Load documents from local storage
            const documentsData = await localStorageManager.getProjectDocuments(targetProject.id);
            if (documentsData.length === 0) {
              // Create a mock document
              const mockDocument = await localStorageManager.createDocument({
                project_id: targetProject.id,
                title: '첫 번째 챕터',
                content: '테스트 모드에서 작성하기 시작하세요...',
                document_type: 'chapter',
                order_index: 0
              });
              setDocuments([mockDocument]);
              setCurrentDocument(mockDocument);
              setContent(mockDocument.content || '');
            } else {
              setDocuments(documentsData);
              // Chapter 타입을 우선적으로 선택 (사용자가 바로 글쓰기 할 수 있도록)
              if (documentsData && documentsData.length > 0) {
                const firstChapter = documentsData.find(doc => doc.document_type === 'chapter');
                const selectedDoc = firstChapter || documentsData[0];
                
                if (selectedDoc) {
                  setCurrentDocument(selectedDoc);
                  setContent(selectedDoc.content || '');
                  console.log('🧪 [TEST_MODE] Document selected:', {
                    title: selectedDoc.title,
                    type: selectedDoc.document_type,
                    preferredChapter: !!firstChapter
                  });
                } else {
                  console.warn('⚠️ [TEST_MODE] No valid documents found in documentsData:', documentsData);
                  setCurrentDocument(null);
                  setContent('');
                }
              } else {
                console.warn('⚠️ [TEST_MODE] No documents available');
                setCurrentDocument(null);
                setContent('');
              }
            }

            // Load characters (create mock ones if none exist)
            const charactersData = await localStorageManager.getProjectCharacters(targetProject.id);
            setCharacters(charactersData);
            
            console.log('🧪 Test Mode: Data loaded successfully');
          } catch (localError) {
            console.error('🧪 Test Mode: Error loading from LocalStorageManager:', localError);
            setError('테스트 모드에서 프로젝트 데이터를 불러오는 중 오류가 발생했습니다.');
          }
        } else {
          // Normal Mode: Use Supabase services
          console.log('📊 [NORMAL_MODE] Loading data from Supabase:', {
            userId: user.id,
            projectId
          });
          
          console.log('🔍 [NORMAL_MODE] Calling projectService.getProject with user validation...');
          const projectData = await projectService.getProject(projectId, user.id);
          
          console.log('📊 [NORMAL_MODE] getProject result:', {
            hasData: !!projectData,
            projectId: projectData?.id,
            projectTitle: projectData?.title,
            projectUserId: projectData?.user_id
          });
          
          if (!projectData) {
            console.error('❌ [NORMAL_MODE] Project not found:', {
              requestedProjectId: projectId,
              userId: user.id
            });
            setError('프로젝트를 찾을 수 없습니다. 권한이 없거나 삭제된 프로젝트일 수 있습니다.');
            return;
          }
          
          // 사용자 권한 검증
          if (projectData.user_id !== user.id) {
            console.error('❌ [NORMAL_MODE] Access denied - not project owner:', {
              projectId,
              projectOwner: projectData.user_id,
              requestingUser: user.id
            });
            setError('이 프로젝트에 접근할 권한이 없습니다.');
            return;
          }
          
          console.log('✅ [NORMAL_MODE] Project loaded successfully:', {
            projectId: projectData.id,
            title: projectData.title
          });
          setProject(projectData);

          console.log('📊 [NORMAL_MODE] Fetching documents for project:', {
            projectId,
            projectTitle: projectData.title
          });
          
          const documentsData = await documentService.getProjectDocuments(projectId);
          
          // documentsData가 올바른 배열인지 엄격히 검증
          if (!Array.isArray(documentsData)) {
            console.error('🚨 [DOCUMENTS_ERROR] documentsData is not an array:', {
              dataType: typeof documentsData,
              dataConstructor: documentsData?.constructor?.name,
              data: documentsData,
              projectId,
              isNull: documentsData === null,
              isUndefined: documentsData === undefined,
              hasDataProperty: documentsData && typeof documentsData === 'object' && 'data' in documentsData
            });
            
            // 혹시 wrapper 객체인지 확인
            if (documentsData && typeof documentsData === 'object' && 'data' in documentsData) {
              const wrappedData = (documentsData as any).data;
              if (Array.isArray(wrappedData)) {
                console.log('🔧 [DOCUMENTS_FIX] Found documents in wrapper object, using wrapped data');
                setDocuments(wrappedData);
                if (wrappedData.length > 0 && wrappedData[0]) {
                  setCurrentDocument(wrappedData[0]);
                  setContent(wrappedData[0].content || '');
                }
                return;
              }
            }
            
            // 복구 불가능한 경우 빈 배열로 초기화하여 fallback document 생성 유도
            setDocuments([]);
            setCurrentDocument(null);
            setContent('');
            return;
          }
          
          console.log('📊 [NORMAL_MODE] Documents fetched successfully:', {
            documentCount: documentsData.length,
            documents: documentsData.map(d => ({ id: d.id, title: d.title }))
          });
          
          // Set documents from data - ProjectSetupManager handles project initialization
          setDocuments(documentsData);
          
          if (documentsData && documentsData.length > 0) {
            // Chapter 타입을 우선적으로 선택 (사용자가 바로 글쓰기 할 수 있도록)
            const firstChapter = documentsData.find(doc => doc.document_type === 'chapter');
            const selectedDoc = firstChapter || documentsData[0];
            
            if (selectedDoc) {
              setCurrentDocument(selectedDoc);
              setContent(selectedDoc.content || '');
              console.log('✅ [NORMAL_MODE] Documents loaded successfully:', {
                documentCount: documentsData.length,
                selectedDocTitle: selectedDoc.title,
                selectedDocType: selectedDoc.document_type,
                preferredChapter: !!firstChapter
              });
            }
          } else {
            console.log('📊 [NORMAL_MODE] No documents found - ProjectSetupManager will handle initialization');
            setCurrentDocument(null);
            setContent('');
          }

          const charactersData = await characterService.getProjectCharacters(projectId);
          setCharacters(charactersData);
        }

      } catch (err) {
        const errorDetails = {
          error: err,
          errorMessage: (err as Error)?.message,
          errorStack: (err as Error)?.stack,
          userId: user.id,
          projectId,
          isTestMode,
          bypassAuth,
          timestamp: new Date().toISOString(),
          stackTrace: (err as Error)?.stack?.split('\n').slice(0, 5) // First 5 lines of stack
        };
        
        console.error('❌ [EDITOR_LOAD] Error loading project data:', errorDetails);
        
        // Log additional debugging info
        if ((err as Error)?.message?.includes('content')) {
          console.error('🔍 [DEBUG] Content-related error detected. This might be due to undefined document access.');
        }
        if ((err as Error)?.message?.includes('Cannot read properties of undefined')) {
          console.error('🔍 [DEBUG] Undefined property access detected. Check null safety in document handling.');
        }
        
        // Try graceful degradation
        try {
          console.log('🛡️ [GRACEFUL_DEGRADATION] Attempting fallback...');
          const fallbackResult = await GracefulDegradationService.handleServiceError(err as Error, 'database');
          if (fallbackResult.fallbackService) {
            console.log('🛡️ [GRACEFUL_DEGRADATION] Switched to fallback service:', fallbackResult);
            // TODO: Handle graceful degradation with memoized LocalStorageManager
            setIsTestMode(true);
            // For now, continue with the error since we can't change memoized value
          }
        } catch (fallbackError) {
          console.error('❌ [GRACEFUL_DEGRADATION] Fallback failed:', fallbackError);
        }
        
        setError('프로젝트 데이터를 불러오는 중 오류가 발생했습니다.');
      } finally {
        isLoadingProjectRef.current = false;
        setIsLoading(false);
      }
    };

    const isCancelled = { current: false };
    
    // Only load data once test mode is initialized (or if not in test mode)
    if (!bypassAuth || (bypassAuth && localStorageManager !== null)) {
      loadProjectData(isCancelled);
    }
    
    // Cleanup function to cancel ongoing operations
    return () => {
      isCancelled.current = true;
      console.log('🧹 [EDITOR_LOAD] Cleanup: cancelling ongoing operations');
    };
  }, [user, projectId, loading, isTestMode, bypassAuth]);
  
  // Tab state
  const [tabs, setTabs] = useState<Array<{
    id: string;
    title: string;
    documentId: string;
    content: string;
    isDirty: boolean;
  }>>([]);
  const [activeTabId, setActiveTabId] = useState<string | null>(null);

  // Update tabs when current document ID changes (not object reference)
  useEffect(() => {
    if (currentDocument) {
      const existingTab = tabs.find(tab => tab.documentId === currentDocument.id);
      
      if (!existingTab) {
        // Create new tab only for genuinely new documents
        const newTab = {
          id: `tab-${currentDocument.id}`,
          title: currentDocument.title,
          documentId: currentDocument.id,
          content: currentDocument.content || '',
          isDirty: false
        };
        
        console.log(`📂 [TAB_MANAGEMENT] Creating new tab for document: ${currentDocument.id} (${currentDocument.title})`);
        setTabs(prev => [...prev, newTab]);
        setActiveTabId(newTab.id);
      } else {
        // Switch to existing tab
        setActiveTabId(existingTab.id);
        setContent(existingTab.content);
      }
    }
  }, [currentDocument?.id]); // ✅ Only react to document ID changes, not object reference changes
  
  // Initialize completion detection and document reload logic
  useEffect(() => {
    // If no documents and loading is complete, wait for potential initialization and retry
    if (!currentDocument && documents.length === 0 && !isLoading && project) {
      console.log(`🔄 [DOCUMENT_RELOAD] No documents found after initial load, setting up retry timer for ${projectId}`);
      
      const retryDocumentLoad = async () => {
        try {
          console.log(`🔄 [DOCUMENT_RELOAD] Retrying document load for ${projectId}`);
          
          if (isTestMode && localStorageManager) {
            // Test mode reload
            const documentsData = await localStorageManager.getProjectDocuments(projectId);
            if (documentsData && documentsData.length > 0) {
              setDocuments(documentsData);
              const firstChapter = documentsData.find(doc => doc.document_type === 'chapter');
              const selectedDoc = firstChapter || documentsData[0];
              
              if (selectedDoc) {
                setCurrentDocument(selectedDoc);
                setContent(selectedDoc.content || '');
                console.log(`✅ [DOCUMENT_RELOAD] Documents reloaded successfully (test mode):`, {
                  count: documentsData.length,
                  selectedDoc: selectedDoc.title
                });
              }
            }
          } else {
            // Normal mode reload
            const documentsData = await documentService.getProjectDocuments(projectId);
            if (documentsData && documentsData.length > 0) {
              setDocuments(documentsData);
              const firstChapter = documentsData.find(doc => doc.document_type === 'chapter');
              const selectedDoc = firstChapter || documentsData[0];
              
              if (selectedDoc) {
                setCurrentDocument(selectedDoc);
                setContent(selectedDoc.content || '');
                console.log(`✅ [DOCUMENT_RELOAD] Documents reloaded successfully:`, {
                  count: documentsData.length,
                  selectedDoc: selectedDoc.title,
                  selectedType: selectedDoc.document_type
                });
              }
            }
          }
        } catch (error) {
          console.error('❌ [DOCUMENT_RELOAD] Failed to reload documents:', error);
        }
      };

      // Retry after 2 seconds to allow for initialization completion
      const retryTimer = setTimeout(retryDocumentLoad, 2000);
      
      return () => {
        clearTimeout(retryTimer);
      };
    }
  }, [currentDocument, documents.length, isLoading, project, projectId, isTestMode, localStorageManager]);
  
  // ProjectSetupManager handles document initialization - no fallback needed
  
  // Word count
  const wordCount = content.split(/\s+/).filter(Boolean).length;
  
  // Auto-save effect
  useEffect(() => {
    if (isDirty && currentDocument) {
      const timeout = setTimeout(async () => {
        try {
          console.log('💾 [AUTO_SAVE] Starting auto-save');
          setSaveStatus('saving');
          
          let updatedDocument = null;
          
          // 자동 저장 전 상태 로그
          console.log('🔍 [AUTO_SAVE_DEBUG] Pre-save state:', {
            documentId: currentDocument.id,
            documentTitle: currentDocument.title,
            contentLength: content.length,
            contentPreview: content.substring(0, 100) + (content.length > 100 ? '...' : ''),
            isTestMode,
            timestamp: new Date().toISOString()
          });

          if (isTestMode && localStorageManager) {
            // Test Mode: Use LocalStorageManager
            console.log('🧪 Test Mode: Auto-saving document to LocalStorageManager');
            updatedDocument = await localStorageManager.updateDocument(currentDocument.id, {
              content: content
            });
          } else {
            // Normal Mode: Use Supabase service
            console.log('📊 Normal Mode: Auto-saving document to Supabase');
            updatedDocument = await documentService.updateDocument(currentDocument.id, {
              content: content
            });
          }
          
          // 반환된 데이터 상세 검증
          console.log('🔍 [AUTO_SAVE_DEBUG] Post-save result:', {
            hasUpdatedDocument: !!updatedDocument,
            updatedDocumentType: typeof updatedDocument,
            updatedDocumentConstructor: updatedDocument?.constructor?.name,
            updatedDocumentKeys: updatedDocument && typeof updatedDocument === 'object' ? Object.keys(updatedDocument) : 'n/a',
            updatedDocumentId: updatedDocument?.id,
            updatedDocumentContent: updatedDocument?.content ? 
              updatedDocument.content.substring(0, 100) + (updatedDocument.content.length > 100 ? '...' : '') : 
              'no content',
            contentMatches: updatedDocument?.content === content,
            timestamp: new Date().toISOString()
          });
          
          if (updatedDocument) {
            // 실제 데이터가 있는지 검증
            if (updatedDocument.id && updatedDocument.id === currentDocument.id) {
              // Update tab content without changing currentDocument reference
              setTabs(prev => prev.map(tab => 
                tab.documentId === currentDocument.id 
                  ? { ...tab, content: content, isDirty: false }
                  : tab
              ));
              
              setSaveStatus('saved');
              setIsDirty(false);
              console.log('✅ [AUTO_SAVE] Auto-save completed successfully with validated data');
            } else {
              console.error('❌ [AUTO_SAVE_VALIDATION] Invalid updatedDocument - missing or mismatched ID:', {
                expectedId: currentDocument.id,
                actualId: updatedDocument.id,
                hasId: !!updatedDocument.id
              });
              setSaveStatus('error');
            }
          } else {
            console.warn('⚠️ [AUTO_SAVE] Auto-save returned null/undefined');
            setSaveStatus('error');
          }
        } catch (error) {
          console.error('❌ [AUTO_SAVE] Error saving document:', error);
          setSaveStatus('error');
        }
      }, 2000);
      
      return () => clearTimeout(timeout);
    }
  }, [content, isDirty, currentDocument, isTestMode]);
  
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
      setContent(tab.content || '');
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
    if (tabId === activeTabId && newTabs.length > 0 && newTabs[0]) {
      const newActiveTab = newTabs[0];
      setActiveTabId(newActiveTab.id);
      setContent(newActiveTab.content || '');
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
      let newDocument = null;
      
      if (isTestMode && localStorageManager) {
        // Test Mode: Use LocalStorageManager
        console.log('🧪 Test Mode: Creating document in LocalStorageManager');
        newDocument = await localStorageManager.createDocument({
          project_id: project.id,
          title: title,
          document_type: documentType,
          content: '',
          order_index: documents.length
        });
      } else {
        // Normal Mode: Use Supabase service
        console.log('📊 Normal Mode: Creating document in Supabase');
        newDocument = await documentService.createDocument({
          project_id: project.id,
          title: title,
          document_type: documentType,
          content: '',
          order_index: documents.length
        });
      }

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
      <TestModeContext.Provider value={{ isTestMode, localStorageManager }}>
        <div key={i18n.language} className={cn(
          "h-screen flex flex-col bg-gray-950",
          focusMode && "focus-mode"
        )}>
          {/* Test Mode Indicator */}
          {isTestMode && (
            <div className="bg-yellow-500 text-black text-center py-1 text-xs font-medium">
              🧪 테스트 모드 - 모든 데이터는 로컬에 저장됩니다
            </div>
          )}
          
          {/* Loading State - Skeleton UI to prevent CLS */}
        {isLoading && (
          <>
            {/* Header Skeleton */}
            <header className="border-b border-white/[0.08] bg-gray-950/50 backdrop-blur-xl">
              <div className="flex items-center justify-between px-4 py-2">
                <div className="flex items-center gap-4">
                  <div className="w-20 h-8 bg-gray-800 rounded animate-pulse"></div>
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 bg-gray-800 rounded animate-pulse"></div>
                    <div className="w-32 h-6 bg-gray-800 rounded animate-pulse"></div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-16 h-6 bg-gray-800 rounded animate-pulse"></div>
                  <div className="w-20 h-8 bg-gray-800 rounded animate-pulse"></div>
                  <div className="w-8 h-8 bg-gray-800 rounded animate-pulse"></div>
                </div>
              </div>
            </header>
            
            {/* Main Editor Skeleton */}
            <div className="flex-1 flex">
              {/* Left Panel Skeleton */}
              <div className="w-80 border-r border-white/[0.08] bg-gray-950/30 p-4 space-y-4">
                <div className="space-y-2">
                  <div className="w-24 h-4 bg-gray-800 rounded animate-pulse"></div>
                  <div className="w-full h-6 bg-gray-800 rounded animate-pulse"></div>
                </div>
                <div className="space-y-2">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="w-full h-8 bg-gray-800 rounded animate-pulse"></div>
                  ))}
                </div>
              </div>
              
              {/* Center Panel Skeleton */}
              <div className="flex-1 flex flex-col">
                {/* Tab Bar Skeleton */}
                <div className="border-b border-white/[0.08] p-2">
                  <div className="w-32 h-8 bg-gray-800 rounded animate-pulse"></div>
                </div>
                {/* Editor Content Skeleton */}
                <div className="flex-1 p-4 space-y-3">
                  {[...Array(10)].map((_, i) => (
                    <div key={i} className={`h-4 bg-gray-800 rounded animate-pulse ${
                      i % 3 === 0 ? 'w-3/4' : i % 3 === 1 ? 'w-full' : 'w-5/6'
                    }`}></div>
                  ))}
                </div>
              </div>
              
              {/* Right Panel Skeleton */}
              <div className="w-80 border-l border-white/[0.08] bg-gray-950/30 p-4 space-y-4">
                <div className="w-20 h-4 bg-gray-800 rounded animate-pulse"></div>
                <div className="space-y-2">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="w-full h-12 bg-gray-800 rounded animate-pulse"></div>
                  ))}
                </div>
              </div>
            </div>
            
            {/* Status Bar Skeleton */}
            <div className="border-t border-white/[0.08] bg-gray-950/50 px-4 py-2 flex justify-between items-center">
              <div className="flex items-center gap-4">
                <div className="w-24 h-4 bg-gray-800 rounded animate-pulse"></div>
                <div className="w-16 h-4 bg-gray-800 rounded animate-pulse"></div>
              </div>
              <div className="w-12 h-4 bg-gray-800 rounded animate-pulse"></div>
            </div>
          </>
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
            
            {/* Keyboard Shortcuts */}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowShortcutsHelp(true)}
              className="text-gray-400 hover:text-white px-3"
              title="Keyboard Shortcuts"
            >
              <Keyboard className="w-4 h-4" />
            </Button>
            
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
            projectId={projectId}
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
          documentTitle={currentDocument?.title || ''}
          wordCount={wordCount}
          saveStatus={saveStatus}
        />
      )}
      
      {/* Focus Mode Timer */}
      <FocusModeTimer
        isActive={focusMode}
        onEnd={handleFocusSessionEnd}
        userId={user?.id || ''}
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
          userId={user?.id || ''}
          projectId={projectId}
          onClose={() => setShowFocusStats(false)}
        />
      )}

      {/* Keyboard Shortcuts Help */}
      <KeyboardShortcutsHelp
        open={showShortcutsHelp}
        onOpenChange={setShowShortcutsHelp}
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
      </TestModeContext.Provider>
    </ProtectedRoute>
  );
}

// Export TestModeContext hook for child components to use
export function useTestMode() {
  return useContext(TestModeContext);
}
import type { Route } from "./+types/dashboard";
import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { ProtectedRoute } from "~/components/auth/ProtectedRoute";
import { useAuth } from "~/lib/auth-context";
import { useNotification } from "~/lib/notification-context";
import { projectService, realtimeService, serviceInfo } from "~/lib/database";
import type { Project } from "~/lib/database.types";
import { persistentLogger } from "~/lib/persistent-logger";
import { 
  Plus,
  Upload,
  BookOpen,
  Clock,
  MoreVertical,
  Settings,
  LogOut,
  User,
  HelpCircle,
  ChevronDown,
  FileText,
  Copy,
  Trash2,
  Edit3,
  Sparkles,
  ArrowRight,
  PenTool,
  BookMarked,
  AlignLeft,
  Grid3X3,
  List
} from "lucide-react";
import { Button } from "~/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { LanguageSelector } from "~/components/ui/language-selector";
import { ProjectTable } from "~/components/dashboard/ProjectTable";

export function meta({}: Route.MetaArgs): Route.Meta {
  return [
    { title: "Dashboard - SonnetryAI" },
    { name: "description", content: "Manage your writing projects" },
  ];
}

export async function loader({}: Route.LoaderArgs) {
  // Projects will be loaded client-side with authentication
  return {
    projects: []
  };
}

// Project Card Component
function ProjectCard({ project, onEdit, onDuplicate, onDelete }: {
  project: any;
  onEdit: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const formatRelativeTime = (date: Date) => {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(hours / 24);
    
    if (days > 0) {
      return t('common.daysAgo', { count: days });
    } else if (hours > 0) {
      return t('common.hoursAgo', { count: hours });
    } else {
      return t('common.justNow');
    }
  };

  const progressPercentage = project.target_word_count 
    ? (project.current_word_count / project.target_word_count) * 100 
    : 0;

  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className="project-card relative bg-white/[0.05] backdrop-blur-xl rounded-xl border border-white/[0.12] p-6 cursor-pointer hover:bg-white/[0.08] hover:border-purple-500/40 transition-all duration-300 hover:shadow-2xl hover:shadow-purple-500/15"
      onClick={() => navigate(`/editor/${project.id}`)}
    >

      {/* Project Info */}
      <h3 className="text-lg font-semibold text-white mb-1 truncate">
        {project.title}
      </h3>
      <p className="text-sm text-gray-300 mb-3">
        {project.genre}
      </p>

      {/* Stats */}
      <div className="flex justify-between text-sm text-gray-400 mb-3">
        <span>{(project.current_word_count || 0).toLocaleString()} {t('common.words')}</span>
        <span>{formatRelativeTime(new Date(project.updated_at))}</span>
      </div>

      {/* Progress Bar */}
      {project.target_word_count && (
        <div className="w-full h-1 bg-gray-700 rounded-full overflow-hidden">
          <motion.div 
            className="h-full bg-gradient-to-r from-purple-500 to-indigo-500"
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(progressPercentage, 100)}%` }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          />
        </div>
      )}

      {/* Action Menu */}
      <div
        className="absolute top-4 right-4"
        onClick={(e) => e.stopPropagation()}
      >
            <DropdownMenu open={dropdownOpen} onOpenChange={setDropdownOpen}>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 w-8 p-0 text-gray-300 hover:text-white hover:bg-white/10"
                >
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent 
                align="end" 
                className="bg-gray-900/95 backdrop-blur-lg border-gray-700"
                onInteractOutside={(e) => {
                  // Prevent closing when clicking inside the card
                  if (e.target instanceof Element && e.target.closest('.project-card')) {
                    e.preventDefault();
                  }
                }}>
                <DropdownMenuItem 
                  onClick={(e) => {
                    e.stopPropagation();
                    onEdit();
                    setDropdownOpen(false);
                  }} 
                  className="text-gray-200 hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <Edit3 className="mr-2 h-4 w-4" />
                  {t('common.edit')}
                </DropdownMenuItem>
                <DropdownMenuItem 
                  onClick={(e) => {
                    e.stopPropagation();
                    onDuplicate();
                    setDropdownOpen(false);
                  }} 
                  className="text-gray-200 hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <Copy className="mr-2 h-4 w-4" />
                  {t('common.duplicate')}
                </DropdownMenuItem>
                <DropdownMenuSeparator className="bg-gray-700" />
                <DropdownMenuItem 
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete();
                    setDropdownOpen(false);
                  }} 
                  className="text-red-400 hover:text-red-300 hover:bg-red-500/10 cursor-pointer"
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  {t('common.delete')}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
      </div>
    </motion.div>
  );
}

// Smart Import Card Component
function SmartImportCard() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className="relative bg-gradient-to-br from-purple-500/15 to-indigo-500/15 backdrop-blur-xl rounded-xl border border-purple-500/40 p-6 cursor-pointer hover:from-purple-500/20 hover:to-indigo-500/20 hover:border-purple-500/60 transition-all duration-300 hover:shadow-2xl hover:shadow-purple-500/25 overflow-hidden group"
      onClick={() => navigate('/import')}
    >
      {/* Animated Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-purple-500/5 to-indigo-500/5 animate-pulse" />
      
      {/* Floating Elements */}
      <motion.div
        animate={{
          y: [0, -10, 0],
          rotate: [0, 5, 0]
        }}
        transition={{
          duration: 6,
          repeat: Infinity,
          ease: "easeInOut"
        }}
        className="absolute top-4 right-4 text-4xl opacity-20"
      >
        📄
      </motion.div>
      <motion.div
        animate={{
          y: [0, -15, 0],
          rotate: [0, -5, 0]
        }}
        transition={{
          duration: 5,
          repeat: Infinity,
          ease: "easeInOut",
          delay: 1
        }}
        className="absolute bottom-4 left-4 text-4xl opacity-20"
      >
        📚
      </motion.div>

      {/* Content */}
      <div className="relative z-10 h-full flex flex-col items-center justify-center text-center">
        {/* Icon Transition */}
        <div className="mb-4 h-16 flex items-center justify-center">
          <motion.span
            className="text-5xl"
            animate={{
              scale: [1, 1.2, 1],
              rotate: [0, 360, 0]
            }}
            transition={{
              duration: 3,
              repeat: Infinity,
              ease: "easeInOut"
            }}
          >
            ✨
          </motion.span>
        </div>

        <h3 className="text-lg font-semibold text-white mb-2">
          {t('dashboard.importTitle')}
        </h3>
        <p className="text-sm text-gray-300 mb-6">
          {t('dashboard.importDescription')}
        </p>

        <Button className="btn-premium text-white group-hover:scale-105 transition-transform">
          {t('dashboard.startImport')}
          <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
      </div>
    </motion.div>
  );
}

// Empty State Component
function EmptyState({ onCreateProject }: { onCreateProject: () => void }) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="col-span-full flex flex-col items-center justify-center py-16"
    >
      <motion.div
        animate={{
          y: [0, -8, 0]  // 움직임 범위 줄임 (10px → 8px)
        }}
        transition={{
          duration: 6,     // 속도 느리게 (4초 → 6초)
          repeat: Infinity,
          ease: "easeInOut",
          repeatType: "reverse" // 더 부드러운 리버스 애니메이션
        }}
        style={{
          willChange: "transform", // GPU 가속 힌트
          transform: "translateZ(0)" // 3D 변환 강제로 하드웨어 가속
        }}
        className="text-6xl mb-6"
      >
        📝
      </motion.div>
      <h2 className="text-2xl font-bold text-white mb-2">
        {t('dashboard.emptyTitle')}
      </h2>
      <p className="text-gray-300 mb-8">
        {t('dashboard.emptyDescription')}
      </p>
      <div className="flex gap-4">
        <Button
          onClick={() => navigate('/import')}
          className="btn-premium text-white"
        >
          <Upload className="mr-2 h-4 w-4" />
          {t('dashboard.importProject')}
        </Button>
        <Button
          variant="outline"
          className="border-gray-500 text-white hover:text-white bg-gray-900 hover:bg-white/10 hover:border-gray-400 transition-all"
          onClick={onCreateProject}
        >
          <Plus className="mr-2 h-4 w-4" />
          {t('dashboard.newProject')}
        </Button>
      </div>
    </motion.div>
  );
}

export default function DashboardPage({ loaderData }: Route.ComponentProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, profile, signOut } = useAuth();
  const { showError, showSuccess } = useNotification();
  
  // Real project data state
  const [projects, setProjects] = useState<any[]>([]);
  const [isLoadingProjects, setIsLoadingProjects] = useState(true);
  const [projectsError, setProjectsError] = useState<string | null>(null);
  
  // Data adapter state
  const [adapterInfo, setAdapterInfo] = useState<{
    name: string;
    isOnline: boolean;
    supportsRealtime: boolean;
  } | null>(null);
  
  // View mode state
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [isMobile, setIsMobile] = useState(false);
  
  // 🛡️ React Strict Mode 중복 방지
  const isCreatingProjectRef = useRef(false);
  const createProjectAbortControllerRef = useRef<AbortController | null>(null);

  // Load view preference from localStorage
  useEffect(() => {
    const savedViewMode = localStorage.getItem('dashboard-view-mode');
    if (savedViewMode === 'cards' || savedViewMode === 'table') {
      setViewMode(savedViewMode);
    }
  }, []);

  // Save view preference to localStorage
  const handleViewModeChange = (mode: 'table' | 'cards') => {
    setViewMode(mode);
    localStorage.setItem('dashboard-view-mode', mode);
  };

  // Check for mobile viewport
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    
    return () => window.removeEventListener('resize', checkMobile);
  }, []);
  const [showNewProjectModal, setShowNewProjectModal] = useState(false);
  const [showEditProjectModal, setShowEditProjectModal] = useState(false);
  const [editingProject, setEditingProject] = useState<any>(null);
  const [newProject, setNewProject] = useState({
    title: '',
    genre: '',
    projectType: 'novel',
    description: ''
  });
  const [editProject, setEditProject] = useState({
    id: '',
    title: '',
    genre: '',
    projectType: 'novel',
    description: ''
  });

  // Global error handler for debugging
  useEffect(() => {
    const handleError = (event: ErrorEvent) => {
      persistentLogger.error('GLOBAL', '🚨 Global JavaScript Error', {
        message: event.message,
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno,
        error: event.error
      });
    };

    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      persistentLogger.error('GLOBAL', '🚨 Unhandled Promise Rejection', event.reason);
    };

    window.addEventListener('error', handleError);
    window.addEventListener('unhandledrejection', handleUnhandledRejection);

    return () => {
      window.removeEventListener('error', handleError);
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
    };
  }, []);

  // 🛡️ React Strict Mode 정리 및 중복 방지
  useEffect(() => {
    return () => {
      // 🛡️ 컴포넌트 언마운트 시 진행 중인 프로젝트 생성 취소
      if (isCreatingProjectRef.current && createProjectAbortControllerRef.current) {
        persistentLogger.warn('PROJECT_CREATE', '🔄 Aborting ongoing project creation due to component unmount');
        createProjectAbortControllerRef.current.abort();
        isCreatingProjectRef.current = false;
        createProjectAbortControllerRef.current = null;
      }
    };
  }, []);

  // 🛡️ 전역 페이지 새로고침 방지 보호막
  useEffect(() => {
    const preventRefresh = (e: BeforeUnloadEvent) => {
      if (showNewProjectModal || isCreatingProjectRef.current) {
        persistentLogger.warn('REFRESH', '🚨 Page refresh attempt blocked - project creation in progress');
        e.preventDefault();
        e.returnValue = '';
        return '';
      }
    };
    
    const preventFormSubmit = (e: Event) => {
      if (showNewProjectModal) {
        persistentLogger.warn('FORM', '🚨 Form submission attempt blocked');
        e.preventDefault();
        e.stopPropagation();
        return false;
      }
    };
    
    // 전역 이벤트 리스너 등록
    window.addEventListener('beforeunload', preventRefresh);
    document.addEventListener('submit', preventFormSubmit, true);
    
    return () => {
      window.removeEventListener('beforeunload', preventRefresh);
      document.removeEventListener('submit', preventFormSubmit, true);
    };
  }, [showNewProjectModal]);


  // Load projects when user is authenticated
  useEffect(() => {
    if (!user) {
      persistentLogger.info('AUTH', '⏸️ User not authenticated, skipping project load');
      return;
    }

    const loadProjects = async () => {
      const startTime = Date.now();
      
      try {
        setIsLoadingProjects(true);
        setProjectsError(null);
        
        persistentLogger.info('DASHBOARD', '🚀 Starting project loading process', {
          userId: user.id,
          userEmail: user.email,
          timestamp: new Date().toISOString()
        });
        
        // Wait for data service initialization to complete
        persistentLogger.info('SERVICE', '🔄 Starting data service initialization...');
        await serviceInfo.waitForInitialization();
        persistentLogger.info('SERVICE', '✅ Data service initialization completed');
        
        // Get current adapter info and update state
        const currentAdapterInfo = serviceInfo.getCurrentAdapter();
        persistentLogger.info('SERVICE', '🔍 Current adapter info', {
          name: currentAdapterInfo.name,
          isOnline: currentAdapterInfo.isOnline,
          supportsRealtime: currentAdapterInfo.supportsRealtime
        });
        setAdapterInfo(currentAdapterInfo);
        
        // Log environment variables (safely)
        persistentLogger.debug('ENV', '🔧 Environment check', {
          hasSupabaseUrl: !!import.meta.env.VITE_SUPABASE_URL,
          hasSupabaseKey: !!import.meta.env.VITE_SUPABASE_ANON_KEY,
          bypassAuth: import.meta.env.VITE_BYPASS_AUTH_FOR_TESTING
        });
        
        persistentLogger.info('PROJECTS', '📥 Fetching user projects...', { userId: user.id });
        const userProjects = await projectService.getUserProjects(user.id);
        
        persistentLogger.info('PROJECTS', '✅ Projects loaded successfully', {
          projectCount: userProjects.length,
          projects: userProjects.map(p => ({
            id: p.id,
            title: p.title,
            projectType: p.project_type,
            wordCount: p.current_word_count,
            updatedAt: p.updated_at
          })),
          loadTime: Date.now() - startTime + 'ms'
        });
        
        setProjects(userProjects);
      } catch (error) {
        const errorDetails = {
          message: error.message,
          stack: error.stack,
          userId: user?.id,
          userEmail: user?.email,
          adapterInfo: serviceInfo?.getCurrentAdapter?.(),
          loadTime: Date.now() - startTime + 'ms',
          errorType: error.constructor.name
        };
        
        persistentLogger.error('PROJECTS', '❌ Error loading projects', errorDetails);
        
        // More specific error messages based on error type
        let userMessage = '프로젝트를 불러오는 중 오류가 발생했습니다';
        if (error.message.includes('Network')) {
          userMessage = '네트워크 연결 오류가 발생했습니다. 인터넷 연결을 확인해주세요.';
        } else if (error.message.includes('authentication') || error.message.includes('auth')) {
          userMessage = '인증 오류가 발생했습니다. 다시 로그인해주세요.';
        } else if (error.message.includes('database') || error.message.includes('supabase')) {
          userMessage = '데이터베이스 연결 오류가 발생했습니다. 잠시 후 다시 시도해주세요.';
        }
        
        setProjectsError(`${userMessage}: ${error.message}`);
      } finally {
        setIsLoadingProjects(false);
        persistentLogger.debug('PROJECTS', '🏁 Project loading completed', {
          duration: Date.now() - startTime + 'ms'
        });
      }
    };

    loadProjects();

    // Set up real-time subscription for project updates with incremental updates
    const subscription = realtimeService.subscribeToUserProjects(user.id, (payload) => {
      console.log('Real-time project update:', payload);
      
      try {
        // Handle different types of real-time events (Supabase uses 'event' field)
        const eventType = payload.event || payload.eventType;
        
        if (eventType === 'INSERT' && payload.new) {
          // New project added - prepend to list (most recent first)
          setProjects(prev => [payload.new, ...prev]);
        } else if (eventType === 'UPDATE' && payload.new) {
          // Project updated - replace existing project and maintain order
          setProjects(prev => {
            const updated = prev.map(p => p.id === payload.new.id ? payload.new : p);
            // Sort by updated_at to ensure proper ordering
            return updated.sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());
          });
        } else if (eventType === 'DELETE' && payload.old) {
          // Project deleted - remove from list
          setProjects(prev => 
            prev.filter(p => p.id !== payload.old.id)
          );
        } else {
          // Fallback to full reload for unknown events
          console.warn('Unknown real-time event, falling back to full reload:', payload);
          loadProjects();
        }
      } catch (error) {
        console.error('Error processing real-time update:', error);
        // Fallback to full reload on error
        loadProjects();
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [user?.id]);

  // Helper function to map UI values to database enum values
  const mapProjectTypeToDb = (uiType: string): string => {
    const mapping: Record<string, string> = {
      'novel': 'novel',
      'shortStory': 'short_story',
      'serialNovel': 'serial',
      'screenplay': 'screenplay',
      'poetry': 'poetry'
    };
    return mapping[uiType] || uiType;
  };

  const mapGenreToDb = (uiGenre: string): string => {
    const mapping: Record<string, string> = {
      'fantasy': 'fantasy',
      'romance': 'romance',
      'action': 'action',
      'adventure': 'adventure',
      'mystery': 'mystery',
      'thriller': 'thriller',
      'scifi': 'sci_fi',
      'horror': 'horror',
      'comedy': 'comedy',
      'drama': 'drama',
      'sliceOfLife': 'slice_of_life',
      'historical': 'historical',
      'contemporary': 'contemporary',
      'youngAdult': 'young_adult',
      'isekai': 'other', // isekai maps to other since it's not in the enum
      'xianxia': 'other', // xianxia maps to other since it's not in the enum
      'literary': 'literary',
      'other': 'other'
    };
    return mapping[uiGenre] || 'other';
  };

  const handleCreateProject = async () => {
    const startTime = Date.now();
    
    // 🛡️ React Strict Mode 중복 생성 방지
    if (isCreatingProjectRef.current) {
      persistentLogger.warn('PROJECT_CREATE', '🚫 Duplicate project creation blocked (already in progress)');
      return;
    }
    
    // 🛡️ 생성 시작 마킹 및 AbortController 설정
    isCreatingProjectRef.current = true;
    createProjectAbortControllerRef.current = new AbortController();
    
    // 테스트 모드에서 user가 없으면 임시 user 생성
    const bypassAuth = import.meta.env.VITE_BYPASS_AUTH_FOR_TESTING === 'true';
    let effectiveUser = user;
    
    persistentLogger.info('PROJECT_CREATE', '🚀 Starting project creation process', {
      title: newProject.title,
      projectType: newProject.projectType,
      genre: newProject.genre,
      hasUser: !!user,
      bypassAuth,
      timestamp: new Date().toISOString(),
      isDuplicateProtected: true
    });
    
    if (!user) {
      if (bypassAuth) {
        persistentLogger.warn('PROJECT_CREATE', '🧪 Using test mode - creating temporary user');
        effectiveUser = {
          id: 'test-user-id',
          email: 'test@example.com',
          aud: 'authenticated',
          role: 'authenticated',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          user_metadata: {},
          app_metadata: {}
        };
      } else {
        persistentLogger.error('PROJECT_CREATE', '❌ No user found for project creation');
        showError('사용자 인증이 필요합니다. 다시 로그인해주세요.');
        return;
      }
    }

    try {
      persistentLogger.info('PROJECT_CREATE', '📝 Preparing project data', {
        effectiveUserId: effectiveUser.id,
        projectData: {
          title: newProject.title,
          description: newProject.description,
          projectType: newProject.projectType,
          genre: newProject.genre
        }
      });
      
      const projectData = {
        title: newProject.title,
        description: newProject.description,
        project_type: mapProjectTypeToDb(newProject.projectType),
        genre: mapGenreToDb(newProject.genre)
        // No default target - writers set their own goals if needed
      };

      let createdProject;
      if (bypassAuth) {
        // 테스트 모드: 로컬 임시 프로젝트 생성 (UUID 형식 사용)
        createdProject = {
          id: crypto.randomUUID(),
          user_id: effectiveUser.id,
          title: projectData.title,
          description: projectData.description,
          project_type: projectData.project_type,
          genre: projectData.genre,
          current_word_count: 0,
          target_word_count: projectData.target_word_count,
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
          metadata: {}
        };
        console.log('🧪 [TEST_MODE] Created temporary project:', createdProject.id);
      } else {
        createdProject = await projectService.createProject(effectiveUser.id, projectData);
      }
      
      // 클라이언트 사이드 검증
      if (createdProject) {
        // 배열 응답 처리
        let validatedProject = createdProject;
        if (Array.isArray(createdProject)) {
          console.warn('🔧 Array response detected, using first element');
          validatedProject = createdProject[0];
          if (!validatedProject) {
            showError('프로젝트 생성에 실패했습니다 (빈 배열 응답)');
            return;
          }
        }

        // 🔧 강화된 ID 검증 (critical error check)
        if (validatedProject.id === effectiveUser.id) {
          console.error('🚨 [CRITICAL] Project ID equals User ID!', {
            projectId: validatedProject.id,
            userId: effectiveUser.id
          });
          showError('프로젝트 생성 중 데이터베이스 오류가 발생했습니다. 페이지를 새로고침한 후 다시 시도해주세요.');
          return;
        }

        // 🔧 UUID 형식 검증
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
        if (!uuidRegex.test(validatedProject.id)) {
          console.error('🚨 [INVALID_UUID] Project ID is not a valid UUID:', validatedProject.id);
          showError('프로젝트 생성 중 데이터 형식 오류가 발생했습니다. 다시 시도해주세요.');
          return;
        }

        // 필수 필드 검증
        if (!validatedProject.id || !validatedProject.title || !validatedProject.user_id) {
          console.error('Project missing required fields:', {
            hasId: !!validatedProject.id,
            hasTitle: !!validatedProject.title,
            hasUserId: !!validatedProject.user_id
          });
          showError('프로젝트 생성에 실패했습니다 (필수 필드 누락)');
          return;
        }

        // Add to local state for immediate UI update
        setProjects(prev => [validatedProject, ...prev]);
        setShowNewProjectModal(false);
        
        // Reset form
        setNewProject({
          title: '',
          genre: '',
          projectType: 'novel',
          description: ''
        });

        if (process.env.NODE_ENV === 'development') {
          persistentLogger.info('PROJECT_CREATE', '✅ Project created successfully!');
        }

        // 📝 에디터로 자동 이동 - 글쓰기 SaaS의 핵심 워크플로우
        navigate(`/editor/${validatedProject.id}`);
      } else {
        console.error('Project creation returned null/undefined');
        showError('프로젝트가 생성되지 않았습니다. 다시 시도해주세요.');
      }
    } catch (error) {
      console.error('Error creating project:', error.message);
      
      // 🔧 구체적인 오류 메시지 제공
      let errorMessage = t('dashboard.errors.createProject');
      
      if (error.message.includes('Database configuration error')) {
        errorMessage = '데이터베이스 설정 오류가 발생했습니다. 잠시 후 다시 시도해주세요.';
      } else if (error.message.includes('Unable to create project with unique ID')) {
        errorMessage = '고유 프로젝트 ID 생성에 실패했습니다. 페이지를 새로고침한 후 다시 시도해주세요.';
      } else if (error.message.includes('Failed to create project')) {
        errorMessage = '프로젝트 생성 중 오류가 발생했습니다. 네트워크 연결을 확인하고 다시 시도해주세요.';
      } else if (error.message.includes('Invalid project ID format')) {
        errorMessage = '프로젝트 데이터 형식 오류가 발생했습니다. 다시 시도해주세요.';
      } else if (error.message.includes('Critical database integrity issue')) {
        errorMessage = '데이터베이스 무결성 오류가 발생했습니다. 관리자에게 문의해주세요.';
      } else {
        errorMessage = errorMessage + ': ' + error.message;
      }
      
      showError(errorMessage);
      
      if (process.env.NODE_ENV === 'development') {
        persistentLogger.error('PROJECT_CREATE', 'Error creating project', { error: error.message });
      }
    } finally {
      // 🛡️ 중복 방지 상태 초기화 (성공/실패 상관없이)
      isCreatingProjectRef.current = false;
      createProjectAbortControllerRef.current = null;
      
      persistentLogger.debug('PROJECT_CREATE', '🔓 Project creation lock released', {
        duration: Date.now() - startTime + 'ms'
      });
    }
  };

  const handleEditProject = (project: any) => {
    setEditingProject(project);
    setEditProject({
      id: project.id,
      title: project.title,
      genre: project.genre || '',
      projectType: project.project_type || 'novel',
      description: project.description || ''
    });
    setShowEditProjectModal(true);
  };

  const handleSaveProject = async () => {
    if (!editProject.id) return;

    try {
      const updateData = {
        title: editProject.title,
        description: editProject.description,
        project_type: editProject.projectType as any,
        genre: editProject.genre as any
      };

      const updatedProject = await projectService.updateProject(editProject.id, updateData);
      
      if (updatedProject) {
        // Update local state for immediate UI update
        setProjects(prev => 
          prev.map(p => p.id === editProject.id ? updatedProject : p)
        );
        setShowEditProjectModal(false);
      }
    } catch (error) {
      console.error('Error updating project:', error);
      showError(t('dashboard.errors.updateProject'));
    }
  };

  const handleDeleteProject = async (project: any) => {
    if (!confirm(`"${project.title}" 프로젝트를 정말 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.`)) {
      return;
    }

    try {
      await projectService.deleteProject(project.id);
      
      // Remove from local state for immediate UI update
      setProjects(prev => prev.filter(p => p.id !== project.id));
      showSuccess(t('dashboard.success.deleteProject'));
    } catch (error) {
      console.error('Error deleting project:', error);
      showError(t('dashboard.errors.deleteProject'));
    }
  };

  const handleDuplicateProject = async (project: any) => {
    if (!user) return;

    try {
      const duplicateData = {
        title: `${project.title} (복사본)`,
        description: project.description,
        project_type: project.project_type,
        genre: project.genre,
        target_word_count: project.target_word_count
      };

      const duplicatedProject = await projectService.createProject(user.id, duplicateData);
      
      if (duplicatedProject) {
        // Add to local state for immediate UI update
        setProjects(prev => [duplicatedProject, ...prev]);
      }
    } catch (error) {
      console.error('Error duplicating project:', error);
      showError(t('dashboard.errors.duplicateProject'));
    }
  };

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-gray-950 to-slate-900">
      {/* Navigation Header */}
      <header className="border-b border-white/[0.08] bg-gray-950/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="flex items-center justify-between py-4">
            {/* Logo */}
            <div className="flex items-center gap-8">
              <Link to="/" className="flex items-center space-x-2">
                <motion.div
                  whileHover={{ rotate: 360 }}
                  transition={{ duration: 0.5 }}
                >
                  <FileText className="h-8 w-8 text-purple-400" />
                </motion.div>
                <span className="text-xl font-bold gradient-text-premium">
                  SonnetryAI
                </span>
              </Link>
              <nav className="hidden md:flex items-center gap-6">
                <Link to="/dashboard" className="text-white font-medium">
                  {t('common.dashboard')}
                </Link>
              </nav>
            </div>

            {/* Right Actions */}
            <div className="flex items-center gap-4">
              {/* Data Adapter Status */}
              {adapterInfo && (
                <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                  adapterInfo.isOnline 
                    ? 'bg-green-500/15 text-green-400 border border-green-500/30' 
                    : 'bg-yellow-500/15 text-yellow-400 border border-yellow-500/30'
                }`}>
                  <div className={`w-2 h-2 rounded-full ${
                    adapterInfo.isOnline ? 'bg-green-400' : 'bg-yellow-400'
                  } animate-pulse`} />
                  <span>
                    {adapterInfo.isOnline ? t('common.online') : t('common.offline')}
                  </span>
                  {adapterInfo.supportsRealtime && (
                    <span className="text-xs opacity-60">• RT</span>
                  )}
                </div>
              )}
              
              <LanguageSelector />
              
              {/* Help */}
              <Button
                variant="ghost"
                size="sm"
                className="text-white hover:text-white hover:bg-white/10"
                onClick={() => navigate('/help')}
              >
                <HelpCircle className="h-5 w-5" />
              </Button>

              {/* Settings */}
              <Button
                variant="ghost"
                size="sm"
                className="text-white hover:text-white hover:bg-white/10"
                onClick={() => navigate('/settings')}
              >
                <Settings className="h-5 w-5" />
              </Button>

              {/* Profile Dropdown */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    className="flex items-center gap-2 text-white hover:text-white hover:bg-white/10"
                  >
                    <div className="h-8 w-8 rounded-full bg-gradient-to-br from-purple-500 to-indigo-500 flex items-center justify-center">
                      <User className="h-4 w-4 text-white" />
                    </div>
                    <ChevronDown className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="bg-gray-900/95 backdrop-blur-lg border-gray-700 w-48">
                  <DropdownMenuLabel className="text-white">
                    <div className="flex flex-col">
                      <span className="font-medium">{profile?.full_name || user?.email?.split('@')[0] || '사용자'}</span>
                      <span className="text-xs text-gray-400 font-normal">{user?.email}</span>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator className="bg-gray-700" />
                  <DropdownMenuItem 
                    onClick={() => navigate('/profile')}
                    className="text-white hover:text-white hover:bg-white/10 cursor-pointer"
                  >
                    <User className="mr-2 h-4 w-4" />
                    {t('common.profile')}
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    onClick={() => navigate('/settings')}
                    className="text-white hover:text-white hover:bg-white/10 cursor-pointer"
                  >
                    <Settings className="mr-2 h-4 w-4" />
                    {t('common.settings')}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="bg-gray-700" />
                  <DropdownMenuItem 
                    onClick={async () => {
                      await signOut();
                      navigate('/login');
                    }}
                    className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    {t('common.logout')}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-6 lg:px-8 py-8">
        {/* Dashboard Header */}
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold text-white">
            {t('dashboard.myProjects')} 
            {projects.length > 0 && (
              <span className="text-gray-300 ml-2">({projects.length})</span>
            )}
          </h1>
          <div className="flex items-center gap-4">
            {/* View Mode Toggle - Hidden on mobile */}
            {projects.length > 0 && !isMobile && (
              <div className="flex items-center bg-white/[0.05] rounded-lg p-1 border border-white/[0.08]">
                <Button
                  variant={viewMode === 'table' ? 'secondary' : 'ghost'}
                  size="sm"
                  className={`px-3 h-8 ${viewMode === 'table' 
                    ? 'bg-purple-500/20 text-purple-300 hover:bg-purple-500/30' 
                    : 'text-gray-400 hover:text-white hover:bg-white/10'
                  }`}
                  onClick={() => handleViewModeChange('table')}
                >
                  <List className="w-4 h-4" />
                  <span className="ml-1 text-xs hidden sm:inline">{t('dashboard.viewMode.table')}</span>
                </Button>
                <Button
                  variant={viewMode === 'cards' ? 'secondary' : 'ghost'}
                  size="sm"
                  className={`px-3 h-8 ${viewMode === 'cards' 
                    ? 'bg-purple-500/20 text-purple-300 hover:bg-purple-500/30' 
                    : 'text-gray-400 hover:text-white hover:bg-white/10'
                  }`}
                  onClick={() => handleViewModeChange('cards')}
                >
                  <Grid3X3 className="w-4 h-4" />
                  <span className="ml-1 text-xs hidden sm:inline">{t('dashboard.viewMode.cards')}</span>
                </Button>
              </div>
            )}
            
            <Button
              onClick={() => setShowNewProjectModal(true)}
              variant="outline"
              className="border-gray-500 text-white hover:text-white bg-gray-900 hover:bg-white/10 hover:border-gray-400 transition-all"
            >
              <Plus className="mr-2 h-4 w-4" />
              {t('dashboard.newProject')}
            </Button>
            <Button
              onClick={() => navigate('/import')}
              className="btn-premium text-white"
            >
              <Upload className="mr-2 h-4 w-4" />
              {t('dashboard.import')}
            </Button>
          </div>
        </div>

        {/* Projects Display */}
        {isLoadingProjects ? (
          // Loading skeleton
          <div className="bg-white/[0.02] backdrop-blur-xl rounded-xl border border-white/[0.08] p-8">
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex items-center justify-between animate-pulse">
                  <div className="flex items-center space-x-4 flex-1">
                    <div className="h-4 bg-gray-700 rounded w-1/4"></div>
                    <div className="h-4 bg-gray-700 rounded w-20"></div>
                    <div className="h-4 bg-gray-700 rounded w-16"></div>
                    <div className="h-4 bg-gray-700 rounded w-32"></div>
                  </div>
                  <div className="h-4 bg-gray-700 rounded w-20"></div>
                </div>
              ))}
            </div>
          </div>
        ) : projectsError ? (
          // Error state
          <div className="text-center py-12">
            <div className="text-red-400 mb-4">
              <svg className="h-12 w-12 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 18.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            </div>
            <p className="text-white mb-2">프로젝트를 불러올 수 없습니다</p>
            <p className="text-gray-400 text-sm mb-4">{projectsError}</p>
            <Button 
              onClick={() => window.location.reload()} 
              variant="outline"
              className="btn-outline-premium"
            >
              다시 시도
            </Button>
          </div>
        ) : projects.length === 0 ? (
          <EmptyState onCreateProject={() => setShowNewProjectModal(true)} />
        ) : (
          <div className="space-y-6">
            {/* Mobile always uses cards, desktop uses selected view */}
            {isMobile || viewMode === 'cards' ? (
              // Cards view (mobile default or user choice)
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {projects.map((project) => (
                  <ProjectCard
                    key={project.id}
                    project={project}
                    onEdit={() => handleEditProject(project)}
                    onDuplicate={() => handleDuplicateProject(project)}
                    onDelete={() => handleDeleteProject(project)}
                  />
                ))}
                <SmartImportCard key="smart-import" />
              </div>
            ) : (
              // Table view (desktop only)
              <>
                <ProjectTable
                  projects={projects}
                  onEdit={handleEditProject}
                  onDuplicate={handleDuplicateProject}
                  onDelete={handleDeleteProject}
                />
                
                {/* Smart Import Card - Below table */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  <SmartImportCard />
                </div>
              </>
            )}
          </div>
        )}
      </main>

      {/* New Project Modal */}
      <Dialog 
        open={showNewProjectModal} 
        onOpenChange={setShowNewProjectModal}
      >
        <DialogContent className="bg-gray-900/95 backdrop-blur-lg border-gray-700 text-white max-w-2xl">
          <div>
            <DialogHeader>
              <DialogTitle className="text-2xl">{t('dashboard.createNewProject')}</DialogTitle>
              <DialogDescription className="text-gray-300">
                {t('dashboard.createProjectDescription')}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-6 py-4">
            {/* Project Title */}
            <div>
              <Label htmlFor="title" className="text-gray-300 mb-2 block">
                {t('dashboard.projectTitle')}
              </Label>
              <Input
                id="title"
                value={newProject.title}
                onChange={(e) => {
                  setNewProject({ ...newProject, title: e.target.value });
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    if (newProject.title && newProject.title.trim()) {
                      handleCreateProject();
                    }
                  }
                }}
                placeholder={t('dashboard.projectTitlePlaceholder')}
                className="bg-white/[0.03] border-white/[0.08] text-white placeholder:text-gray-500 h-11"
                autoFocus
              />
            </div>

            {/* Project Type and Genre Row */}
            <div className="grid grid-cols-2 gap-4">
              {/* Project Type */}
              <div>
                <Label htmlFor="projectType" className="text-gray-300 mb-2 flex items-center gap-2">
                  <PenTool className="w-4 h-4 text-purple-400" />
                  {t('dashboard.projectType')}
                </Label>
                <Select
                  value={newProject.projectType}
                  onValueChange={(value) => setNewProject({ ...newProject, projectType: value })}
                >
                  <SelectTrigger className="bg-white/[0.03] border-white/[0.08] text-white h-11">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="novel">{t('projectTypes.novel')}</SelectItem>
                    <SelectItem value="shortStory">{t('projectTypes.shortStory')}</SelectItem>
                    <SelectItem value="serialNovel">{t('projectTypes.serialNovel')}</SelectItem>
                    <SelectItem value="screenplay">{t('projectTypes.screenplay')}</SelectItem>
                    <SelectItem value="poetry">{t('projectTypes.poetry')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Genre */}
              <div>
                <Label htmlFor="genre" className="text-gray-300 mb-2 flex items-center gap-2">
                  <BookMarked className="w-4 h-4 text-purple-400" />
                  {t('dashboard.genre')}
                </Label>
                <Select
                  value={newProject.genre}
                  onValueChange={(value) => setNewProject({ ...newProject, genre: value })}
                >
                  <SelectTrigger className="bg-white/[0.03] border-white/[0.08] text-white h-11">
                    <SelectValue placeholder={t('dashboard.selectGenre')} />
                  </SelectTrigger>
                  <SelectContent className="max-h-[300px]">
                    <SelectItem value="fantasy">{t('genres.fantasy')}</SelectItem>
                    <SelectItem value="romance">{t('genres.romance')}</SelectItem>
                    <SelectItem value="action">{t('genres.action')}</SelectItem>
                    <SelectItem value="adventure">{t('genres.adventure')}</SelectItem>
                    <SelectItem value="mystery">{t('genres.mystery')}</SelectItem>
                    <SelectItem value="thriller">{t('genres.thriller')}</SelectItem>
                    <SelectItem value="scifi">{t('genres.scifi')}</SelectItem>
                    <SelectItem value="horror">{t('genres.horror')}</SelectItem>
                    <SelectItem value="comedy">{t('genres.comedy')}</SelectItem>
                    <SelectItem value="drama">{t('genres.drama')}</SelectItem>
                    <SelectItem value="sliceOfLife">{t('genres.sliceOfLife')}</SelectItem>
                    <SelectItem value="historical">{t('genres.historical')}</SelectItem>
                    <SelectItem value="isekai">{t('genres.isekai')}</SelectItem>
                    <SelectItem value="xianxia">{t('genres.xianxia')}</SelectItem>
                    <SelectItem value="literary">{t('genres.literary')}</SelectItem>
                    <SelectItem value="other">{t('genres.other')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Description (Optional) */}
            <div>
              <Label htmlFor="description" className="text-gray-300 mb-2 flex items-center gap-2">
                <AlignLeft className="w-4 h-4 text-purple-400" />
                {t('dashboard.projectDescription')} <span className="text-gray-500 text-sm font-normal">{t('common.optional')}</span>
              </Label>
              <textarea
                id="description"
                value={newProject.description}
                onChange={(e) => setNewProject({ ...newProject, description: e.target.value })}
                placeholder={t('dashboard.projectDescriptionPlaceholder')}
                className="w-full bg-white/[0.03] border border-white/[0.08] text-white placeholder:text-gray-500 rounded-md px-3 py-2 h-24 resize-none focus:outline-none focus:ring-2 focus:ring-purple-500/30 focus:border-purple-500/50"
              />
            </div>
          </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowNewProjectModal(false)}
                className="border-gray-500 text-white hover:text-white hover:bg-white/10 hover:border-gray-400 transition-all"
              >
                {t('common.cancel')}
              </Button>
              <div
                className={`btn-premium text-white cursor-pointer select-none inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring h-9 px-4 py-2 ${
                  !newProject.title || !newProject.title.trim() 
                    ? 'opacity-50 cursor-not-allowed' 
                    : 'hover:bg-primary/90'
                }`}
                onClick={(e) => {
                  // 비활성화 상태에서는 아무것도 하지 않음
                  if (!newProject.title || !newProject.title.trim()) {
                    return;
                  }
                  
                  e.preventDefault();
                  e.stopPropagation();
                  
                  // 즉시 실행
                  handleCreateProject();
                }}
              >
                {t('common.create')}
              </div>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Project Modal */}
      <Dialog open={showEditProjectModal} onOpenChange={setShowEditProjectModal}>
        <DialogContent className="bg-gray-900/95 backdrop-blur-lg border-gray-700 text-white max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-2xl">{t('dashboard.editProject')}</DialogTitle>
            <DialogDescription className="text-gray-300">
              {t('dashboard.editProjectDescription')}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-6 py-4">
            {/* Project Title */}
            <div>
              <Label htmlFor="edit-title" className="text-gray-300 mb-2 block">
                {t('dashboard.projectTitle')}
              </Label>
              <Input
                id="edit-title"
                value={editProject.title}
                onChange={(e) => setEditProject({ ...editProject, title: e.target.value })}
                placeholder={t('dashboard.projectTitlePlaceholder')}
                className="bg-white/[0.03] border-white/[0.08] text-white placeholder:text-gray-500 h-11"
                autoFocus
              />
            </div>

            {/* Project Type and Genre Row */}
            <div className="grid grid-cols-2 gap-4">
              {/* Project Type */}
              <div>
                <Label htmlFor="edit-projectType" className="text-gray-300 mb-2 flex items-center gap-2">
                  <PenTool className="w-4 h-4 text-purple-400" />
                  {t('dashboard.projectType')}
                </Label>
                <Select
                  value={editProject.projectType}
                  onValueChange={(value) => setEditProject({ ...editProject, projectType: value })}
                >
                  <SelectTrigger className="bg-white/[0.03] border-white/[0.08] text-white h-11">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="novel">{t('projectTypes.novel')}</SelectItem>
                    <SelectItem value="shortStory">{t('projectTypes.shortStory')}</SelectItem>
                    <SelectItem value="serialNovel">{t('projectTypes.serialNovel')}</SelectItem>
                    <SelectItem value="screenplay">{t('projectTypes.screenplay')}</SelectItem>
                    <SelectItem value="poetry">{t('projectTypes.poetry')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Genre */}
              <div>
                <Label htmlFor="edit-genre" className="text-gray-300 mb-2 flex items-center gap-2">
                  <BookMarked className="w-4 h-4 text-purple-400" />
                  {t('dashboard.genre')}
                </Label>
                <Select
                  value={editProject.genre}
                  onValueChange={(value) => setEditProject({ ...editProject, genre: value })}
                >
                  <SelectTrigger className="bg-white/[0.03] border-white/[0.08] text-white h-11">
                    <SelectValue placeholder={t('dashboard.selectGenre')} />
                  </SelectTrigger>
                  <SelectContent className="max-h-[300px]">
                    <SelectItem value="fantasy">{t('genres.fantasy')}</SelectItem>
                    <SelectItem value="romance">{t('genres.romance')}</SelectItem>
                    <SelectItem value="action">{t('genres.action')}</SelectItem>
                    <SelectItem value="adventure">{t('genres.adventure')}</SelectItem>
                    <SelectItem value="mystery">{t('genres.mystery')}</SelectItem>
                    <SelectItem value="thriller">{t('genres.thriller')}</SelectItem>
                    <SelectItem value="scifi">{t('genres.scifi')}</SelectItem>
                    <SelectItem value="horror">{t('genres.horror')}</SelectItem>
                    <SelectItem value="comedy">{t('genres.comedy')}</SelectItem>
                    <SelectItem value="drama">{t('genres.drama')}</SelectItem>
                    <SelectItem value="sliceOfLife">{t('genres.sliceOfLife')}</SelectItem>
                    <SelectItem value="historical">{t('genres.historical')}</SelectItem>
                    <SelectItem value="isekai">{t('genres.isekai')}</SelectItem>
                    <SelectItem value="xianxia">{t('genres.xianxia')}</SelectItem>
                    <SelectItem value="literary">{t('genres.literary')}</SelectItem>
                    <SelectItem value="other">{t('genres.other')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Description (Optional) */}
            <div>
              <Label htmlFor="edit-description" className="text-gray-300 mb-2 flex items-center gap-2">
                <AlignLeft className="w-4 h-4 text-purple-400" />
                {t('dashboard.projectDescription')} <span className="text-gray-500 text-sm font-normal">{t('common.optional')}</span>
              </Label>
              <textarea
                id="edit-description"
                value={editProject.description}
                onChange={(e) => setEditProject({ ...editProject, description: e.target.value })}
                placeholder={t('dashboard.projectDescriptionPlaceholder')}
                className="w-full bg-white/[0.03] border border-white/[0.08] text-white placeholder:text-gray-500 rounded-md px-3 py-2 h-24 resize-none focus:outline-none focus:ring-2 focus:ring-purple-500/30 focus:border-purple-500/50"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setShowEditProjectModal(false);
              }}
              className="border-gray-500 text-white hover:text-white hover:bg-white/10 hover:border-gray-400 transition-all"
            >
              {t('common.cancel')}
            </Button>
            <Button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                handleSaveProject();
              }}
              className="btn-premium text-white"
              disabled={!editProject.title}
            >
              {t('common.save')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Debug Panel for Development */}
      {process.env.NODE_ENV === 'development' && (
        <div className="fixed bottom-4 right-4 bg-black/90 text-white p-4 rounded-lg text-xs max-w-md max-h-48 overflow-auto z-50">
          <div className="flex items-center justify-between mb-2">
            <span className="font-bold">🔍 Debug Logs</span>
            <div className="flex gap-1">
              <button 
                onClick={() => {
                  const logs = (window as any).debugLogs?.export?.() || 'No logs available';
                  navigator.clipboard.writeText(logs);
                  alert('Debug logs copied to clipboard!');
                }}
                className="bg-purple-600 hover:bg-purple-700 px-2 py-1 rounded text-xs"
              >
                Copy
              </button>
              <button 
                onClick={() => {
                  const logs = (window as any).debugLogs?.export?.() || 'No logs available';
                  const blob = new Blob([logs], { type: 'text/plain' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `sonnetry-debug-${new Date().toISOString().slice(0, 19).replace(/[:.]/g, '-')}.txt`;
                  a.click();
                  URL.revokeObjectURL(url);
                  alert('Debug logs downloaded!');
                }}
                className="bg-green-600 hover:bg-green-700 px-2 py-1 rounded text-xs"
              >
                Download
              </button>
            </div>
          </div>
          <div id="debug-log-display" className="space-y-1 max-h-32 overflow-y-auto">
            {/* 로그가 여기에 실시간으로 표시됩니다 */}
          </div>
        </div>
      )}
      </div>
    </ProtectedRoute>
  );
}
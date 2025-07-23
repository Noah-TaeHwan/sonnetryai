import type { Route } from "./+types/dashboard";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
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
  AlignLeft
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

export function meta({}: Route.MetaArgs): Route.Meta {
  return [
    { title: "Dashboard - SonnetryAI" },
    { name: "description", content: "Manage your writing projects" },
  ];
}

export async function loader({}: Route.LoaderArgs) {
  // TODO: Load user projects from Supabase
  return {
    projects: [
      {
        id: "1",
        title: "The Last Kingdom",
        genre: "Fantasy",
        wordCount: 45230,
        lastModified: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
        coverImage: null,
        progress: { current: 45230, target: 80000 }
      },
      {
        id: "2",
        title: "새로운 이야기",
        genre: "Romance",
        wordCount: 12450,
        lastModified: new Date(Date.now() - 24 * 60 * 60 * 1000), // 1 day ago
        coverImage: null,
        progress: { current: 12450, target: 50000 }
      }
    ]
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

  const progressPercentage = project.progress 
    ? (project.progress.current / project.progress.target) * 100 
    : 0;

  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className="project-card relative bg-white/[0.05] backdrop-blur-xl rounded-xl border border-white/[0.12] p-6 cursor-pointer hover:bg-white/[0.08] hover:border-purple-500/40 transition-all duration-300 hover:shadow-2xl hover:shadow-purple-500/15"
      onClick={() => navigate(`/editor/${project.id}`)}
    >
      {/* Cover Image or Default */}
      <div className="w-full h-32 bg-gradient-to-br from-purple-500/25 to-indigo-500/25 rounded-lg mb-4 flex items-center justify-center">
        <BookOpen className="h-12 w-12 text-white/20" />
      </div>

      {/* Project Info */}
      <h3 className="text-lg font-semibold text-white mb-1 truncate">
        {project.title}
      </h3>
      <p className="text-sm text-gray-300 mb-3">
        {project.genre}
      </p>

      {/* Stats */}
      <div className="flex justify-between text-sm text-gray-400 mb-3">
        <span>{project.wordCount.toLocaleString()} {t('common.words')}</span>
        <span>{formatRelativeTime(project.lastModified)}</span>
      </div>

      {/* Progress Bar */}
      {project.progress && (
        <div className="w-full h-1 bg-gray-700 rounded-full overflow-hidden">
          <motion.div 
            className="h-full bg-gradient-to-r from-purple-500 to-indigo-500"
            initial={{ width: 0 }}
            animate={{ width: `${progressPercentage}%` }}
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
function EmptyState() {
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
          y: [0, -10, 0]
        }}
        transition={{
          duration: 4,
          repeat: Infinity,
          ease: "easeInOut"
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
          onClick={() => setShowNewProjectModal(true)}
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
  const { projects } = loaderData;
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

  const handleCreateProject = () => {
    // TODO: Create project via API
    console.log('Creating project:', newProject);
    setShowNewProjectModal(false);
  };

  const handleEditProject = (project: any) => {
    setEditingProject(project);
    setEditProject({
      id: project.id,
      title: project.title,
      genre: project.genre || '',
      projectType: 'novel', // Default since we don't have this in the mock data yet
      description: '' // Default since we don't have this in the mock data yet
    });
    setShowEditProjectModal(true);
  };

  const handleSaveProject = () => {
    // TODO: Update project via API
    console.log('Updating project:', editProject);
    setShowEditProjectModal(false);
  };

  return (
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
                    {t('common.myAccount')}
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
                    onClick={() => navigate('/login')}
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
          <div className="flex gap-4">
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

        {/* Project Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {projects.length === 0 ? (
            <EmptyState />
          ) : (
            <>
              {projects.map((project) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  onEdit={() => handleEditProject(project)}
                  onDuplicate={() => console.log('Duplicate', project.id)}
                  onDelete={() => console.log('Delete', project.id)}
                />
              ))}
              <SmartImportCard />
            </>
          )}
        </div>
      </main>

      {/* New Project Modal */}
      <Dialog open={showNewProjectModal} onOpenChange={setShowNewProjectModal}>
        <DialogContent className="bg-gray-900/95 backdrop-blur-lg border-gray-700 text-white max-w-2xl">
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
                onChange={(e) => setNewProject({ ...newProject, title: e.target.value })}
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
              variant="outline"
              onClick={() => setShowNewProjectModal(false)}
              className="border-gray-500 text-white hover:text-white hover:bg-white/10 hover:border-gray-400 transition-all"
            >
              {t('common.cancel')}
            </Button>
            <Button
              onClick={handleCreateProject}
              className="btn-premium text-white"
              disabled={!newProject.title}
            >
              {t('common.create')}
            </Button>
          </DialogFooter>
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
              variant="outline"
              onClick={() => setShowEditProjectModal(false)}
              className="border-gray-500 text-white hover:text-white hover:bg-white/10 hover:border-gray-400 transition-all"
            >
              {t('common.cancel')}
            </Button>
            <Button
              onClick={handleSaveProject}
              className="btn-premium text-white"
              disabled={!editProject.title}
            >
              {t('common.save')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
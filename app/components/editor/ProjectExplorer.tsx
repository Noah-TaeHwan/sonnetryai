import { useState, useCallback, useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useVirtualizer } from '@tanstack/react-virtual';
import { 
  ChevronRight, 
  ChevronDown, 
  FileText, 
  Folder, 
  FolderOpen,
  MoreVertical,
  Plus,
  Search,
  X,
  Sparkles,
  Loader2,
  AlertCircle
} from "lucide-react";
// Drag and drop functionality
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import type { DragEndEvent } from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import {
  CSS,
} from '@dnd-kit/utilities';
import { motion } from 'framer-motion';
import { Button } from "~/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import { cn } from "~/lib/utils";
import { Input } from "~/components/ui/input";
import { NewChapterDialog } from "./NewChapterDialog";
import { useProjectStructure, type ProjectStructureNode } from "~/lib/project-structure";
import { useProjectInitialization } from "~/lib/project-setup";
import { ProgressIndicator } from "./enhanced/ProgressIndicator";

interface ProjectExplorerProps {
  projectId: string;
  projectTitle: string;
  currentDocumentId?: string;
  onNavigate: (documentId: string) => void;
}

// Helper function for chapter status and progress
function getChapterProgress(document: ProjectStructureNode) {
  const { wordCount } = document;
  const targetWordCount = 1000; // Default target, could be from metadata
  
  // Calculate progress percentage
  const progress = Math.min((wordCount / targetWordCount) * 100, 100);
  
  // Determine status based on word count
  let status: 'current' | 'completed' | 'incomplete';
  if (wordCount >= targetWordCount) {
    status = 'completed';
  } else if (wordCount > 0) {
    status = 'current';  
  } else {
    status = 'incomplete';
  }
  
  return { progress, status };
}

// Helper function for part status and progress
function getPartProgress(part: any, chapters: ProjectStructureNode[]) {
  if (!chapters || chapters.length === 0) {
    return { progress: 0, status: 'incomplete' as const, completedChapters: 0, totalChapters: 0 };
  }
  
  const totalChapters = chapters.length;
  const completedChapters = chapters.filter(ch => {
    const chapterProgress = getChapterProgress(ch);
    return chapterProgress.status === 'completed';
  }).length;
  
  const progress = totalChapters > 0 ? (completedChapters / totalChapters) * 100 : 0;
  
  let status: 'current' | 'completed' | 'incomplete';
  if (completedChapters === totalChapters && totalChapters > 0) {
    status = 'completed';
  } else if (completedChapters > 0) {
    status = 'current';
  } else {
    status = 'incomplete';
  }
  
  return { progress, status, completedChapters, totalChapters };
}

// Sortable document item component with drag and drop
function SortableDocumentItem({ 
  document, 
  isActive, 
  isFocused,
  onNavigate, 
  onRename, 
  onDelete 
}: {
  document: ProjectStructureNode;
  isActive: boolean;
  isFocused?: boolean;
  onNavigate: (id: string) => void;
  onRename: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const { t } = useTranslation();
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: document.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <motion.div
      ref={setNodeRef}
      style={style}
      {...attributes}
      className={cn(
        "flex items-center gap-2 py-2 px-3 rounded cursor-pointer group",
        "hover:bg-gray-700/60",
        isActive && "bg-blue-500/10",
        isFocused && "ring-2 ring-blue-400/50 bg-blue-500/5",
        isDragging && "opacity-50"
      )}
      onClick={() => onNavigate(document.id)}
      whileHover={{ x: 2 }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
    >
      <div
        {...listeners}
        className="cursor-grab active:cursor-grabbing p-1 -ml-1 text-gray-500 hover:text-gray-300"
      >
        ⋮
      </div>
      <FileText className="w-5 h-5 text-blue-400" />
      <span className={cn(
        "flex-1 text-sm",
        isActive ? "text-white font-medium" : "text-gray-300"
      )}>
        {document.title}
      </span>
      <div className="flex items-center gap-2">
        <span className="text-xs text-gray-500 min-w-[2rem] text-right">
          {document.wordCount === 0 ? '0' : `${document.wordCount}w`}
        </span>
        <ProgressIndicator
          progress={getChapterProgress(document).progress}
          indicator={getChapterProgress(document).status === 'completed' ? '✓' : 
                    getChapterProgress(document).status === 'current' ? '•' : '○'}
          size="xs"
        />
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="h-6 w-6 p-0 opacity-0 group-hover:opacity-80"
            onClick={(e) => e.stopPropagation()}
          >
            <MoreVertical className="w-2.5 h-2.5 text-gray-500" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => onRename(document.id)}>
            {t('editor.explorer.rename')}
          </DropdownMenuItem>
          <DropdownMenuItem className="text-red-400" onClick={() => onDelete(document.id)}>
            {t('editor.explorer.delete')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </motion.div>
  );
}

// Legacy document item component (for search results)
function DocumentItem({ 
  document, 
  isActive, 
  onNavigate, 
  onRename, 
  onDelete 
}: {
  document: ProjectStructureNode;
  isActive: boolean;
  onNavigate: (id: string) => void;
  onRename: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const { t } = useTranslation();

  return (
    <div
      className={cn(
        "flex items-center gap-2 py-2 px-3 rounded cursor-pointer group",
        "hover:bg-gray-700/60",
        isActive && "bg-blue-500/10"
      )}
      onClick={() => onNavigate(document.id)}
    >
      <FileText className="w-5 h-5 text-blue-400" />
      <span className={cn(
        "flex-1 text-sm",
        isActive ? "text-white font-medium" : "text-gray-300"
      )}>
        {document.title}
      </span>
      <div className="flex items-center gap-2">
        <span className="text-xs text-gray-500 min-w-[2rem] text-right">
          {document.wordCount === 0 ? '0' : `${document.wordCount}w`}
        </span>
        <ProgressIndicator
          progress={getChapterProgress(document).progress}
          indicator={getChapterProgress(document).status === 'completed' ? '✓' : 
                    getChapterProgress(document).status === 'current' ? '•' : '○'}
          size="xs"
        />
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="h-6 w-6 p-0 opacity-0 group-hover:opacity-80"
            onClick={(e) => e.stopPropagation()}
          >
            <MoreVertical className="w-2.5 h-2.5 text-gray-500" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => onRename(document.id)}>
            {t('editor.explorer.rename')}
          </DropdownMenuItem>
          <DropdownMenuItem className="text-red-400" onClick={() => onDelete(document.id)}>
            {t('editor.explorer.delete')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

export function ProjectExplorer({
  projectId,
  projectTitle,
  currentDocumentId,
  onNavigate
}: ProjectExplorerProps) {
  const { t } = useTranslation();
  
  // Initialize project structure if needed
  const { initialized, initializing } = useProjectInitialization(projectId);
  
  // Pass initialized state to prevent premature document loading
  const {
    structure,
    loading,
    error,
    createDocument,
    updateDocument,
    deleteDocument,
    reorderDocuments,
    searchDocuments,
    getDocumentStatus,
    getPartWordCount
  } = useProjectStructure(projectId, initialized);

  const [expandedParts, setExpandedParts] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState("");
  const [searchMode, setSearchMode] = useState<"normal" | "ai">("normal");
  const [showSearch, setShowSearch] = useState(false);
  const [showNewChapterDialog, setShowNewChapterDialog] = useState(false);
  const [selectedPartForNewChapter, setSelectedPartForNewChapter] = useState<string | null>(null);
  const [renamingDocument, setRenamingDocument] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [focusedItem, setFocusedItem] = useState<string | null>(null);
  const [enableVirtualScrolling, setEnableVirtualScrolling] = useState(false);
  const [virtualScrollContainer, setVirtualScrollContainer] = useState<HTMLDivElement | null>(null);

  // Memoized part data with word counts to prevent expensive recalculations
  const partsWithMetadata = useMemo(() => {
    return structure.parts.map(part => {
      const chapters = structure.chapters.get(part.id) || [];
      const wordCount = getPartWordCount(part.id);
      const isExpanded = expandedParts.has(part.id);
      const partProgress = getPartProgress(part, chapters);
      
      return {
        ...part,
        chapters,
        wordCount,
        isExpanded,
        progress: partProgress
      };
    });
  }, [structure.parts, structure.chapters, getPartWordCount, expandedParts]);

  // Flatten items for virtual scrolling
  const flattenedItems = useMemo(() => {
    const items: Array<{
      id: string;
      type: 'part' | 'chapter';
      data: any;
      level: number;
    }> = [];
    
    partsWithMetadata.forEach(part => {
      items.push({
        id: part.id,
        type: 'part',
        data: part,
        level: 0
      });
      
      if (part.isExpanded) {
        part.chapters.forEach(chapter => {
          items.push({
            id: chapter.id,
            type: 'chapter',
            data: chapter,
            level: 1
          });
        });
      }
    });
    
    return items;
  }, [partsWithMetadata]);

  // Enable virtual scrolling for large projects
  useEffect(() => {
    const shouldEnableVirtual = flattenedItems.length > 50;
    setEnableVirtualScrolling(shouldEnableVirtual);
  }, [flattenedItems.length]);

  // Virtual scrolling setup
  const virtualizer = useVirtualizer({
    count: flattenedItems.length,
    getScrollElement: () => virtualScrollContainer,
    estimateSize: () => 40, // Estimated item height
    enabled: enableVirtualScrolling,
  });

  // Handle search
  const handleSearch = useCallback((query: string) => {
    setSearchQuery(query);
  }, []);

  // Toggle part expansion
  const togglePart = useCallback((partId: string) => {
    console.log(`🔧 [PROJECT_EXPLORER] Toggling part: ${partId}`);
    setExpandedParts(prev => {
      const next = new Set(prev);
      if (next.has(partId)) {
        next.delete(partId);
      } else {
        next.add(partId);
      }
      return next;
    });
  }, []);

  // Initialize expanded parts when structure loads
  useEffect(() => {
    if (structure.parts.length > 0 && expandedParts.size === 0) {
      console.log(`🌳 [PROJECT_EXPLORER] Auto-expanding ${structure.parts.length} parts for project ${projectId}`);
      setExpandedParts(new Set(structure.parts.map(p => p.id)));
    }
  }, [structure.parts, expandedParts.size, projectId]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (renamingDocument || showSearch) return; // Skip when editing

      const allItems = [
        ...partsWithMetadata.map(p => ({ id: p.id, type: 'part' as const, parentId: null })),
        ...partsWithMetadata.flatMap(p => 
          expandedParts.has(p.id) 
            ? p.chapters.map(ch => ({ id: ch.id, type: 'chapter' as const, parentId: p.id }))
            : []
        )
      ];

      const currentIndex = focusedItem ? allItems.findIndex(item => item.id === focusedItem) : -1;

      switch (event.key) {
        case 'ArrowDown':
          event.preventDefault();
          const nextIndex = currentIndex < allItems.length - 1 ? currentIndex + 1 : 0;
          setFocusedItem(allItems[nextIndex]?.id || null);
          break;

        case 'ArrowUp':
          event.preventDefault();
          const prevIndex = currentIndex > 0 ? currentIndex - 1 : allItems.length - 1;
          setFocusedItem(allItems[prevIndex]?.id || null);
          break;

        case 'ArrowRight':
          if (focusedItem && currentIndex >= 0) {
            const item = allItems[currentIndex];
            if (item.type === 'part' && !expandedParts.has(item.id)) {
              event.preventDefault();
              togglePart(item.id);
            }
          }
          break;

        case 'ArrowLeft':
          if (focusedItem && currentIndex >= 0) {
            const item = allItems[currentIndex];
            if (item.type === 'part' && expandedParts.has(item.id)) {
              event.preventDefault();
              togglePart(item.id);
            } else if (item.type === 'chapter' && item.parentId) {
              event.preventDefault();
              setFocusedItem(item.parentId);
            }
          }
          break;

        case 'Enter':
          if (focusedItem && currentIndex >= 0) {
            const item = allItems[currentIndex];
            if (item.type === 'chapter') {
              event.preventDefault();
              onNavigate(item.id);
            } else if (item.type === 'part') {
              event.preventDefault();
              togglePart(item.id);
            }
          }
          break;

        case ' ':
          if (focusedItem && currentIndex >= 0) {
            const item = allItems[currentIndex];
            if (item.type === 'part') {
              event.preventDefault();
              togglePart(item.id);
            }
          }
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [focusedItem, partsWithMetadata, expandedParts, renamingDocument, showSearch, togglePart, onNavigate]);

  // Memoized search results to prevent unnecessary recalculations
  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) {
      return [];
    }
    
    if (searchMode === "normal") {
      return searchDocuments(searchQuery);
    } else {
      // TODO: Implement AI search
      return [];
    }
  }, [searchQuery, searchMode, searchDocuments]);

  // Drag and drop sensors
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Handle drag end for chapters within a part
  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;

    if (!over || active.id === over.id) {
      return;
    }

    // Get the active chapter and target part
    const activeChapter = structure.allDocuments.get(active.id as string);
    const overChapter = structure.allDocuments.get(over.id as string);

    if (!activeChapter || !overChapter) {
      return;
    }

    // Only allow reordering within the same part for now
    if (activeChapter.parentId === overChapter.parentId) {
      const partId = activeChapter.parentId!;
      const chapters = structure.chapters.get(partId) || [];
      const oldIndex = chapters.findIndex(ch => ch.id === active.id);
      const newIndex = chapters.findIndex(ch => ch.id === over.id);

      if (oldIndex !== -1 && newIndex !== -1) {
        const newOrder = arrayMove(chapters, oldIndex, newIndex);
        const documentIds = newOrder.map(ch => ch.id);
        
        try {
          console.log(`🔀 [DRAG_DROP] Reordering chapters in part ${partId}:`, documentIds);
          await reorderDocuments(documentIds);
        } catch (error) {
          console.error('Failed to reorder chapters:', error);
        }
      }
    }
  };

  // Handle document creation
  const handleCreateChapter = useCallback(async (data: { title: string; partId: string }) => {
    try {
      console.log(`📄 [PROJECT_EXPLORER] Creating chapter: ${data.title} in part: ${data.partId}`);
      await createDocument(data.title, 'chapter', data.partId);
      setShowNewChapterDialog(false);
    } catch (error) {
      console.error('Failed to create chapter:', error);
    }
  }, [createDocument]);

  // Handle document renaming
  const handleRename = useCallback((documentId: string) => {
    const doc = structure.allDocuments.get(documentId);
    if (doc) {
      console.log(`✏️ [PROJECT_EXPLORER] Starting rename for document: ${documentId} (${doc.title})`);
      setRenamingDocument(documentId);
      setRenameValue(doc.title);
    }
  }, [structure.allDocuments]);

  const handleRenameSubmit = useCallback(async () => {
    if (renamingDocument && renameValue.trim()) {
      try {
        console.log(`💾 [PROJECT_EXPLORER] Renaming document ${renamingDocument} to: ${renameValue.trim()}`);
        await updateDocument(renamingDocument, { title: renameValue.trim() });
        setRenamingDocument(null);
        setRenameValue("");
      } catch (error) {
        console.error('Failed to rename document:', error);
      }
    }
  }, [renamingDocument, renameValue, updateDocument]);

  const handleRenameCancel = useCallback(() => {
    console.log(`🚫 [PROJECT_EXPLORER] Cancelling rename for document: ${renamingDocument}`);
    setRenamingDocument(null);
    setRenameValue("");
  }, [renamingDocument]);

  // Handle document deletion
  const handleDelete = useCallback(async (documentId: string) => {
    if (confirm(t('editor.explorer.confirmDelete'))) {
      try {
        console.log(`🗑️ [PROJECT_EXPLORER] Deleting document: ${documentId}`);
        await deleteDocument(documentId);
      } catch (error) {
        console.error('Failed to delete document:', error);
      }
    }
  }, [deleteDocument, t]);

  // Handle part creation
  const handleCreatePart = useCallback(async () => {
    const title = prompt(t('editor.explorer.enterPartTitle'));
    if (title?.trim()) {
      try {
        console.log(`📋 [PROJECT_EXPLORER] Creating new part: ${title.trim()}`);
        await createDocument(title.trim(), 'part');
      } catch (error) {
        console.error('Failed to create part:', error);
      }
    }
  }, [createDocument, t]);

  // Memoized project statistics to prevent unnecessary recalculations
  const projectStats = useMemo(() => {
    const totalChapters = Array.from(structure.chapters.values()).flat().length;
    const totalParts = structure.parts.length;
    const currentDocumentTitle = structure.allDocuments.get(currentDocumentId || '')?.title || 'Unknown';
    
    return {
      totalParts,
      totalChapters,
      currentDocumentTitle
    };
  }, [structure.parts.length, structure.chapters, structure.allDocuments, currentDocumentId]);

  if (loading || initializing) {
    return (
      <div className="h-full flex flex-col">
        <div className="p-3 border-b border-white/[0.08]">
          <h3 className="text-sm font-medium text-white flex items-center gap-2">
            <Folder className="w-4 h-4 text-purple-400" />
            {projectTitle}
          </h3>
        </div>
        <div className="flex-1 flex items-center justify-center">
          <div className="flex items-center gap-2 text-gray-400">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span className="text-sm">
              {initializing ? t('editor.explorer.initializing') : t('editor.explorer.loading')}
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-full flex flex-col">
        <div className="p-3 border-b border-white/[0.08]">
          <h3 className="text-sm font-medium text-white flex items-center gap-2">
            <Folder className="w-4 h-4 text-purple-400" />
            {projectTitle}
          </h3>
        </div>
        <div className="flex-1 flex items-center justify-center">
          <div className="flex items-center gap-2 text-red-400">
            <AlertCircle className="w-4 h-4" />
            <span className="text-sm">{t('editor.explorer.loadError')}</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="p-3 border-b border-white/[0.08]">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-medium text-white flex items-center gap-2">
            <Folder className="w-4 h-4 text-purple-400" />
            {projectTitle}
          </h3>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              className="h-7 w-7 p-0 text-gray-400 hover:text-white"
              onClick={() => setShowSearch(!showSearch)}
            >
              <Search className="w-3 h-3" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 w-7 p-0 text-gray-400 hover:text-white"
              onClick={handleCreatePart}
            >
              <Plus className="w-3 h-3" />
            </Button>
          </div>
        </div>
        
        {/* Search Bar */}
        {showSearch && (
          <div className="space-y-2">
            <div className="relative">
              <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-gray-400" />
              <Input
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
                placeholder={searchMode === "ai" ? t("editor.explorer.aiSearchPlaceholder") : t("editor.explorer.searchPlaceholder")}
                className="h-7 pl-7 pr-7 text-xs bg-gray-800/50 border-gray-700 text-white placeholder:text-gray-500"
              />
              {searchQuery && (
                <button
                  onClick={() => handleSearch("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-400">
                {searchMode === "ai" ? t("editor.explorer.aiSearchMode") : t("editor.explorer.normalSearchMode")}
              </span>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 px-2 text-xs"
                onClick={() => setSearchMode(searchMode === "ai" ? "normal" : "ai")}
              >
                {searchMode === "ai" ? (
                  <span className="flex items-center gap-1">
                    <Search className="w-3 h-3" />
                    {t("editor.explorer.switchToNormal")}
                  </span>
                ) : (
                  <span className="flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-purple-400" />
                    {t("editor.explorer.switchToAI")}
                  </span>
                )}
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Tree Structure */}
      <div 
        ref={setVirtualScrollContainer}
        className="flex-1 scrollbar-invisible p-2"
      >
        {searchQuery && searchResults.length > 0 ? (
          /* Search Results */
          <div className="space-y-1">
            <div className="text-xs text-gray-400 mb-2">
              {t('editor.explorer.searchResults', { count: searchResults.length, query: searchQuery })}
            </div>
            {searchResults.map(result => (
              <div
                key={result.id}
                className={cn(
                  "flex items-center gap-2 py-2 px-3 rounded cursor-pointer hover:bg-gray-700/60",
                  result.id === currentDocumentId && "bg-blue-500/10"
                )}
                onClick={() => onNavigate(result.id)}
              >
                <FileText className="w-5 h-5 text-blue-400" />
                <span className={cn(
                  "flex-1 text-sm",
                  result.id === currentDocumentId ? "text-white font-medium" : "text-gray-300"
                )}>
                  {result.title}
                </span>
                <span className="text-xs text-gray-500">
                  {result.wordCount === 0 ? '0' : `${result.wordCount}w`}
                </span>
              </div>
            ))}
          </div>
        ) : partsWithMetadata.length === 0 ? (
          /* Empty Project Guide */
          <div className="text-center py-8 px-4">
            <div className="space-y-4">
              <div className="text-gray-400">
                <Folder className="w-12 h-12 mx-auto mb-3 text-gray-600" />
                <p className="text-sm font-medium">{t('editor.explorer.emptyProject')}</p>
                <p className="text-xs text-gray-500 mt-1">
                  {t('editor.explorer.emptyProjectDescription')}
                </p>
              </div>
              <div className="flex flex-col gap-2">
                <Button
                  onClick={handleCreatePart}
                  className="bg-purple-600 hover:bg-purple-700 text-white"
                  size="sm"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  {t('editor.explorer.createFirstPart')}
                </Button>
                <Button
                  onClick={async () => {
                    try {
                      console.log(`⚡ [PROJECT_EXPLORER] Quick start: Creating Part + Chapter`);
                      // Part 생성
                      const part = await createDocument('Part 1', 'part');
                      if (part) {
                        // Chapter 생성 후 자동 선택
                        const chapter = await createDocument('Chapter 1', 'chapter', part.id);
                        if (chapter) {
                          onNavigate(chapter.id);
                        }
                      }
                    } catch (error) {
                      console.error('Failed to create quick start structure:', error);
                    }
                  }}
                  variant="outline"
                  className="border-purple-500 text-purple-400 hover:bg-purple-500/10"
                  size="sm"
                >
                  <FileText className="w-4 h-4 mr-2" />
                  {t('editor.explorer.quickStart')}
                </Button>
              </div>
            </div>
          </div>
        ) : (
          /* Normal Tree View */
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <div className="space-y-1">
              {partsWithMetadata.map(part => {
                return (
                  <motion.div 
                    key={part.id} 
                    className="select-none"
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    {/* Part */}
                    <motion.div
                      className={cn(
                        "flex items-center gap-1 py-2 px-3 rounded hover:bg-gray-700/60 cursor-pointer group",
                        focusedItem === part.id && "ring-2 ring-purple-400/50 bg-purple-500/10"
                      )}
                      onClick={() => togglePart(part.id)}
                      whileHover={{ x: 2 }}
                      transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    >
                      <motion.button 
                        className="p-1 text-gray-400"
                        animate={{ rotate: part.isExpanded ? 90 : 0 }}
                        transition={{ duration: 0.2 }}
                      >
                        <ChevronRight className="w-4 h-4" />
                      </motion.button>
                      {part.isExpanded ? (
                        <FolderOpen className="w-5 h-5 text-purple-400" />
                      ) : (
                        <Folder className="w-5 h-5 text-purple-400" />
                      )}
                      {renamingDocument === part.id ? (
                        <Input
                          value={renameValue}
                          onChange={(e) => setRenameValue(e.target.value)}
                          onBlur={handleRenameCancel}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleRenameSubmit();
                            if (e.key === 'Escape') handleRenameCancel();
                          }}
                          className="flex-1 h-6 text-xs bg-gray-800 border-gray-700"
                          autoFocus
                          onClick={(e) => e.stopPropagation()}
                        />
                      ) : (
                        <span className="flex-1 text-sm text-gray-200">
                          {part.title}
                        </span>
                      )}
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-gray-500">
                          {part.wordCount === 0 ? '0' : `${part.wordCount}w`}
                        </span>
                        <ProgressIndicator
                          progress={part.progress.progress}
                          indicator={
                            part.progress.status === 'completed' ? '✓' : 
                            part.progress.status === 'current' ? '●' : '○'
                          }
                          size="xs"
                          title={`${part.progress.completedChapters}/${part.progress.totalChapters} chapters completed`}
                        />
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <MoreVertical className="w-3 h-3" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => {
                            setSelectedPartForNewChapter(part.id);
                            setShowNewChapterDialog(true);
                          }}>
                            <Plus className="w-4 h-4 mr-2" />
                            {t('editor.explorer.newChapter')}
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => handleRename(part.id)}>
                            {t('editor.explorer.rename')}
                          </DropdownMenuItem>
                          <DropdownMenuItem className="text-red-400" onClick={() => handleDelete(part.id)}>
                            {t('editor.explorer.delete')}
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </motion.div>

                    {/* Chapters */}
                    {part.isExpanded && part.chapters.length > 0 && (
                      <motion.div 
                        className="ml-4 space-y-0.5"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.3, ease: "easeInOut" }}
                      >
                        <SortableContext
                          items={part.chapters.map(ch => ch.id)}
                          strategy={verticalListSortingStrategy}
                        >
                          {part.chapters.map((chapter, index) => (
                            <motion.div
                              key={chapter.id}
                              initial={{ opacity: 0, x: -20 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ 
                                duration: 0.2, 
                                delay: index * 0.05,
                                ease: "easeOut"
                              }}
                            >
                              <SortableDocumentItem
                                document={chapter}
                                isActive={chapter.id === currentDocumentId}
                                isFocused={focusedItem === chapter.id}
                                onNavigate={onNavigate}
                                onRename={handleRename}
                                onDelete={handleDelete}
                              />
                            </motion.div>
                          ))}
                        </SortableContext>
                      </motion.div>
                    )}
                  </motion.div>
                );
              })}
            </div>
          </DndContext>
        )}
      </div>

      {/* Quick Stats */}
      <div className="p-3 border-t border-white/[0.08] text-xs text-gray-400">
        <div className="flex justify-between">
          <span>{t('editor.explorer.partsCount', { count: projectStats.totalParts })}</span>
          <span>{t('editor.explorer.chaptersCount', { count: projectStats.totalChapters })}</span>
        </div>
        {currentDocumentId && (
          <div className="mt-1 text-purple-400">
            {t('editor.explorer.current')}: {projectStats.currentDocumentTitle}
          </div>
        )}
      </div>
      
      {/* New Chapter Dialog */}
      <NewChapterDialog
        open={showNewChapterDialog}
        onOpenChange={setShowNewChapterDialog}
        parts={structure.parts.map(p => ({ id: p.id, title: p.title }))}
        onCreateChapter={handleCreateChapter}
      />
    </div>
  );
}
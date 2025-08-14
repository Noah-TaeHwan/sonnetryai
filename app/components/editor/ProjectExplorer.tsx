import { useState, useCallback } from "react";
import { useTranslation } from "react-i18next";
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
// Drag and drop temporarily disabled - will re-implement later
// import * as DndKit from '@dnd-kit/core';
// import * as DndSortable from '@dnd-kit/sortable';
// import * as DndUtilities from '@dnd-kit/utilities';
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

interface ProjectExplorerProps {
  projectId: string;
  projectTitle: string;
  currentDocumentId?: string;
  onNavigate: (documentId: string) => void;
}

// Simple document item component (drag and drop disabled for now)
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

  const getStatusIcon = (wordCount: number) => {
    if (wordCount === 0) return <span className="text-gray-500 text-xs">○</span>;
    if (wordCount < 500) return <span className="text-yellow-400 text-xs">◐</span>;
    return <span className="text-green-400 text-xs">●</span>;
  };

  return (
    <div
      className={cn(
        "flex items-center gap-2 py-1 px-2 rounded cursor-pointer group",
        "hover:bg-gray-800/50",
        isActive && "bg-purple-500/10"
      )}
      onClick={() => onNavigate(document.id)}
    >
      <FileText className="w-4 h-4 text-gray-400" />
      <span className={cn(
        "flex-1 text-sm",
        isActive ? "text-white font-medium" : "text-gray-300"
      )}>
        {document.title}
      </span>
      <span className="text-xs text-gray-500">
        {document.wordCount}
      </span>
      {getStatusIcon(document.wordCount)}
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
          <DropdownMenuItem onClick={() => onRename(document.id)}>
            Rename
          </DropdownMenuItem>
          <DropdownMenuItem className="text-red-400" onClick={() => onDelete(document.id)}>
            Delete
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
  } = useProjectStructure(projectId);

  const [expandedParts, setExpandedParts] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState("");
  const [searchMode, setSearchMode] = useState<"normal" | "ai">("normal");
  const [showSearch, setShowSearch] = useState(false);
  const [showNewChapterDialog, setShowNewChapterDialog] = useState(false);
  const [selectedPartForNewChapter, setSelectedPartForNewChapter] = useState<string | null>(null);
  const [searchResults, setSearchResults] = useState<ProjectStructureNode[]>([]);
  const [renamingDocument, setRenamingDocument] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");

  // Initialize expanded parts when structure loads
  useState(() => {
    if (structure.parts.length > 0 && expandedParts.size === 0) {
      setExpandedParts(new Set(structure.parts.map(p => p.id)));
    }
  });

  // Handle search
  const handleSearch = useCallback((query: string) => {
    setSearchQuery(query);
    if (query.trim()) {
      if (searchMode === "normal") {
        const results = searchDocuments(query);
        setSearchResults(results);
      } else {
        // TODO: Implement AI search
        setSearchResults([]);
      }
    } else {
      setSearchResults([]);
    }
  }, [searchMode, searchDocuments]);

  // Toggle part expansion
  const togglePart = (partId: string) => {
    setExpandedParts(prev => {
      const next = new Set(prev);
      if (next.has(partId)) {
        next.delete(partId);
      } else {
        next.add(partId);
      }
      return next;
    });
  };

  // Drag and drop temporarily disabled - will re-implement later
  // const handleDragEnd = async (event: DndKit.DragEndEvent) => { ... };

  // Handle document creation
  const handleCreateChapter = async (data: { title: string; partId: string }) => {
    try {
      await createDocument(data.title, 'chapter', data.partId);
      setShowNewChapterDialog(false);
    } catch (error) {
      console.error('Failed to create chapter:', error);
    }
  };

  // Handle document renaming
  const handleRename = (documentId: string) => {
    const doc = structure.allDocuments.get(documentId);
    if (doc) {
      setRenamingDocument(documentId);
      setRenameValue(doc.title);
    }
  };

  const handleRenameSubmit = async () => {
    if (renamingDocument && renameValue.trim()) {
      try {
        await updateDocument(renamingDocument, { title: renameValue.trim() });
        setRenamingDocument(null);
        setRenameValue("");
      } catch (error) {
        console.error('Failed to rename document:', error);
      }
    }
  };

  const handleRenameCancel = () => {
    setRenamingDocument(null);
    setRenameValue("");
  };

  // Handle document deletion
  const handleDelete = async (documentId: string) => {
    if (confirm('Are you sure you want to delete this document?')) {
      try {
        await deleteDocument(documentId);
      } catch (error) {
        console.error('Failed to delete document:', error);
      }
    }
  };

  // Handle part creation
  const handleCreatePart = async () => {
    const title = prompt('Enter part title:');
    if (title?.trim()) {
      try {
        await createDocument(title.trim(), 'part');
      } catch (error) {
        console.error('Failed to create part:', error);
      }
    }
  };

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
              {initializing ? 'Initializing project...' : 'Loading project structure...'}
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
            <span className="text-sm">Failed to load project structure</span>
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
          <div className="flex items-center gap-1">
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
      <div className="flex-1 overflow-y-auto p-2">
        {searchQuery && searchResults.length > 0 ? (
          /* Search Results */
          <div className="space-y-1">
            <div className="text-xs text-gray-400 mb-2">
              {searchResults.length} results for "{searchQuery}"
            </div>
            {searchResults.map(result => (
              <div
                key={result.id}
                className={cn(
                  "flex items-center gap-2 py-1 px-2 rounded cursor-pointer hover:bg-gray-800/50",
                  result.id === currentDocumentId && "bg-purple-500/10"
                )}
                onClick={() => onNavigate(result.id)}
              >
                <FileText className="w-4 h-4 text-gray-400" />
                <span className={cn(
                  "flex-1 text-sm",
                  result.id === currentDocumentId ? "text-white font-medium" : "text-gray-300"
                )}>
                  {result.title}
                </span>
                <span className="text-xs text-gray-500">
                  {result.wordCount}
                </span>
              </div>
            ))}
          </div>
        ) : (
          /* Normal Tree View */
          <div className="space-y-1">
              {structure.parts.map(part => {
                const chapters = structure.chapters.get(part.id) || [];
                const isExpanded = expandedParts.has(part.id);
                const partWordCount = getPartWordCount(part.id);

                return (
                  <div key={part.id} className="select-none">
                    {/* Part */}
                    <div
                      className="flex items-center gap-1 py-1 px-2 rounded hover:bg-gray-800/50 cursor-pointer group"
                      onClick={() => togglePart(part.id)}
                    >
                      <button className="p-0.5 text-gray-400">
                        {isExpanded ? (
                          <ChevronDown className="w-3 h-3" />
                        ) : (
                          <ChevronRight className="w-3 h-3" />
                        )}
                      </button>
                      {isExpanded ? (
                        <FolderOpen className="w-4 h-4 text-purple-400" />
                      ) : (
                        <Folder className="w-4 h-4 text-purple-400" />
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
                      <span className="text-xs text-gray-500">
                        {partWordCount}
                      </span>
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
                    </div>

                    {/* Chapters */}
                    {isExpanded && chapters.length > 0 && (
                      <div className="ml-4 space-y-0.5">
                        {chapters.map(chapter => (
                          <DocumentItem
                            key={chapter.id}
                            document={chapter}
                            isActive={chapter.id === currentDocumentId}
                            onNavigate={onNavigate}
                            onRename={handleRename}
                            onDelete={handleDelete}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
        )}
      </div>

      {/* Quick Stats */}
      <div className="p-3 border-t border-white/[0.08] text-xs text-gray-400">
        <div className="flex justify-between">
          <span>{structure.parts.length} parts</span>
          <span>{Array.from(structure.chapters.values()).flat().length} chapters</span>
        </div>
        {currentDocumentId && (
          <div className="mt-1 text-purple-400">
            Current: {structure.allDocuments.get(currentDocumentId)?.title || 'Unknown'}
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
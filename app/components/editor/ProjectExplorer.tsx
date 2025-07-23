import { useState } from "react";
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
  Sparkles
} from "lucide-react";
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

interface Chapter {
  id: string;
  title: string;
  partId: string;
  order: number;
  wordCount: number;
  status: 'incomplete' | 'current' | 'completed';
}

interface Part {
  id: string;
  title: string;
  order: number;
}

interface ProjectStructure {
  parts: Part[];
  chapters: Map<string, Chapter[]>;
}

interface ProjectExplorerProps {
  projectTitle: string;
  structure: ProjectStructure;
  currentChapterId: string;
  onNavigate: (chapterId: string) => void;
  onStructureChange?: (change: any) => void;
}

export function ProjectExplorer({
  projectTitle,
  structure,
  currentChapterId,
  onNavigate,
  onStructureChange
}: ProjectExplorerProps) {
  const { t } = useTranslation();
  const [expandedParts, setExpandedParts] = useState<Set<string>>(
    new Set(structure.parts.map(p => p.id))
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [searchMode, setSearchMode] = useState<"normal" | "ai">("normal");
  const [showSearch, setShowSearch] = useState(false);
  const [showNewChapterDialog, setShowNewChapterDialog] = useState(false);
  const [selectedPartForNewChapter, setSelectedPartForNewChapter] = useState<string | null>(null);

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

  const getStatusIcon = (status: Chapter['status']) => {
    switch (status) {
      case 'completed':
        return <span className="text-green-400 text-xs">✓</span>;
      case 'current':
        return <span className="text-purple-400 text-xs">•</span>;
      case 'incomplete':
        return <span className="text-gray-500 text-xs">○</span>;
    }
  };

  const handleContextMenu = (e: React.MouseEvent, type: 'part' | 'chapter', id: string) => {
    e.preventDefault();
    e.stopPropagation();
    // TODO: Implement context menu actions
  };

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
              onClick={() => onStructureChange?.({ type: 'create', target: 'part' })}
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
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={searchMode === "ai" ? t("editor.explorer.aiSearchPlaceholder") : t("editor.explorer.searchPlaceholder")}
                className="h-7 pl-7 pr-7 text-xs bg-gray-800/50 border-gray-700 text-white placeholder:text-gray-500"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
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
        <div className="space-y-1">
          {structure.parts.map(part => {
            const chapters = structure.chapters.get(part.id) || [];
            const isExpanded = expandedParts.has(part.id);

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
                  <span className="flex-1 text-sm text-gray-200">
                    {t('editor.explorer.part')} {part.order}: {part.title}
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
                      <DropdownMenuItem onClick={() => onStructureChange?.({ type: 'rename', target: 'part', id: part.id })}>
                        {t('editor.explorer.rename')}
                      </DropdownMenuItem>
                      <DropdownMenuItem className="text-red-400" onClick={() => onStructureChange?.({ type: 'delete', target: 'part', id: part.id })}>
                        {t('editor.explorer.delete')}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                {/* Chapters */}
                {isExpanded && (
                  <div className="ml-4 space-y-0.5">
                    {chapters.map(chapter => (
                      <div
                        key={chapter.id}
                        className={cn(
                          "flex items-center gap-2 py-1 px-2 rounded cursor-pointer group",
                          "hover:bg-gray-800/50",
                          chapter.id === currentChapterId && "bg-purple-500/10"
                        )}
                        onClick={() => onNavigate(chapter.id)}
                      >
                        <FileText className="w-4 h-4 text-gray-400" />
                        <span className={cn(
                          "flex-1 text-sm",
                          chapter.id === currentChapterId ? "text-white font-medium" : "text-gray-300"
                        )}>
                          {t('editor.explorer.chapter')} {chapter.order}: {chapter.title}
                        </span>
                        {getStatusIcon(chapter.status)}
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
                            <DropdownMenuItem onClick={() => onStructureChange?.({ type: 'rename', target: 'chapter', id: chapter.id })}>
                              {t('editor.explorer.rename')}
                            </DropdownMenuItem>
                            <DropdownMenuItem className="text-red-400" onClick={() => onStructureChange?.({ type: 'delete', target: 'chapter', id: chapter.id })}>
                              {t('editor.explorer.delete')}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Quick Stats */}
      <div className="p-3 border-t border-white/[0.08] text-xs text-gray-400">
        <div className="flex justify-between">
          <span>{structure.parts.length} {t('editor.explorer.part').toLowerCase()}s</span>
          <span>{Array.from(structure.chapters.values()).flat().length} {t('editor.explorer.chapter').toLowerCase()}s</span>
        </div>
      </div>
      
      {/* New Chapter Dialog */}
      <NewChapterDialog
        open={showNewChapterDialog}
        onOpenChange={setShowNewChapterDialog}
        parts={structure.parts}
        onCreateChapter={(data) => {
          onStructureChange?.({
            type: 'create',
            target: 'chapter',
            partId: data.partId,
            title: data.title
          });
          setShowNewChapterDialog(false);
        }}
      />
    </div>
  );
}
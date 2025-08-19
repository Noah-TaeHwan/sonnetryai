/**
 * Chat Session Manager Component
 * Provides session management features including tags, bookmarks, categories, and archiving
 */

import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { 
  MoreVertical,
  Edit3,
  Tag,
  Bookmark,
  BookmarkCheck,
  Archive,
  ArchiveRestore,
  Trash2,
  Download,
  Copy,
  Calendar,
  MessageCircle,
  Plus,
  X,
  Check
} from "lucide-react";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Badge } from "~/components/ui/badge";
import { Textarea } from "~/components/ui/textarea";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { cn } from "~/lib/utils";
import { ChatManagementService, type ChatExportOptions } from "~/lib/chat-management-service";
import type { ChatSession } from "~/lib/database.types";

interface ChatSessionManagerProps {
  session: ChatSession;
  projectId: string;
  userId: string;
  onSessionUpdated: (session: ChatSession) => void;
  onSessionDeleted: (sessionId: string) => void;
  onExportRequested: (sessionId: string, options: ChatExportOptions) => void;
}

interface EditSessionData {
  title: string;
  category: string;
  tags: string[];
  newTag: string;
}

export function ChatSessionManager({
  session,
  projectId,
  userId,
  onSessionUpdated,
  onSessionDeleted,
  onExportRequested
}: ChatSessionManagerProps) {
  const { t } = useTranslation();
  
  // Dialog states
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showExportDialog, setShowExportDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  
  // Edit form state
  const [editData, setEditData] = useState<EditSessionData>({
    title: session.title || '',
    category: session.category || '',
    tags: session.tags || [],
    newTag: ''
  });
  
  // Available options
  const [availableCategories, setAvailableCategories] = useState<string[]>([]);
  const [availableTags, setAvailableTags] = useState<string[]>([]);
  
  // Export options
  const [exportOptions, setExportOptions] = useState<ChatExportOptions>({
    format: 'markdown',
    includeMetadata: true,
    includeActions: false
  });
  
  // Loading states
  const [isUpdating, setIsUpdating] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Load available options
  useEffect(() => {
    const loadOptions = async () => {
      try {
        const [categories, tags] = await Promise.all([
          ChatManagementService.getProjectCategories(projectId, userId),
          ChatManagementService.getProjectTags(projectId, userId)
        ]);
        
        setAvailableCategories(categories);
        setAvailableTags(tags);
      } catch (error) {
        console.error('Failed to load options:', error);
      }
    };

    loadOptions();
  }, [projectId, userId]);

  // Reset edit data when session changes
  useEffect(() => {
    setEditData({
      title: session.title || '',
      category: session.category || '',
      tags: session.tags || [],
      newTag: ''
    });
  }, [session]);

  // Handle bookmark toggle
  const handleBookmarkToggle = async () => {
    setIsUpdating(true);
    try {
      await ChatManagementService.toggleSessionBookmark(
        session.id,
        !session.is_bookmarked
      );
      
      onSessionUpdated({
        ...session,
        is_bookmarked: !session.is_bookmarked
      });
    } catch (error) {
      console.error('Failed to toggle bookmark:', error);
    } finally {
      setIsUpdating(false);
    }
  };

  // Handle archive toggle
  const handleArchiveToggle = async () => {
    setIsUpdating(true);
    try {
      await ChatManagementService.toggleSessionArchive(
        session.id,
        !session.is_archived
      );
      
      onSessionUpdated({
        ...session,
        is_archived: !session.is_archived,
        archived_at: !session.is_archived ? new Date().toISOString() : null
      });
    } catch (error) {
      console.error('Failed to toggle archive:', error);
    } finally {
      setIsUpdating(false);
    }
  };

  // Handle session edit
  const handleEditSave = async () => {
    setIsUpdating(true);
    try {
      // Update title (via AIChatService)
      if (editData.title !== session.title) {
        const { AIChatService } = await import('~/lib/ai-chat-service');
        await AIChatService.updateSessionTitle(session.id, editData.title);
      }
      
      // Update category
      if (editData.category !== session.category) {
        await ChatManagementService.updateSessionCategory(
          session.id,
          editData.category || null
        );
      }
      
      // Update tags
      if (JSON.stringify(editData.tags) !== JSON.stringify(session.tags)) {
        await ChatManagementService.updateSessionTags(session.id, editData.tags);
      }
      
      // Update local session data
      onSessionUpdated({
        ...session,
        title: editData.title,
        category: editData.category || null,
        tags: editData.tags
      });
      
      setShowEditDialog(false);
    } catch (error) {
      console.error('Failed to update session:', error);
    } finally {
      setIsUpdating(false);
    }
  };

  // Handle session delete
  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      const { AIChatService } = await import('~/lib/ai-chat-service');
      await AIChatService.deleteSession(session.id);
      onSessionDeleted(session.id);
      setShowDeleteDialog(false);
    } catch (error) {
      console.error('Failed to delete session:', error);
    } finally {
      setIsDeleting(false);
    }
  };

  // Handle export
  const handleExport = async () => {
    try {
      onExportRequested(session.id, exportOptions);
      setShowExportDialog(false);
    } catch (error) {
      console.error('Failed to start export:', error);
    }
  };

  // Handle tag management
  const addTag = () => {
    const newTag = editData.newTag.trim();
    if (newTag && !editData.tags.includes(newTag)) {
      setEditData(prev => ({
        ...prev,
        tags: [...prev.tags, newTag],
        newTag: ''
      }));
    }
  };

  const removeTag = (tagToRemove: string) => {
    setEditData(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove)
    }));
  };

  const addExistingTag = (tag: string) => {
    if (!editData.tags.includes(tag)) {
      setEditData(prev => ({
        ...prev,
        tags: [...prev.tags, tag]
      }));
    }
  };

  // Copy session ID
  const copySessionId = async () => {
    try {
      await navigator.clipboard.writeText(session.id);
      // Could show a toast notification here
    } catch (error) {
      console.error('Failed to copy session ID:', error);
    }
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 w-7 p-0 text-gray-400 hover:text-white"
            disabled={isUpdating}
          >
            <MoreVertical className="w-3 h-3" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem onClick={() => setShowEditDialog(true)}>
            <Edit3 className="w-4 h-4 mr-2" />
            {t('editor.chat.editSession')}
          </DropdownMenuItem>
          
          <DropdownMenuItem onClick={handleBookmarkToggle} disabled={isUpdating}>
            {session.is_bookmarked ? (
              <BookmarkCheck className="w-4 h-4 mr-2 text-yellow-400" />
            ) : (
              <Bookmark className="w-4 h-4 mr-2" />
            )}
            {session.is_bookmarked ? t('editor.chat.removeBookmark') : t('editor.chat.addBookmark')}
          </DropdownMenuItem>
          
          <DropdownMenuItem onClick={handleArchiveToggle} disabled={isUpdating}>
            {session.is_archived ? (
              <ArchiveRestore className="w-4 h-4 mr-2" />
            ) : (
              <Archive className="w-4 h-4 mr-2" />
            )}
            {session.is_archived ? t('editor.chat.unarchive') : t('editor.chat.archive')}
          </DropdownMenuItem>
          
          <DropdownMenuSeparator />
          
          <DropdownMenuItem onClick={() => setShowExportDialog(true)}>
            <Download className="w-4 h-4 mr-2" />
            {t('editor.chat.export')}
          </DropdownMenuItem>
          
          <DropdownMenuItem onClick={copySessionId}>
            <Copy className="w-4 h-4 mr-2" />
            {t('editor.chat.copyId')}
          </DropdownMenuItem>
          
          <DropdownMenuSeparator />
          
          <DropdownMenuItem 
            onClick={() => setShowDeleteDialog(true)}
            className="text-red-400 focus:text-red-300"
          >
            <Trash2 className="w-4 h-4 mr-2" />
            {t('editor.chat.delete')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Edit Session Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t('editor.chat.editSession')}</DialogTitle>
            <DialogDescription>
              {t('editor.chat.editSessionDescription')}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            {/* Title */}
            <div>
              <label className="text-sm font-medium mb-2 block">{t('editor.chat.title')}</label>
              <Input
                value={editData.title}
                onChange={(e) => setEditData(prev => ({ ...prev, title: e.target.value }))}
                placeholder={t('editor.chat.titlePlaceholder')}
              />
            </div>
            
            {/* Category */}
            <div>
              <label className="text-sm font-medium mb-2 block">{t('editor.chat.category')}</label>
              <Select
                value={editData.category}
                onValueChange={(value) => setEditData(prev => ({ ...prev, category: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t('editor.chat.selectCategory')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">{t('editor.chat.noCategory')}</SelectItem>
                  <SelectItem value="writing_help">{t('editor.chat.categories.writingHelp')}</SelectItem>
                  <SelectItem value="brainstorming">{t('editor.chat.categories.brainstorming')}</SelectItem>
                  <SelectItem value="research">{t('editor.chat.categories.research')}</SelectItem>
                  <SelectItem value="general">{t('editor.chat.categories.general')}</SelectItem>
                  {availableCategories.map(category => (
                    <SelectItem key={category} value={category}>
                      {category}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            {/* Tags */}
            <div>
              <label className="text-sm font-medium mb-2 block">{t('editor.chat.tags')}</label>
              
              {/* Current Tags */}
              {editData.tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-3">
                  {editData.tags.map(tag => (
                    <Badge
                      key={tag}
                      variant="secondary"
                      className="flex items-center gap-1"
                    >
                      <Tag className="w-3 h-3" />
                      {tag}
                      <button
                        onClick={() => removeTag(tag)}
                        className="ml-1 hover:text-red-400"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
              
              {/* Add New Tag */}
              <div className="flex gap-2 mb-3">
                <Input
                  placeholder={t('editor.chat.addNewTag')}
                  value={editData.newTag}
                  onChange={(e) => setEditData(prev => ({ ...prev, newTag: e.target.value }))}
                  onKeyPress={(e) => e.key === 'Enter' && addTag()}
                  className="flex-1"
                />
                <Button
                  type="button"
                  size="sm"
                  onClick={addTag}
                  disabled={!editData.newTag.trim()}
                >
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
              
              {/* Existing Tags */}
              {availableTags.length > 0 && (
                <div>
                  <p className="text-xs text-gray-500 mb-2">{t('editor.chat.selectFromExistingTags')}:</p>
                  <div className="flex flex-wrap gap-1">
                    {availableTags
                      .filter(tag => !editData.tags.includes(tag))
                      .map(tag => (
                        <Badge
                          key={tag}
                          variant="outline"
                          className="cursor-pointer hover:bg-gray-700 text-xs"
                          onClick={() => addExistingTag(tag)}
                        >
                          {tag}
                        </Badge>
                      ))}
                  </div>
                </div>
              )}
            </div>
          </div>
          
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowEditDialog(false)}
              disabled={isUpdating}
            >
              취소
            </Button>
            <Button onClick={handleEditSave} disabled={isUpdating}>
              {isUpdating ? '저장 중...' : '저장'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Export Dialog */}
      <Dialog open={showExportDialog} onOpenChange={setShowExportDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t('editor.chat.exportDialog')}</DialogTitle>
            <DialogDescription>
              {t('editor.chat.exportDialogDescription')}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            {/* Format */}
            <div>
              <label className="text-sm font-medium mb-2 block">형식</label>
              <Select
                value={exportOptions.format}
                onValueChange={(value: 'markdown' | 'pdf' | 'json') => 
                  setExportOptions(prev => ({ ...prev, format: value }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="markdown">Markdown (.md)</SelectItem>
                  <SelectItem value="pdf">PDF (.pdf)</SelectItem>
                  <SelectItem value="json">JSON (.json)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            {/* Options */}
            <div className="space-y-3">
              <label className="text-sm font-medium block">포함 옵션</label>
              
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="includeMetadata"
                  checked={exportOptions.includeMetadata}
                  onChange={(e) => setExportOptions(prev => ({
                    ...prev,
                    includeMetadata: e.target.checked
                  }))}
                  className="rounded"
                />
                <label htmlFor="includeMetadata" className="text-sm">
                  메타데이터 포함 (날짜, 모드, 태그 등)
                </label>
              </div>
              
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="includeActions"
                  checked={exportOptions.includeActions}
                  onChange={(e) => setExportOptions(prev => ({
                    ...prev,
                    includeActions: e.target.checked
                  }))}
                  className="rounded"
                />
                <label htmlFor="includeActions" className="text-sm">
                  액션 버튼 정보 포함
                </label>
              </div>
            </div>
            
            {/* Date Range */}
            <div>
              <label className="text-sm font-medium mb-2 block">날짜 범위 (선택사항)</label>
              <div className="grid grid-cols-2 gap-2">
                <Input
                  type="date"
                  value={exportOptions.dateRange?.start?.toISOString().split('T')[0] || ''}
                  onChange={(e) => setExportOptions(prev => ({
                    ...prev,
                    dateRange: {
                      start: e.target.value ? new Date(e.target.value) : undefined,
                      end: prev.dateRange?.end
                    }
                  }))}
                  className="text-sm"
                />
                <Input
                  type="date"
                  value={exportOptions.dateRange?.end?.toISOString().split('T')[0] || ''}
                  onChange={(e) => setExportOptions(prev => ({
                    ...prev,
                    dateRange: {
                      start: prev.dateRange?.start,
                      end: e.target.value ? new Date(e.target.value) : undefined
                    }
                  }))}
                  className="text-sm"
                />
              </div>
            </div>
          </div>
          
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowExportDialog(false)}
            >
              취소
            </Button>
            <Button onClick={handleExport}>
              <Download className="w-4 h-4 mr-2" />
              {t('editor.chat.export')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>세션 삭제</DialogTitle>
            <DialogDescription>
              이 대화 세션을 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.
            </DialogDescription>
          </DialogHeader>
          
          <div className="bg-gray-800 p-3 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <MessageCircle className="w-4 h-4 text-gray-400" />
              <span className="font-medium text-sm">{session.title || '제목 없음'}</span>
            </div>
            <div className="text-xs text-gray-500">
              <Calendar className="w-3 h-3 inline mr-1" />
              {new Date(session.created_at).toLocaleDateString()}
              <span className="ml-2 capitalize">{session.mode}</span>
            </div>
          </div>
          
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowDeleteDialog(false)}
              disabled={isDeleting}
            >
              취소
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={isDeleting}
            >
              {isDeleting ? '삭제 중...' : '삭제'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
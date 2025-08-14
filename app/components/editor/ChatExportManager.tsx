/**
 * Chat Export Manager Component
 * Handles chat session exports and download management
 */

import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { 
  Download,
  FileText,
  File,
  Clock,
  CheckCircle,
  XCircle,
  RefreshCw,
  Trash2,
  ExternalLink,
  Calendar,
  FileDown
} from "lucide-react";
import { Button } from "~/components/ui/button";
import { Badge } from "~/components/ui/badge";
import { ScrollArea } from "~/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "~/components/ui/tooltip";
import { cn } from "~/lib/utils";
import { ChatManagementService, type ChatExportOptions } from "~/lib/chat-management-service";
import type { ChatExport } from "~/lib/database.types";

interface ChatExportManagerProps {
  userId: string;
  isOpen: boolean;
  onClose: () => void;
  onExportRequested?: (sessionId: string, options: ChatExportOptions) => void;
}

interface ExportWithProgress extends ChatExport {
  progress?: number;
  estimatedTimeRemaining?: number;
}

export function ChatExportManager({ 
  userId, 
  isOpen, 
  onClose,
  onExportRequested 
}: ChatExportManagerProps) {
  const { t } = useTranslation();
  
  const [exports, setExports] = useState<ExportWithProgress[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshInterval, setRefreshInterval] = useState<NodeJS.Timeout | null>(null);

  // Load user exports
  const loadExports = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const userExports = await ChatManagementService.getUserExports(userId, 50);
      setExports(userExports.map(exp => ({
        ...exp,
        progress: exp.status === 'processing' ? Math.random() * 50 + 25 : undefined // Mock progress
      })));
    } catch (err) {
      console.error('Failed to load exports:', err);
      setError(err instanceof Error ? err.message : 'Failed to load exports');
    } finally {
      setIsLoading(false);
    }
  };

  // Auto-refresh for pending/processing exports
  useEffect(() => {
    if (isOpen) {
      loadExports();
      
      // Set up auto-refresh for active exports
      const hasPendingExports = exports.some(exp => 
        exp.status === 'pending' || exp.status === 'processing'
      );
      
      if (hasPendingExports) {
        const interval = setInterval(loadExports, 3000); // Refresh every 3 seconds
        setRefreshInterval(interval);
        
        return () => {
          clearInterval(interval);
          setRefreshInterval(null);
        };
      }
    }
    
    return () => {
      if (refreshInterval) {
        clearInterval(refreshInterval);
        setRefreshInterval(null);
      }
    };
  }, [isOpen, exports.length]);

  // Clean up interval on unmount
  useEffect(() => {
    return () => {
      if (refreshInterval) {
        clearInterval(refreshInterval);
      }
    };
  }, [refreshInterval]);

  // Handle download
  const handleDownload = async (exportItem: ChatExport) => {
    if (!exportItem.file_url || exportItem.status !== 'completed') {
      return;
    }

    try {
      // For data URLs, create a download link
      if (exportItem.file_url.startsWith('data:')) {
        const link = document.createElement('a');
        link.href = exportItem.file_url;
        link.download = `chat-export-${exportItem.session_id}.${exportItem.export_type}`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } else {
        // For regular URLs, open in new tab
        window.open(exportItem.file_url, '_blank');
      }
    } catch (error) {
      console.error('Failed to download export:', error);
    }
  };

  // Handle delete export
  const handleDeleteExport = async (exportId: string) => {
    try {
      // In a real implementation, you'd call an API to delete the export
      // For now, we'll just remove it from the local state
      setExports(prev => prev.filter(exp => exp.id !== exportId));
    } catch (error) {
      console.error('Failed to delete export:', error);
    }
  };

  // Handle retry export
  const handleRetryExport = async (exportItem: ChatExport) => {
    if (onExportRequested) {
      const options: ChatExportOptions = {
        format: exportItem.export_type,
        includeMetadata: true,
        includeActions: false
      };
      
      onExportRequested(exportItem.session_id, options);
    }
  };

  // Get status icon
  const getStatusIcon = (status: ChatExport['status']) => {
    switch (status) {
      case 'pending':
        return <Clock className="w-4 h-4 text-yellow-400" />;
      case 'processing':
        return <RefreshCw className="w-4 h-4 text-blue-400 animate-spin" />;
      case 'completed':
        return <CheckCircle className="w-4 h-4 text-green-400" />;
      case 'failed':
        return <XCircle className="w-4 h-4 text-red-400" />;
      default:
        return <Clock className="w-4 h-4 text-gray-400" />;
    }
  };

  // Get status text
  const getStatusText = (status: ChatExport['status']) => {
    switch (status) {
      case 'pending':
        return '대기 중';
      case 'processing':
        return '처리 중';
      case 'completed':
        return '완료';
      case 'failed':
        return '실패';
      default:
        return '알 수 없음';
    }
  };

  // Get file type icon
  const getFileTypeIcon = (type: ChatExport['export_type']) => {
    switch (type) {
      case 'markdown':
        return <FileText className="w-4 h-4 text-blue-400" />;
      case 'pdf':
        return <File className="w-4 h-4 text-red-400" />;
      case 'json':
        return <File className="w-4 h-4 text-green-400" />;
      default:
        return <File className="w-4 h-4 text-gray-400" />;
    }
  };

  // Format file size
  const formatFileSize = (bytes: number | null) => {
    if (!bytes) return '알 수 없음';
    
    const units = ['B', 'KB', 'MB', 'GB'];
    let size = bytes;
    let unitIndex = 0;
    
    while (size >= 1024 && unitIndex < units.length - 1) {
      size /= 1024;
      unitIndex++;
    }
    
    return `${size.toFixed(1)} ${units[unitIndex]}`;
  };

  // Format relative time
  const formatRelativeTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    if (diffMins < 1) return '방금 전';
    if (diffMins < 60) return `${diffMins}분 전`;
    if (diffHours < 24) return `${diffHours}시간 전`;
    if (diffDays < 7) return `${diffDays}일 전`;
    
    return date.toLocaleDateString();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-2xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileDown className="w-5 h-5" />
            내보내기 관리
          </DialogTitle>
          <DialogDescription>
            대화 세션 내보내기 기록을 확인하고 다운로드할 수 있습니다.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs">
              총 {exports.length}개
            </Badge>
            {exports.filter(e => e.status === 'completed').length > 0 && (
              <Badge variant="outline" className="text-xs text-green-400">
                완료 {exports.filter(e => e.status === 'completed').length}개
              </Badge>
            )}
            {exports.filter(e => e.status === 'processing').length > 0 && (
              <Badge variant="outline" className="text-xs text-blue-400">
                처리 중 {exports.filter(e => e.status === 'processing').length}개
              </Badge>
            )}
          </div>
          
          <Button
            variant="ghost"
            size="sm"
            onClick={loadExports}
            disabled={isLoading}
            className="text-gray-400 hover:text-white"
          >
            <RefreshCw className={cn("w-4 h-4", isLoading && "animate-spin")} />
          </Button>
        </div>

        <ScrollArea className="h-[400px] pr-4">
          {isLoading && exports.length === 0 ? (
            <div className="text-center py-8">
              <RefreshCw className="w-8 h-8 animate-spin text-gray-400 mx-auto mb-2" />
              <p className="text-sm text-gray-400">내보내기 기록을 불러오는 중...</p>
            </div>
          ) : error ? (
            <div className="text-center py-8">
              <XCircle className="w-8 h-8 text-red-400 mx-auto mb-2" />
              <p className="text-sm text-red-400 mb-2">오류가 발생했습니다</p>
              <p className="text-xs text-gray-500 mb-4">{error}</p>
              <Button variant="outline" size="sm" onClick={loadExports}>
                다시 시도
              </Button>
            </div>
          ) : exports.length === 0 ? (
            <div className="text-center py-8">
              <FileDown className="w-8 h-8 text-gray-400 mx-auto mb-2" />
              <p className="text-sm text-gray-400 mb-1">내보내기 기록이 없습니다</p>
              <p className="text-xs text-gray-500">
                대화 세션을 내보내면 여기에 표시됩니다
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {exports.map((exportItem) => (
                <div
                  key={exportItem.id}
                  className="p-4 bg-gray-800 rounded-lg border border-gray-700"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      {getFileTypeIcon(exportItem.export_type)}
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium text-sm text-white">
                            {exportItem.export_type.toUpperCase()} 내보내기
                          </span>
                          <Badge
                            variant="outline"
                            className={cn(
                              "text-xs h-4 px-1",
                              exportItem.status === 'completed' && "border-green-400 text-green-300",
                              exportItem.status === 'processing' && "border-blue-400 text-blue-300",
                              exportItem.status === 'pending' && "border-yellow-400 text-yellow-300",
                              exportItem.status === 'failed' && "border-red-400 text-red-300"
                            )}
                          >
                            {getStatusText(exportItem.status)}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-4 text-xs text-gray-400">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {formatRelativeTime(exportItem.created_at)}
                          </span>
                          {exportItem.file_size && (
                            <span>{formatFileSize(exportItem.file_size)}</span>
                          )}
                          {exportItem.status === 'completed' && exportItem.expires_at && (
                            <span className="text-yellow-400">
                              {new Date(exportItem.expires_at) > new Date() 
                                ? `${Math.ceil((new Date(exportItem.expires_at).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))}일 후 만료`
                                : '만료됨'
                              }
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-1">
                      {getStatusIcon(exportItem.status)}
                    </div>
                  </div>

                  {/* Progress bar for processing exports */}
                  {exportItem.status === 'processing' && exportItem.progress && (
                    <div className="mb-3">
                      <div className="flex items-center justify-between text-xs text-gray-400 mb-1">
                        <span>처리 중...</span>
                        <span>{Math.round(exportItem.progress)}%</span>
                      </div>
                      <div className="w-full bg-gray-700 rounded-full h-1.5">
                        <div
                          className="bg-blue-500 h-1.5 rounded-full transition-all duration-300"
                          style={{ width: `${exportItem.progress}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Error message */}
                  {exportItem.status === 'failed' && exportItem.error_message && (
                    <div className="mb-3 p-2 bg-red-900/20 border border-red-800 rounded text-xs text-red-300">
                      {exportItem.error_message}
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex items-center justify-between">
                    <div className="text-xs text-gray-500">
                      세션 ID: {exportItem.session_id.slice(0, 8)}...
                    </div>
                    
                    <div className="flex items-center gap-2">
                      {exportItem.status === 'completed' && exportItem.file_url && (
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDownload(exportItem)}
                                className="h-7 px-2 text-green-400 hover:text-green-300"
                              >
                                <Download className="w-3 h-3" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>다운로드</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      )}
                      
                      {exportItem.status === 'failed' && (
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleRetryExport(exportItem)}
                                className="h-7 px-2 text-blue-400 hover:text-blue-300"
                              >
                                <RefreshCw className="w-3 h-3" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>다시 시도</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      )}
                      
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteExport(exportItem.id)}
                              className="h-7 px-2 text-red-400 hover:text-red-300"
                            >
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>삭제</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>

        <div className="flex justify-end pt-4 border-t border-gray-700">
          <Button variant="outline" onClick={onClose}>
            닫기
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
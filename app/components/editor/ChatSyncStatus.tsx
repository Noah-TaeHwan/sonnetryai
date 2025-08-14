/**
 * Chat Sync Status Component
 * Displays real-time synchronization status and handles conflicts
 */

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Wifi,
  WifiOff,
  Cloud,
  CloudOff,
  AlertTriangle,
  CheckCircle,
  Clock,
  Users,
  RefreshCw,
  X,
  ChevronDown,
  ChevronUp,
  Zap,
  Signal
} from 'lucide-react';
import { Button } from '~/components/ui/button';
import { Badge } from '~/components/ui/badge';
import { Progress } from '~/components/ui/progress';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '~/components/ui/collapsible';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '~/components/ui/tooltip';
import { cn } from '~/lib/utils';
import type { ChatRealtimeSyncState } from '~/hooks/useChatRealtimeSync';

interface ChatSyncStatusProps {
  syncState: ChatRealtimeSyncState;
  onForceSyncOfflineMessages?: () => Promise<void>;
  onClearOfflineMessages?: () => void;
  className?: string;
  compact?: boolean;
}

export function ChatSyncStatus({
  syncState,
  onForceSyncOfflineMessages,
  onClearOfflineMessages,
  className,
  compact = false
}: ChatSyncStatusProps) {
  const { t } = useTranslation();
  const [isExpanded, setIsExpanded] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  const {
    isConnected,
    isOnline,
    offlineMessageCount,
    activeUsers,
    typingUsers,
    lastSyncTime,
    conflictCount,
    syncState: detailedSyncState
  } = syncState;

  const handleForceSync = async () => {
    if (!onForceSyncOfflineMessages) return;
    
    setIsSyncing(true);
    try {
      await onForceSyncOfflineMessages();
    } catch (error) {
      console.error('Failed to force sync:', error);
    } finally {
      setIsSyncing(false);
    }
  };

  const getConnectionStatus = () => {
    if (!isOnline) {
      return {
        icon: WifiOff,
        color: 'text-red-400',
        bgColor: 'bg-red-500/10',
        label: t('chat.sync.offline'),
        description: t('chat.sync.offlineDescription')
      };
    }
    
    if (!isConnected) {
      return {
        icon: CloudOff,
        color: 'text-yellow-400',
        bgColor: 'bg-yellow-500/10',
        label: t('chat.sync.connecting'),
        description: t('chat.sync.connectingDescription')
      };
    }
    
    return {
      icon: isConnected ? CheckCircle : Cloud,
      color: 'text-green-400',
      bgColor: 'bg-green-500/10',
      label: t('chat.sync.connected'),
      description: t('chat.sync.connectedDescription')
    };
  };

  const connectionStatus = getConnectionStatus();
  const ConnectionIcon = connectionStatus.icon;

  const formatLastSyncTime = (time: Date | null) => {
    if (!time) return t('chat.sync.neverSynced');
    
    const now = new Date();
    const diff = now.getTime() - time.getTime();
    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    
    if (seconds < 60) return t('chat.sync.justNow');
    if (minutes < 60) return t('chat.sync.minutesAgo', { count: minutes });
    if (hours < 24) return t('chat.sync.hoursAgo', { count: hours });
    return time.toLocaleDateString();
  };

  const getConnectionQuality = () => {
    if (!('connection' in navigator)) return null;
    
    const connection = (navigator as any).connection;
    const effectiveType = connection?.effectiveType;
    
    switch (effectiveType) {
      case 'slow-2g':
        return { label: 'Slow', color: 'text-red-400', strength: 1 };
      case '2g':
        return { label: '2G', color: 'text-orange-400', strength: 2 };
      case '3g':
        return { label: '3G', color: 'text-yellow-400', strength: 3 };
      case '4g':
        return { label: '4G', color: 'text-green-400', strength: 4 };
      default:
        return { label: 'Unknown', color: 'text-gray-400', strength: 0 };
    }
  };

  const connectionQuality = getConnectionQuality();

  if (compact) {
    return (
      <TooltipProvider>
        <div className={cn("flex items-center gap-2", className)}>
          <Tooltip>
            <TooltipTrigger asChild>
              <div className={cn(
                "flex items-center gap-1 px-2 py-1 rounded-md text-xs",
                connectionStatus.bgColor
              )}>
                <ConnectionIcon className={cn("w-3 h-3", connectionStatus.color)} />
                {offlineMessageCount > 0 && (
                  <Badge variant="secondary" className="h-4 px-1 text-xs">
                    {offlineMessageCount}
                  </Badge>
                )}
              </div>
            </TooltipTrigger>
            <TooltipContent>
              <div className="text-sm">
                <div className="font-medium">{connectionStatus.label}</div>
                <div className="text-gray-400">{connectionStatus.description}</div>
                {offlineMessageCount > 0 && (
                  <div className="text-yellow-400 mt-1">
                    {t('chat.sync.offlineMessages', { count: offlineMessageCount })}
                  </div>
                )}
              </div>
            </TooltipContent>
          </Tooltip>
          
          {typingUsers.size > 0 && (
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="flex items-center gap-1 text-xs text-purple-400">
                  <div className="flex space-x-1">
                    <div className="w-1 h-1 bg-purple-400 rounded-full animate-bounce" />
                    <div className="w-1 h-1 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                    <div className="w-1 h-1 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                  </div>
                </div>
              </TooltipTrigger>
              <TooltipContent>
                <div className="text-sm">
                  {t('chat.sync.usersTyping', { count: typingUsers.size })}
                </div>
              </TooltipContent>
            </Tooltip>
          )}
        </div>
      </TooltipProvider>
    );
  }

  return (
    <div className={cn("border border-white/[0.08] rounded-lg", className)}>
      <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
        <CollapsibleTrigger asChild>
          <Button
            variant="ghost"
            className="w-full justify-between p-3 h-auto"
          >
            <div className="flex items-center gap-3">
              <div className={cn(
                "flex items-center justify-center w-8 h-8 rounded-full",
                connectionStatus.bgColor
              )}>
                <ConnectionIcon className={cn("w-4 h-4", connectionStatus.color)} />
              </div>
              
              <div className="flex flex-col items-start">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">{connectionStatus.label}</span>
                  {connectionQuality && (
                    <div className="flex items-center gap-1">
                      <Signal className={cn("w-3 h-3", connectionQuality.color)} />
                      <span className={cn("text-xs", connectionQuality.color)}>
                        {connectionQuality.label}
                      </span>
                    </div>
                  )}
                </div>
                <span className="text-xs text-gray-400">
                  {formatLastSyncTime(lastSyncTime)}
                </span>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              {offlineMessageCount > 0 && (
                <Badge variant="secondary" className="bg-yellow-500/20 text-yellow-300">
                  {offlineMessageCount} offline
                </Badge>
              )}
              
              {conflictCount > 0 && (
                <Badge variant="secondary" className="bg-red-500/20 text-red-300">
                  {conflictCount} conflicts
                </Badge>
              )}
              
              {activeUsers.length > 1 && (
                <Badge variant="secondary" className="bg-blue-500/20 text-blue-300">
                  <Users className="w-3 h-3 mr-1" />
                  {activeUsers.length}
                </Badge>
              )}
              
              {isExpanded ? (
                <ChevronUp className="w-4 h-4 text-gray-400" />
              ) : (
                <ChevronDown className="w-4 h-4 text-gray-400" />
              )}
            </div>
          </Button>
        </CollapsibleTrigger>
        
        <CollapsibleContent>
          <div className="px-3 pb-3 space-y-3 border-t border-white/[0.08] pt-3">
            {/* Connection Details */}
            <div className="space-y-2">
              <h4 className="text-sm font-medium text-gray-300">
                {t('chat.sync.connectionDetails')}
              </h4>
              
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-gray-400">{t('chat.sync.status')}:</span>
                  <span className={connectionStatus.color}>{connectionStatus.label}</span>
                </div>
                
                <div className="flex justify-between">
                  <span className="text-gray-400">{t('chat.sync.activeUsers')}:</span>
                  <span className="text-white">{activeUsers.length}</span>
                </div>
                
                {connectionQuality && (
                  <div className="flex justify-between">
                    <span className="text-gray-400">{t('chat.sync.quality')}:</span>
                    <span className={connectionQuality.color}>{connectionQuality.label}</span>
                  </div>
                )}
                
                <div className="flex justify-between">
                  <span className="text-gray-400">{t('chat.sync.lastSync')}:</span>
                  <span className="text-white">{formatLastSyncTime(lastSyncTime)}</span>
                </div>
              </div>
            </div>
            
            {/* Typing Indicators */}
            {typingUsers.size > 0 && (
              <div className="space-y-2">
                <h4 className="text-sm font-medium text-gray-300">
                  {t('chat.sync.currentlyTyping')}
                </h4>
                <div className="flex items-center gap-2 text-xs text-purple-400">
                  <div className="flex space-x-1">
                    <div className="w-1 h-1 bg-purple-400 rounded-full animate-bounce" />
                    <div className="w-1 h-1 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                    <div className="w-1 h-1 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                  </div>
                  <span>{t('chat.sync.usersTyping', { count: typingUsers.size })}</span>
                </div>
              </div>
            )}
            
            {/* Offline Messages */}
            {offlineMessageCount > 0 && (
              <div className="space-y-2">
                <h4 className="text-sm font-medium text-gray-300">
                  {t('chat.sync.offlineMessages')}
                </h4>
                
                <div className="flex items-center justify-between p-2 bg-yellow-500/10 rounded-md">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-yellow-400" />
                    <span className="text-sm text-yellow-300">
                      {t('chat.sync.offlineMessagesCount', { count: offlineMessageCount })}
                    </span>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={handleForceSync}
                      disabled={isSyncing || !isOnline}
                      className="h-6 px-2 text-xs text-yellow-300 hover:text-yellow-200"
                    >
                      {isSyncing ? (
                        <RefreshCw className="w-3 h-3 animate-spin" />
                      ) : (
                        <Zap className="w-3 h-3" />
                      )}
                      {t('chat.sync.syncNow')}
                    </Button>
                    
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={onClearOfflineMessages}
                      className="h-6 px-2 text-xs text-red-300 hover:text-red-200"
                    >
                      <X className="w-3 h-3" />
                      {t('chat.sync.clear')}
                    </Button>
                  </div>
                </div>
              </div>
            )}
            
            {/* Conflicts */}
            {conflictCount > 0 && (
              <div className="space-y-2">
                <h4 className="text-sm font-medium text-gray-300">
                  {t('chat.sync.conflicts')}
                </h4>
                
                <div className="flex items-center justify-between p-2 bg-red-500/10 rounded-md">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-red-400" />
                    <span className="text-sm text-red-300">
                      {t('chat.sync.conflictsResolved', { count: conflictCount })}
                    </span>
                  </div>
                </div>
              </div>
            )}
            
            {/* Sync Progress */}
            {isSyncing && (
              <div className="space-y-2">
                <h4 className="text-sm font-medium text-gray-300">
                  {t('chat.sync.syncing')}
                </h4>
                
                <div className="space-y-1">
                  <Progress value={undefined} className="h-1" />
                  <span className="text-xs text-gray-400">
                    {t('chat.sync.syncingMessages')}
                  </span>
                </div>
              </div>
            )}
            
            {/* Debug Info (only in development) */}
            {process.env.NODE_ENV === 'development' && detailedSyncState && (
              <details className="text-xs">
                <summary className="cursor-pointer text-gray-400 hover:text-gray-300">
                  Debug Info
                </summary>
                <pre className="mt-2 p-2 bg-gray-800/50 rounded text-xs overflow-auto">
                  {JSON.stringify(detailedSyncState, null, 2)}
                </pre>
              </details>
            )}
          </div>
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}

/**
 * Compact sync indicator for use in headers or toolbars
 */
export function ChatSyncIndicator({
  syncState,
  className
}: {
  syncState: ChatRealtimeSyncState;
  className?: string;
}) {
  return (
    <ChatSyncStatus
      syncState={syncState}
      className={className}
      compact={true}
    />
  );
}
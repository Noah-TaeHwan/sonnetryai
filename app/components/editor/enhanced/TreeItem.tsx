/**
 * TreeItem Component
 * 
 * TreeView의 개별 아이템 (Part, Chapter, Scene) 렌더링
 */

import { memo } from 'react';
import { motion } from 'framer-motion';
import { ChevronRight, ChevronDown, FileText, Book, Bookmark } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import type { TreeNode } from './TreeView';
import { ProgressTracker } from '~/utils/progress-tracker';
import { ProgressIndicator } from './ProgressIndicator';
import { cn } from '~/lib/utils';

interface TreeItemProps {
  node: TreeNode;
  isSelected: boolean;
  isFocused: boolean;
  isCurrent: boolean;
  showProgress: boolean;
  onToggleExpansion: (nodeId: string) => void;
  onSelect: (nodeId: string) => void;
  onMouseEnter?: () => void;
  className?: string;
}

export const TreeItem = memo(function TreeItem({
  node,
  isSelected,
  isFocused,
  isCurrent,
  showProgress,
  onToggleExpansion,
  onSelect,
  onMouseEnter,
  className = ''
}: TreeItemProps) {
  const { t } = useTranslation();

  // 아이콘 선택
  const getIcon = () => {
    switch (node.type) {
      case 'part':
        return <Book className="w-4 h-4" />;
      case 'chapter':
        return <FileText className="w-4 h-4" />;
      case 'scene':
        return <Bookmark className="w-4 h-4" />;
      default:
        return <FileText className="w-4 h-4" />;
    }
  };

  // 상태별 스타일링
  const getStatusStyles = () => {
    if (isCurrent) {
      return 'bg-blue-500/20 border-l-2 border-l-blue-500';
    }
    if (isSelected) {
      return 'bg-white/[0.08]';
    }
    if (isFocused) {
      return 'bg-white/[0.05] ring-1 ring-blue-500/50';
    }
    return 'hover:bg-white/[0.03]';
  };

  // 텍스트 색상
  const getTextColor = () => {
    if (isCurrent) return 'text-blue-400';
    if (isSelected) return 'text-white';
    return 'text-white/80';
  };

  // 진행률 표시
  const getProgressInfo = () => {
    if (!showProgress || node.type === 'scene') return null;

    const progress = node.progress || 0;
    const indicator = node.status ? ProgressTracker.getVisualIndicator(node.status) : '';

    return { progress, indicator };
  };

  // 확장/축소 버튼
  const ExpansionButton = () => {
    if (!node.isExpandable) {
      return <div className="w-4 h-4" />; // 빈 공간 유지
    }

    return (
      <motion.button
        className={cn(
          "flex items-center justify-center w-4 h-4 rounded hover:bg-white/[0.1] transition-colors",
          node.isExpanded ? "text-white/80" : "text-white/60"
        )}
        onClick={(e) => {
          e.stopPropagation();
          onToggleExpansion(node.id);
        }}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.95 }}
        aria-label={
          node.isExpanded 
            ? t('editor.project.collapse') 
            : t('editor.project.expand')
        }
      >
        {node.isExpanded ? (
          <ChevronDown className="w-3 h-3" />
        ) : (
          <ChevronRight className="w-3 h-3" />
        )}
      </motion.button>
    );
  };

  const progressInfo = getProgressInfo();

  return (
    <motion.div
      className={cn(
        "flex items-center w-full px-2 py-2 rounded-md cursor-pointer transition-all duration-150",
        getStatusStyles(),
        className
      )}
      style={{ paddingLeft: `${8 + node.level * 16}px` }}
      onClick={() => onSelect(node.id)}
      onMouseEnter={onMouseEnter}
      role="treeitem"
      aria-expanded={node.isExpandable ? node.isExpanded : undefined}
      aria-selected={isSelected}
      aria-current={isCurrent ? 'page' : undefined}
      tabIndex={-1}
      whileHover={{ x: 2 }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
    >
      {/* 확장/축소 버튼 */}
      <ExpansionButton />

      {/* 아이콘 */}
      <div className={cn("ml-2 flex-shrink-0", getTextColor())}>
        {getIcon()}
      </div>

      {/* 제목 */}
      <span 
        className={cn(
          "ml-2 flex-1 text-sm font-medium truncate",
          getTextColor()
        )}
        title={node.title}
      >
        {node.title}
      </span>

      {/* 진행률 표시 */}
      {progressInfo && (
        <div className="ml-2 flex items-center space-x-2 flex-shrink-0">
          <ProgressIndicator
            progress={progressInfo.progress}
            indicator={progressInfo.indicator}
            size="sm"
          />
          
          {/* 진행률 퍼센트 (Part에만 표시) */}
          {node.type === 'part' && (
            <span className="text-xs text-white/50 min-w-[2rem] text-right">
              {Math.round(progressInfo.progress)}%
            </span>
          )}
          
          {/* 챕터 상태 표시 */}
          {node.type === 'chapter' && node.status && (
            <span 
              className="text-xs text-white/50"
              title={
                node.status === 'current' ? t('editor.status.current') :
                node.status === 'completed' ? t('editor.status.completed') :
                t('editor.status.incomplete')
              }
            >
              {progressInfo.indicator}
            </span>
          )}
        </div>
      )}

      {/* 단어 수 (Chapter에만 표시) */}
      {node.type === 'chapter' && 'wordCount' in node.data && (
        <div className="ml-2 text-xs text-white/40 min-w-[3rem] text-right">
          {node.data.wordCount.toLocaleString()}
        </div>
      )}

      {/* 액션 버튼 영역 (호버 시 표시) */}
      <div className="ml-2 opacity-0 group-hover:opacity-100 transition-opacity">
        {/* TODO: 컨텍스트 메뉴 버튼 */}
      </div>
    </motion.div>
  );
});

// 성능 최적화를 위한 비교 함수
TreeItem.displayName = 'TreeItem';
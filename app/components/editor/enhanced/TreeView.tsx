/**
 * Enhanced TreeView Component
 * 
 * SonnetryAI 사이드바용 계층적 프로젝트 구조 뷰
 * - 가상 스크롤링 지원
 * - 키보드 네비게이션
 * - 진행률 시각화
 * - 드래그앤드롭 준비
 */

import { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { useHotkeys } from 'react-hotkeys-hook';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronRight, ChevronDown, Plus, MoreHorizontal } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import type { 
  ProjectStructure, 
  Part, 
  Chapter, 
  Scene, 
  StructureChange 
} from '~/types/project';
import { ProgressTracker } from '~/utils/progress-tracker';
import { TreeItem } from './TreeItem';
import { ProgressIndicator } from './ProgressIndicator';

// TreeView 전용 타입
export interface TreeNode {
  id: string;
  type: 'part' | 'chapter' | 'scene';
  title: string;
  level: number;
  isExpandable: boolean;
  isExpanded: boolean;
  parentId?: string;
  data: Part | Chapter | Scene;
  progress?: number;
  status?: 'current' | 'completed' | 'incomplete';
}

export interface TreeViewProps {
  project: ProjectStructure;
  currentItemId?: string;
  onNavigate: (itemId: string, itemType: 'part' | 'chapter' | 'scene') => void;
  onStructureChange: (change: StructureChange) => void;
  className?: string;
  height?: number;
  enableVirtualScrolling?: boolean;
  enableKeyboardNavigation?: boolean;
  showProgress?: boolean;
}

export function TreeView({
  project,
  currentItemId,
  onNavigate,
  onStructureChange,
  className = '',
  height = 400,
  enableVirtualScrolling = true,
  enableKeyboardNavigation = true,
  showProgress = true
}: TreeViewProps) {
  const { t } = useTranslation();
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set());
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(currentItemId || null);
  const [focusedNodeId, setFocusedNodeId] = useState<string | null>(null);
  
  const parentRef = useRef<HTMLDivElement>(null);
  const [isKeyboardMode, setIsKeyboardMode] = useState(false);

  // 트리 노드 데이터 평면화
  const treeNodes = useMemo(() => {
    const nodes: TreeNode[] = [];
    
    project.parts.forEach((part, partIndex) => {
      const partId = part.id;
      const isPartExpanded = expandedNodes.has(partId);
      
      // Part 노드 추가
      nodes.push({
        id: partId,
        type: 'part',
        title: part.title,
        level: 0,
        isExpandable: part.chapters.length > 0,
        isExpanded: isPartExpanded,
        data: part,
        progress: ProgressTracker.calculatePartProgress(part)
      });

      // Part가 확장된 경우 Chapter들 추가
      if (isPartExpanded) {
        part.chapters.forEach((chapter, chapterIndex) => {
          const chapterId = chapter.id;
          const isChapterExpanded = expandedNodes.has(chapterId);
          
          nodes.push({
            id: chapterId,
            type: 'chapter',
            title: chapter.title,
            level: 1,
            isExpandable: (chapter.scenes?.length || 0) > 0,
            isExpanded: isChapterExpanded,
            parentId: partId,
            data: chapter,
            progress: ProgressTracker.calculateChapterProgress(chapter),
            status: chapter.status
          });

          // Chapter가 확장된 경우 Scene들 추가
          if (isChapterExpanded && chapter.scenes) {
            chapter.scenes.forEach((scene, sceneIndex) => {
              nodes.push({
                id: scene.id,
                type: 'scene',
                title: scene.title,
                level: 2,
                isExpandable: false,
                isExpanded: false,
                parentId: chapterId,
                data: scene
              });
            });
          }
        });
      }
    });

    return nodes;
  }, [project, expandedNodes]);

  // 가상 스크롤링 설정
  const rowVirtualizer = useVirtualizer({
    count: treeNodes.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 48, // 기본 행 높이
    overscan: 5
  });

  // 노드 확장/축소 토글
  const toggleExpansion = useCallback((nodeId: string) => {
    setExpandedNodes(prev => {
      const newSet = new Set(prev);
      if (newSet.has(nodeId)) {
        newSet.delete(nodeId);
      } else {
        newSet.add(nodeId);
      }
      return newSet;
    });
  }, []);

  // 노드 선택
  const selectNode = useCallback((nodeId: string) => {
    const node = treeNodes.find(n => n.id === nodeId);
    if (!node) return;

    setSelectedNodeId(nodeId);
    onNavigate(nodeId, node.type);
  }, [treeNodes, onNavigate]);

  // 키보드 네비게이션
  const handleKeyboardNavigation = useCallback((direction: 'up' | 'down') => {
    if (!enableKeyboardNavigation) return;

    setIsKeyboardMode(true);
    const currentIndex = focusedNodeId 
      ? treeNodes.findIndex(n => n.id === focusedNodeId)
      : selectedNodeId 
        ? treeNodes.findIndex(n => n.id === selectedNodeId)
        : 0;

    let newIndex;
    if (direction === 'up') {
      newIndex = Math.max(0, currentIndex - 1);
    } else {
      newIndex = Math.min(treeNodes.length - 1, currentIndex + 1);
    }

    const newNode = treeNodes[newIndex];
    if (newNode) {
      setFocusedNodeId(newNode.id);
      
      // 가상 스크롤러의 뷰포트로 스크롤
      rowVirtualizer.scrollToIndex(newIndex, { align: 'auto' });
    }
  }, [treeNodes, focusedNodeId, selectedNodeId, enableKeyboardNavigation, rowVirtualizer]);

  // 키보드 단축키 설정
  useHotkeys('arrowup', () => handleKeyboardNavigation('up'), { preventDefault: true });
  useHotkeys('arrowdown', () => handleKeyboardNavigation('down'), { preventDefault: true });
  useHotkeys('space', () => {
    if (focusedNodeId) {
      const node = treeNodes.find(n => n.id === focusedNodeId);
      if (node?.isExpandable) {
        toggleExpansion(focusedNodeId);
      }
    }
  }, { preventDefault: true });
  useHotkeys('enter', () => {
    if (focusedNodeId) {
      selectNode(focusedNodeId);
    }
  }, { preventDefault: true });

  // 마우스 클릭 시 키보드 모드 해제
  const handleMouseInteraction = useCallback(() => {
    setIsKeyboardMode(false);
    setFocusedNodeId(null);
  }, []);

  // currentItemId 변경 시 선택 동기화
  useEffect(() => {
    if (currentItemId) {
      setSelectedNodeId(currentItemId);
    }
  }, [currentItemId]);

  // 렌더링 함수
  const renderRow = useCallback((virtualRow: any) => {
    const node = treeNodes[virtualRow.index];
    if (!node) return null;

    const isSelected = node.id === selectedNodeId;
    const isFocused = node.id === focusedNodeId && isKeyboardMode;
    const isCurrent = node.status === 'current';

    return (
      <motion.div
        key={node.id}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: virtualRow.size,
          transform: `translateY(${virtualRow.start}px)`
        }}
        initial={{ opacity: 0, x: -10 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -10 }}
        transition={{ duration: 0.15, ease: 'easeOut' }}
      >
        <TreeItem
          node={node}
          isSelected={isSelected}
          isFocused={isFocused}
          isCurrent={isCurrent}
          showProgress={showProgress}
          onToggleExpansion={toggleExpansion}
          onSelect={selectNode}
          onMouseEnter={handleMouseInteraction}
          className="h-12"
        />
      </motion.div>
    );
  }, [
    treeNodes, 
    selectedNodeId, 
    focusedNodeId, 
    isKeyboardMode, 
    showProgress, 
    toggleExpansion, 
    selectNode, 
    handleMouseInteraction
  ]);

  // 비가상화 렌더링 (작은 리스트용)
  const renderNonVirtual = () => (
    <div className="space-y-1">
      <AnimatePresence>
        {treeNodes.map((node, index) => {
          const isSelected = node.id === selectedNodeId;
          const isFocused = node.id === focusedNodeId && isKeyboardMode;
          const isCurrent = node.status === 'current';

          return (
            <motion.div
              key={node.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.15, ease: 'easeOut', delay: index * 0.02 }}
            >
              <TreeItem
                node={node}
                isSelected={isSelected}
                isFocused={isFocused}
                isCurrent={isCurrent}
                showProgress={showProgress}
                onToggleExpansion={toggleExpansion}
                onSelect={selectNode}
                onMouseEnter={handleMouseInteraction}
                className="h-12"
              />
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );

  return (
    <div 
      className={`tree-view ${className}`}
      role="tree"
      aria-label={t('editor.project.explorer')}
      tabIndex={enableKeyboardNavigation ? 0 : -1}
    >
      {/* 헤더 */}
      <div className="flex items-center justify-between p-3 border-b border-white/[0.08]">
        <h3 className="text-sm font-medium text-white/90">
          {t('editor.project.explorer')}
        </h3>
        <button
          className="p-1 rounded hover:bg-white/[0.05] transition-colors"
          onClick={() => {
            // TODO: 새 챕터 생성 다이얼로그 열기
            console.log('Add new chapter');
          }}
          aria-label={t('editor.project.newChapter')}
        >
          <Plus className="w-4 h-4 text-white/70" />
        </button>
      </div>

      {/* 트리 컨텐츠 */}
      <div className="p-2">
        {enableVirtualScrolling && treeNodes.length > 20 ? (
          <div 
            ref={parentRef} 
            style={{ height, overflow: 'auto' }}
            className="scrollbar-invisible"
          >
            <div
              style={{
                height: rowVirtualizer.getTotalSize(),
                width: '100%',
                position: 'relative'
              }}
            >
              {rowVirtualizer.getVirtualItems().map(renderRow)}
            </div>
          </div>
        ) : (
          <div style={{ maxHeight: height, overflow: 'auto' }} className="scrollbar-invisible">
            {renderNonVirtual()}
          </div>
        )}
      </div>

      {/* 빈 상태 */}
      {treeNodes.length === 0 && (
        <div className="flex flex-col items-center justify-center p-8 text-center">
          <div className="text-white/40 mb-2">📝</div>
          <p className="text-sm text-white/60 mb-4">
            {t('editor.project.empty')}
          </p>
          <button
            className="px-3 py-1.5 text-xs bg-blue-600 hover:bg-blue-700 rounded transition-colors"
            onClick={() => {
              // TODO: Smart Import 또는 새 챕터 생성
              console.log('Create first chapter');
            }}
          >
            {t('editor.project.createFirst')}
          </button>
        </div>
      )}
    </div>
  );
}
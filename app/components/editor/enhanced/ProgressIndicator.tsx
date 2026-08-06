/**
 * ProgressIndicator Component
 * 
 * 진행률을 시각적으로 표시하는 컴포넌트
 * 다양한 크기와 스타일 지원
 */

import { memo } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle, Circle, DotIcon } from 'lucide-react';
import type { ProgressIndicator as ProgressIndicatorType } from '~/types/project';
import { ProgressTracker } from '~/utils/progress-tracker';
import { cn } from '~/lib/utils';

interface ProgressIndicatorProps {
  progress: number; // 0-100
  indicator?: ProgressIndicatorType;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  showPercentage?: boolean;
  showBar?: boolean;
  className?: string;
}

export const ProgressIndicator = memo(function ProgressIndicator({
  progress,
  indicator,
  size = 'sm',
  showPercentage = false,
  showBar = false,
  className = ''
}: ProgressIndicatorProps) {
  
  // 크기별 스타일 설정
  const sizeStyles = {
    xs: {
      icon: 'w-3 h-3',
      bar: 'h-1',
      text: 'text-xs'
    },
    sm: {
      icon: 'w-4 h-4',
      bar: 'h-1.5',
      text: 'text-xs'
    },
    md: {
      icon: 'w-5 h-5',
      bar: 'h-2',
      text: 'text-sm'
    },
    lg: {
      icon: 'w-6 h-6',
      bar: 'h-3',
      text: 'text-base'
    }
  };

  const styles = sizeStyles[size];

  // 진행률에 따른 색상 선택
  const getProgressColor = () => {
    if (progress >= 100) return 'text-green-500';
    if (progress >= 75) return 'text-blue-500';
    if (progress >= 50) return 'text-yellow-500';
    if (progress >= 25) return 'text-orange-500';
    return 'text-red-500';
  };

  const getProgressBarColor = () => {
    if (progress >= 100) return 'bg-green-500';
    if (progress >= 75) return 'bg-blue-500';
    if (progress >= 50) return 'bg-yellow-500';
    if (progress >= 25) return 'bg-orange-500';
    return 'bg-red-500';
  };

  // 아이콘 렌더링
  const renderIcon = () => {
    if (!indicator) return null;

    const iconClass = cn(styles.icon, getProgressColor());

    switch (indicator) {
      case '✓':
        return (
          <motion.div
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 500, damping: 25 }}
          >
            <CheckCircle className={iconClass} />
          </motion.div>
        );
      case '•':
        return (
          <motion.div
            animate={{ 
              scale: [1, 1.1, 1],
              opacity: [0.7, 1, 0.7]
            }}
            transition={{ 
              duration: 2,
              repeat: Infinity,
              ease: "easeInOut"
            }}
          >
            <DotIcon className={cn(iconClass, 'fill-current')} />
          </motion.div>
        );
      case '○':
        return <Circle className={cn(iconClass, 'opacity-50')} />;
      default:
        return null;
    }
  };

  // 진행률 바 렌더링
  const renderProgressBar = () => {
    if (!showBar) return null;

    return (
      <div className={cn("w-full bg-white/[0.1] rounded-full overflow-hidden", styles.bar)}>
        <motion.div
          className={cn("h-full rounded-full", getProgressBarColor())}
          initial={{ width: 0 }}
          animate={{ width: `${Math.min(progress, 100)}%` }}
          transition={{ 
            duration: 0.8, 
            ease: "easeOut",
            delay: 0.1
          }}
        />
      </div>
    );
  };

  // 퍼센트 텍스트 렌더링
  const renderPercentage = () => {
    if (!showPercentage) return null;

    return (
      <motion.span
        className={cn(styles.text, getProgressColor(), "font-medium")}
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        {Math.round(progress)}%
      </motion.span>
    );
  };

  return (
    <div className={cn("flex items-center space-x-1", className)}>
      {/* 상태 아이콘 */}
      {renderIcon()}
      
      {/* 진행률 바 */}
      {renderProgressBar()}
      
      {/* 퍼센트 표시 */}
      {renderPercentage()}
    </div>
  );
});

ProgressIndicator.displayName = 'ProgressIndicator';
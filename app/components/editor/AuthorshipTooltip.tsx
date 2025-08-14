import { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { AuthorshipType } from '~/lib/database.types';

interface AuthorshipTooltipProps {
  authorshipType: AuthorshipType;
  aiModel?: string;
  confidence?: number;
  timestamp: string;
  visible: boolean;
  position: { x: number; y: number };
}

export function AuthorshipTooltip({
  authorshipType,
  aiModel,
  confidence,
  timestamp,
  visible,
  position
}: AuthorshipTooltipProps) {
  const { t } = useTranslation();
  const tooltipRef = useRef<HTMLDivElement>(null);
  const [adjustedPosition, setAdjustedPosition] = useState(position);

  // Adjust position to keep tooltip in viewport
  useEffect(() => {
    if (!visible || !tooltipRef.current) return;

    const tooltip = tooltipRef.current;
    const rect = tooltip.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    let { x, y } = position;

    // Adjust horizontal position
    if (x + rect.width > viewportWidth - 10) {
      x = viewportWidth - rect.width - 10;
    }
    if (x < 10) {
      x = 10;
    }

    // Adjust vertical position
    if (y - rect.height < 10) {
      y = position.y + 30; // Show below cursor instead
    }

    setAdjustedPosition({ x, y });
  }, [visible, position]);

  const getAuthorshipLabel = (type: AuthorshipType): string => {
    switch (type) {
      case 'human':
        return t('authorship.human');
      case 'ai_assisted':
        return t('authorship.aiAssisted');
      case 'ai_generated':
        return t('authorship.aiGenerated');
      default:
        return t('authorship.unknown');
    }
  };

  const getConfidenceLabel = (score?: number): string => {
    if (score === undefined) return '';
    
    const percentage = Math.round(score * 100);
    if (percentage >= 80) return t('authorship.highConfidence');
    if (percentage >= 60) return t('authorship.mediumConfidence');
    return t('authorship.lowConfidence');
  };

  const formatTimestamp = (timestamp: string): string => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMinutes = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMinutes / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMinutes < 1) return t('authorship.justNow');
    if (diffMinutes < 60) return t('authorship.minutesAgo', { count: diffMinutes });
    if (diffHours < 24) return t('authorship.hoursAgo', { count: diffHours });
    if (diffDays < 7) return t('authorship.daysAgo', { count: diffDays });
    
    return date.toLocaleDateString();
  };

  if (!visible) return null;

  return (
    <div
      ref={tooltipRef}
      className="authorship-tooltip"
      style={{
        left: adjustedPosition.x,
        top: adjustedPosition.y - 10,
        position: 'fixed',
        zIndex: 1000
      }}
    >
      <div className="authorship-tooltip-content">
        <div className="authorship-tooltip-header">
          <span className="authorship-tooltip-type">
            {getAuthorshipLabel(authorshipType)}
          </span>
          {confidence !== undefined && (
            <span className="authorship-tooltip-confidence">
              {Math.round(confidence * 100)}%
            </span>
          )}
        </div>
        
        {aiModel && (
          <div className="authorship-tooltip-model">
            {t('authorship.model')}: {aiModel}
          </div>
        )}
        
        {confidence !== undefined && (
          <div className="authorship-tooltip-confidence-label">
            {getConfidenceLabel(confidence)}
          </div>
        )}
        
        <div className="authorship-tooltip-timestamp">
          {formatTimestamp(timestamp)}
        </div>
      </div>
    </div>
  );
}

// Hook for managing tooltip state
export function useAuthorshipTooltip() {
  const [tooltip, setTooltip] = useState<{
    visible: boolean;
    authorshipType: AuthorshipType;
    aiModel?: string;
    confidence?: number;
    timestamp: string;
    position: { x: number; y: number };
  }>({
    visible: false,
    authorshipType: 'human',
    timestamp: '',
    position: { x: 0, y: 0 }
  });

  const showTooltip = (
    element: HTMLElement,
    event: MouseEvent
  ) => {
    const authorshipType = element.getAttribute('data-author') as AuthorshipType;
    const aiModel = element.getAttribute('data-ai-model') || undefined;
    const confidence = element.getAttribute('data-confidence') 
      ? parseFloat(element.getAttribute('data-confidence')!) 
      : undefined;
    const timestamp = element.getAttribute('data-timestamp') || '';

    if (authorshipType && authorshipType !== 'human') {
      setTooltip({
        visible: true,
        authorshipType,
        aiModel,
        confidence,
        timestamp,
        position: { x: event.clientX, y: event.clientY }
      });
    }
  };

  const hideTooltip = () => {
    setTooltip(prev => ({ ...prev, visible: false }));
  };

  const updatePosition = (event: MouseEvent) => {
    setTooltip(prev => ({
      ...prev,
      position: { x: event.clientX, y: event.clientY }
    }));
  };

  return {
    tooltip,
    showTooltip,
    hideTooltip,
    updatePosition
  };
}
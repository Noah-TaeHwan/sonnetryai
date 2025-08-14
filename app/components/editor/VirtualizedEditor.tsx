/**
 * Virtualized Editor for handling large documents efficiently
 * Implements virtual scrolling to maintain 60fps performance with 10,000+ paragraphs
 */

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { cn } from '../../lib/utils';
import { usePerformanceMonitor } from '../../lib/performance-monitor';

interface VirtualizedEditorProps {
  content: string;
  onChange: (content: string) => void;
  className?: string;
  lineHeight?: number;
  overscan?: number;
  chunkSize?: number;
}

interface TextChunk {
  id: string;
  startIndex: number;
  endIndex: number;
  content: string;
  height: number;
  isVisible: boolean;
}

interface ViewportInfo {
  scrollTop: number;
  viewportHeight: number;
  startIndex: number;
  endIndex: number;
}

export function VirtualizedEditor({
  content,
  onChange,
  className,
  lineHeight = 24,
  overscan = 5,
  chunkSize = 1000
}: VirtualizedEditorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const [viewport, setViewport] = useState<ViewportInfo>({
    scrollTop: 0,
    viewportHeight: 0,
    startIndex: 0,
    endIndex: 0
  });
  const [isScrolling, setIsScrolling] = useState(false);
  const scrollTimeoutRef = useRef<NodeJS.Timeout>();
  const { measureOperation, recordMetric } = usePerformanceMonitor();

  // Split content into manageable chunks
  const textChunks = useMemo(() => {
    return measureOperation('Text Chunking', () => {
      const lines = content.split('\n');
      const chunks: TextChunk[] = [];
      
      for (let i = 0; i < lines.length; i += chunkSize) {
        const chunkLines = lines.slice(i, Math.min(i + chunkSize, lines.length));
        const chunkContent = chunkLines.join('\n');
        
        chunks.push({
          id: `chunk-${i}`,
          startIndex: i,
          endIndex: Math.min(i + chunkSize - 1, lines.length - 1),
          content: chunkContent,
          height: chunkLines.length * lineHeight,
          isVisible: false
        });
      }
      
      return chunks;
    });
  }, [content, chunkSize, lineHeight]);

  // Calculate total height
  const totalHeight = useMemo(() => {
    return textChunks.reduce((sum, chunk) => sum + chunk.height, 0);
  }, [textChunks]);

  // Calculate visible chunks based on viewport
  const visibleChunks = useMemo(() => {
    return measureOperation('Visible Chunks Calculation', () => {
      const { scrollTop, viewportHeight } = viewport;
      const visible: TextChunk[] = [];
      
      let currentTop = 0;
      
      for (const chunk of textChunks) {
        const chunkBottom = currentTop + chunk.height;
        
        // Check if chunk is in viewport (with overscan)
        const overscanTop = scrollTop - (overscan * lineHeight);
        const overscanBottom = scrollTop + viewportHeight + (overscan * lineHeight);
        
        if (chunkBottom >= overscanTop && currentTop <= overscanBottom) {
          visible.push({
            ...chunk,
            isVisible: true
          });
        }
        
        currentTop = chunkBottom;
      }
      
      return visible;
    });
  }, [textChunks, viewport, overscan, lineHeight]);

  // Handle scroll events with throttling
  const handleScroll = useCallback((event: React.UIEvent<HTMLDivElement>) => {
    const target = event.currentTarget;
    const scrollTop = target.scrollTop;
    const viewportHeight = target.clientHeight;
    
    setViewport(prev => ({
      ...prev,
      scrollTop,
      viewportHeight
    }));
    
    setIsScrolling(true);
    
    // Clear existing timeout
    if (scrollTimeoutRef.current) {
      clearTimeout(scrollTimeoutRef.current);
    }
    
    // Set scrolling to false after scroll ends
    scrollTimeoutRef.current = setTimeout(() => {
      setIsScrolling(false);
    }, 150);
    
    recordMetric('Scroll Event', performance.now());
  }, [recordMetric]);

  // Initialize viewport dimensions
  useEffect(() => {
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      setViewport(prev => ({
        ...prev,
        viewportHeight: rect.height
      }));
    }
  }, []);

  // Handle content changes
  const handleContentChange = useCallback((newContent: string) => {
    measureOperation('Content Change', () => {
      onChange(newContent);
    });
  }, [onChange, measureOperation]);

  // Memory usage monitoring
  useEffect(() => {
    const monitorMemory = () => {
      if ('memory' in performance) {
        const memory = (performance as any).memory;
        recordMetric('Memory Usage (MB)', memory.usedJSHeapSize / 1024 / 1024);
        recordMetric('Memory Limit (MB)', memory.jsHeapSizeLimit / 1024 / 1024);
      }
    };

    const interval = setInterval(monitorMemory, 5000); // Monitor every 5 seconds
    return () => clearInterval(interval);
  }, [recordMetric]);

  // Render visible chunks
  const renderVisibleChunks = () => {
    return visibleChunks.map((chunk, index) => {
      const chunkTop = textChunks
        .slice(0, textChunks.findIndex(c => c.id === chunk.id))
        .reduce((sum, c) => sum + c.height, 0);

      return (
        <div
          key={chunk.id}
          className="absolute left-0 right-0"
          style={{
            top: chunkTop,
            height: chunk.height
          }}
        >
          <ChunkEditor
            content={chunk.content}
            onChange={(newContent) => {
              // Update the specific chunk
              const lines = content.split('\n');
              const newLines = [...lines];
              const chunkLines = newContent.split('\n');
              
              newLines.splice(chunk.startIndex, chunk.endIndex - chunk.startIndex + 1, ...chunkLines);
              handleContentChange(newLines.join('\n'));
            }}
            lineHeight={lineHeight}
            isScrolling={isScrolling}
          />
        </div>
      );
    });
  };

  return (
    <div
      ref={containerRef}
      className={cn(
        'relative overflow-auto h-full w-full',
        className
      )}
      onScroll={handleScroll}
    >
      {/* Virtual scrollbar spacer */}
      <div style={{ height: totalHeight, width: 1 }} />
      
      {/* Visible content */}
      <div className="absolute inset-0">
        {renderVisibleChunks()}
      </div>
      
      {/* Performance indicator */}
      {process.env.NODE_ENV === 'development' && (
        <div className="fixed top-4 right-4 bg-black/80 text-white p-2 rounded text-xs font-mono">
          <div>Chunks: {visibleChunks.length}/{textChunks.length}</div>
          <div>Scroll: {viewport.scrollTop.toFixed(0)}px</div>
          <div>Height: {totalHeight}px</div>
          <div>Scrolling: {isScrolling ? 'Yes' : 'No'}</div>
        </div>
      )}
    </div>
  );
}

// Individual chunk editor component
interface ChunkEditorProps {
  content: string;
  onChange: (content: string) => void;
  lineHeight: number;
  isScrolling: boolean;
}

function ChunkEditor({ content, onChange, lineHeight, isScrolling }: ChunkEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [localContent, setLocalContent] = useState(content);
  const [isDirty, setIsDirty] = useState(false);
  const debounceTimeoutRef = useRef<NodeJS.Timeout>();

  // Sync with parent content
  useEffect(() => {
    if (!isDirty) {
      setLocalContent(content);
    }
  }, [content, isDirty]);

  // Debounced change handler
  const handleChange = useCallback((value: string) => {
    setLocalContent(value);
    setIsDirty(true);
    
    // Clear existing timeout
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current);
    }
    
    // Debounce the onChange call
    debounceTimeoutRef.current = setTimeout(() => {
      onChange(value);
      setIsDirty(false);
    }, 300);
  }, [onChange]);

  // Calculate number of lines for proper sizing
  const lineCount = localContent.split('\n').length;
  const height = Math.max(lineCount * lineHeight, lineHeight);

  return (
    <textarea
      ref={textareaRef}
      value={localContent}
      onChange={(e) => handleChange(e.target.value)}
      className={cn(
        'w-full resize-none border-none outline-none bg-transparent',
        'font-mono text-sm leading-relaxed',
        'transition-opacity duration-200',
        isScrolling ? 'opacity-70' : 'opacity-100'
      )}
      style={{
        height,
        lineHeight: `${lineHeight}px`
      }}
      spellCheck={false}
      wrap="soft"
    />
  );
}

// Hook for large document optimization
export function useLargeDocumentOptimization(content: string) {
  const { measureOperation, recordMetric } = usePerformanceMonitor();
  const [isLargeDocument, setIsLargeDocument] = useState(false);
  const [optimizationStats, setOptimizationStats] = useState({
    lineCount: 0,
    characterCount: 0,
    estimatedMemoryUsage: 0,
    shouldUseVirtualization: false
  });

  useEffect(() => {
    const stats = measureOperation('Document Analysis', () => {
      const lines = content.split('\n');
      const lineCount = lines.length;
      const characterCount = content.length;
      
      // Estimate memory usage (rough calculation)
      const estimatedMemoryUsage = characterCount * 2; // 2 bytes per character (UTF-16)
      
      // Determine if virtualization is needed
      const shouldUseVirtualization = lineCount > 1000 || characterCount > 100000;
      
      return {
        lineCount,
        characterCount,
        estimatedMemoryUsage,
        shouldUseVirtualization
      };
    });

    setOptimizationStats(stats);
    setIsLargeDocument(stats.shouldUseVirtualization);
    
    // Record metrics
    recordMetric('Document Line Count', stats.lineCount);
    recordMetric('Document Character Count', stats.characterCount);
    recordMetric('Estimated Memory Usage (KB)', stats.estimatedMemoryUsage / 1024);
    
  }, [content, measureOperation, recordMetric]);

  return {
    isLargeDocument,
    optimizationStats,
    shouldUseVirtualization: optimizationStats.shouldUseVirtualization
  };
}
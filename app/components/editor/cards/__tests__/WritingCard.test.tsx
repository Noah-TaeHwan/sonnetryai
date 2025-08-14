import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { WritingCard } from '../WritingCard';
import { writingStatsService } from '~/lib/writing-stats';

// Mock dependencies
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => {
      const translations: Record<string, string> = {
        'editor.writing': 'Writing',
        'editor.todayProgress': 'Today\'s Progress',
        'editor.wordsWritten': 'Words Written',
        'editor.timeSpent': 'Time Spent',
        'editor.streak': 'Streak',
        'editor.startSession': 'Start Session',
        'editor.endSession': 'End Session',
        'editor.targetMet': 'Target Met!',
        'editor.keepGoing': 'Keep Going!'
      };
      return translations[key] || key;
    }
  })
}));

vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: any) => <div {...props}>{children}</div>
  },
  AnimatePresence: ({ children }: any) => children
}));

vi.mock('~/lib/writing-stats', () => ({
  writingStatsService: {
    getTodayStats: vi.fn(),
    getWritingStreak: vi.fn(),
    startSession: vi.fn(),
    endSession: vi.fn(),
    getCurrentSession: vi.fn(),
    getCurrentSessionDuration: vi.fn()
  }
}));

describe('WritingCard', () => {
  const defaultProps = {
    isExpanded: false,
    onToggle: vi.fn(),
    userId: 'test-user-id',
    projectId: 'test-project-id',
    documentId: 'test-document-id',
    currentWordCount: 1500
  };

  const mockTodayStats = {
    totalWords: 750,
    totalTime: 3600, // 1 hour
    sessionCount: 2,
    targetWords: 1000,
    targetMet: false,
    averageWPM: 25,
    date: new Date().toISOString().split('T')[0]
  };

  const mockStreakInfo = {
    currentStreak: 5,
    longestStreak: 12,
    lastWritingDate: new Date().toISOString().split('T')[0]
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    
    // Mock successful API responses
    vi.mocked(writingStatsService.getTodayStats).mockResolvedValue(mockTodayStats);
    vi.mocked(writingStatsService.getWritingStreak).mockResolvedValue(mockStreakInfo);
    vi.mocked(writingStatsService.getCurrentSession).mockReturnValue(null);
    vi.mocked(writingStatsService.getCurrentSessionDuration).mockReturnValue(0);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('Rendering', () => {
    it('should render collapsed state correctly', async () => {
      render(<WritingCard {...defaultProps} />);
      
      // Should show the header
      expect(screen.getByText('Writing')).toBeInTheDocument();
      
      // Should show loading initially, then stats
      await waitFor(() => {
        expect(writingStatsService.getTodayStats).toHaveBeenCalledWith('test-user-id');
      });
    });

    it('should render expanded state correctly', async () => {
      render(<WritingCard {...defaultProps} isExpanded={true} />);
      
      await waitFor(() => {
        expect(screen.getByText('Writing')).toBeInTheDocument();
      });
      
      // Should show detailed stats when expanded
      await waitFor(() => {
        expect(screen.getByText('750')).toBeInTheDocument(); // Words written
      });
    });

    it('should show loading state initially', () => {
      render(<WritingCard {...defaultProps} />);
      
      // Should show loading skeleton or spinner
      expect(screen.getByText('Writing')).toBeInTheDocument();
    });
  });

  describe('Statistics Display', () => {
    it('should display today\'s writing statistics', async () => {
      render(<WritingCard {...defaultProps} isExpanded={true} />);
      
      await waitFor(() => {
        expect(screen.getByText('750')).toBeInTheDocument(); // Total words
        expect(screen.getByText('1h 0m')).toBeInTheDocument(); // Formatted time
      });
    });

    it('should display writing streak information', async () => {
      render(<WritingCard {...defaultProps} isExpanded={true} />);
      
      await waitFor(() => {
        expect(screen.getByText('5')).toBeInTheDocument(); // Current streak
      });
    });

    it('should calculate progress percentage correctly', async () => {
      render(<WritingCard {...defaultProps} isExpanded={true} />);
      
      await waitFor(() => {
        // 750/1000 = 75% progress
        const progressBar = screen.getByRole('progressbar');
        expect(progressBar).toHaveAttribute('aria-valuenow', '75');
      });
    });

    it('should show target met when goal is achieved', async () => {
      const achievedStats = {
        ...mockTodayStats,
        totalWords: 1200,
        targetMet: true
      };
      
      vi.mocked(writingStatsService.getTodayStats).mockResolvedValue(achievedStats);
      
      render(<WritingCard {...defaultProps} isExpanded={true} />);
      
      await waitFor(() => {
        expect(screen.getByText('Target Met!')).toBeInTheDocument();
      });
    });
  });

  describe('Session Management', () => {
    it('should start a writing session', async () => {
      vi.mocked(writingStatsService.startSession).mockResolvedValue(undefined);
      
      render(<WritingCard {...defaultProps} isExpanded={true} />);
      
      await waitFor(() => {
        const startButton = screen.getByText('Start Session');
        fireEvent.click(startButton);
      });
      
      expect(writingStatsService.startSession).toHaveBeenCalledWith(
        'test-user-id',
        'test-project-id',
        'test-document-id',
        1500
      );
    });

    it('should end a writing session', async () => {
      // Mock active session
      vi.mocked(writingStatsService.getCurrentSession).mockReturnValue({
        id: 'session-1',
        userId: 'test-user-id',
        projectId: 'test-project-id',
        documentId: 'test-document-id',
        startTime: new Date(),
        initialWordCount: 1000,
        currentWordCount: 1500,
        wordsWritten: 500,
        charactersTyped: 2500,
        backspacesPressed: 50,
        endTime: null
      });
      
      vi.mocked(writingStatsService.endSession).mockResolvedValue({
        id: 'session-1',
        userId: 'test-user-id',
        projectId: 'test-project-id',
        documentId: 'test-document-id',
        startTime: new Date(),
        endTime: new Date(),
        duration: 3600,
        wordsWritten: 500,
        charactersTyped: 2500,
        backspacesPressed: 50,
        averageWPM: 25,
        initialWordCount: 1000,
        finalWordCount: 1500
      });
      
      render(<WritingCard {...defaultProps} isExpanded={true} />);
      
      await waitFor(() => {
        const endButton = screen.getByText('End Session');
        fireEvent.click(endButton);
      });
      
      expect(writingStatsService.endSession).toHaveBeenCalled();
    });

    it('should update session duration in real-time', async () => {
      // Mock active session
      vi.mocked(writingStatsService.getCurrentSession).mockReturnValue({
        id: 'session-1',
        userId: 'test-user-id',
        projectId: 'test-project-id',
        documentId: 'test-document-id',
        startTime: new Date(),
        initialWordCount: 1000,
        currentWordCount: 1500,
        wordsWritten: 500,
        charactersTyped: 2500,
        backspacesPressed: 50,
        endTime: null
      });
      
      let durationCalls = 0;
      vi.mocked(writingStatsService.getCurrentSessionDuration).mockImplementation(() => {
        durationCalls++;
        return durationCalls * 60; // Increment by 60 seconds each call
      });
      
      render(<WritingCard {...defaultProps} isExpanded={true} />);
      
      // Fast-forward time to trigger duration updates
      vi.advanceTimersByTime(3000); // 3 seconds
      
      await waitFor(() => {
        expect(writingStatsService.getCurrentSessionDuration).toHaveBeenCalled();
      });
    });

    it('should handle session start errors gracefully', async () => {
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      vi.mocked(writingStatsService.startSession).mockRejectedValue(new Error('Session start failed'));
      
      render(<WritingCard {...defaultProps} isExpanded={true} />);
      
      await waitFor(() => {
        const startButton = screen.getByText('Start Session');
        fireEvent.click(startButton);
      });
      
      await waitFor(() => {
        expect(consoleErrorSpy).toHaveBeenCalledWith('Error starting writing session:', expect.any(Error));
      });
      
      consoleErrorSpy.mockRestore();
    });
  });

  describe('User Interactions', () => {
    it('should toggle expansion when header is clicked', () => {
      const onToggle = vi.fn();
      render(<WritingCard {...defaultProps} onToggle={onToggle} />);
      
      const header = screen.getByText('Writing').closest('div');
      fireEvent.click(header!);
      
      expect(onToggle).toHaveBeenCalledTimes(1);
    });

    it('should call onStartSession callback when session starts', async () => {
      const onStartSession = vi.fn();
      vi.mocked(writingStatsService.startSession).mockResolvedValue(undefined);
      
      render(<WritingCard {...defaultProps} isExpanded={true} onStartSession={onStartSession} />);
      
      await waitFor(() => {
        const startButton = screen.getByText('Start Session');
        fireEvent.click(startButton);
      });
      
      await waitFor(() => {
        expect(onStartSession).toHaveBeenCalledTimes(1);
      });
    });

    it('should call onEndSession callback when session ends', async () => {
      const onEndSession = vi.fn();
      
      // Mock active session
      vi.mocked(writingStatsService.getCurrentSession).mockReturnValue({
        id: 'session-1',
        userId: 'test-user-id',
        projectId: 'test-project-id',
        documentId: 'test-document-id',
        startTime: new Date(),
        initialWordCount: 1000,
        currentWordCount: 1500,
        wordsWritten: 500,
        charactersTyped: 2500,
        backspacesPressed: 50,
        endTime: null
      });
      
      vi.mocked(writingStatsService.endSession).mockResolvedValue({
        id: 'session-1',
        userId: 'test-user-id',
        projectId: 'test-project-id',
        documentId: 'test-document-id',
        startTime: new Date(),
        endTime: new Date(),
        duration: 3600,
        wordsWritten: 500,
        charactersTyped: 2500,
        backspacesPressed: 50,
        averageWPM: 25,
        initialWordCount: 1000,
        finalWordCount: 1500
      });
      
      render(<WritingCard {...defaultProps} isExpanded={true} onEndSession={onEndSession} />);
      
      await waitFor(() => {
        const endButton = screen.getByText('End Session');
        fireEvent.click(endButton);
      });
      
      await waitFor(() => {
        expect(onEndSession).toHaveBeenCalledTimes(1);
      });
    });
  });

  describe('Utility Functions', () => {
    it('should format duration correctly', () => {
      // This tests the internal formatDuration function indirectly
      render(<WritingCard {...defaultProps} isExpanded={true} />);
      
      // The component should format 3600 seconds as "1h 0m"
      waitFor(() => {
        expect(screen.getByText('1h 0m')).toBeInTheDocument();
      });
    });

    it('should handle missing project or document ID', async () => {
      render(<WritingCard {...defaultProps} projectId={undefined} isExpanded={true} />);
      
      await waitFor(() => {
        const startButton = screen.queryByText('Start Session');
        if (startButton) {
          fireEvent.click(startButton);
        }
      });
      
      // Should not call startSession without required IDs
      expect(writingStatsService.startSession).not.toHaveBeenCalled();
    });
  });

  describe('Error Handling', () => {
    it('should handle stats loading errors gracefully', async () => {
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      vi.mocked(writingStatsService.getTodayStats).mockRejectedValue(new Error('Stats loading failed'));
      
      render(<WritingCard {...defaultProps} />);
      
      await waitFor(() => {
        expect(consoleErrorSpy).toHaveBeenCalledWith('Error loading writing stats:', expect.any(Error));
      });
      
      consoleErrorSpy.mockRestore();
    });

    it('should handle session end errors gracefully', async () => {
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      
      // Mock active session
      vi.mocked(writingStatsService.getCurrentSession).mockReturnValue({
        id: 'session-1',
        userId: 'test-user-id',
        projectId: 'test-project-id',
        documentId: 'test-document-id',
        startTime: new Date(),
        initialWordCount: 1000,
        currentWordCount: 1500,
        wordsWritten: 500,
        charactersTyped: 2500,
        backspacesPressed: 50,
        endTime: null
      });
      
      vi.mocked(writingStatsService.endSession).mockRejectedValue(new Error('Session end failed'));
      
      render(<WritingCard {...defaultProps} isExpanded={true} />);
      
      await waitFor(() => {
        const endButton = screen.getByText('End Session');
        fireEvent.click(endButton);
      });
      
      await waitFor(() => {
        expect(consoleErrorSpy).toHaveBeenCalledWith('Error ending writing session:', expect.any(Error));
      });
      
      consoleErrorSpy.mockRestore();
    });
  });
});
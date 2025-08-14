import { describe, it, expect, beforeEach, vi } from 'vitest';
import { WritingStatsService } from '../writing-stats';

// Mock Supabase
vi.mock('../supabase', () => ({
  supabase: {
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          single: vi.fn(() => Promise.resolve({ data: null, error: null }))
        }))
      })),
      update: vi.fn(() => ({
        eq: vi.fn(() => Promise.resolve({ data: null, error: null }))
      }))
    }))
  }
}));

describe('WritingStatsService', () => {
  let service: WritingStatsService;
  const userId = 'test-user-id';
  const projectId = 'test-project-id';
  const documentId = 'test-document-id';

  beforeEach(() => {
    service = WritingStatsService.getInstance();
  });

  it('should start a writing session', async () => {
    await service.startSession(userId, projectId, documentId, 100);
    
    const currentSession = service.getCurrentSession();
    expect(currentSession).toBeTruthy();
    expect(currentSession?.userId).toBe(userId);
    expect(currentSession?.projectId).toBe(projectId);
    expect(currentSession?.documentId).toBe(documentId);
  });

  it('should update session with typing activity', async () => {
    await service.startSession(userId, projectId, documentId, 100);
    
    service.updateSession(150, 50, 5);
    
    const currentSession = service.getCurrentSession();
    expect(currentSession?.wordsWritten).toBe(50);
    expect(currentSession?.charactersTyped).toBe(50);
    expect(currentSession?.backspacesPressed).toBe(5);
  });

  it('should end a session and return session data', async () => {
    await service.startSession(userId, projectId, documentId, 100);
    service.updateSession(150, 50, 5);
    
    const completedSession = await service.endSession();
    
    expect(completedSession).toBeTruthy();
    expect(completedSession?.wordsWritten).toBe(50);
    expect(completedSession?.endTime).toBeTruthy();
    
    const currentSession = service.getCurrentSession();
    expect(currentSession).toBeNull();
  });

  it('should get today stats with default values when no data exists', async () => {
    const todayStats = await service.getTodayStats(userId);
    
    expect(todayStats.totalWords).toBe(0);
    expect(todayStats.totalTime).toBe(0);
    expect(todayStats.sessionCount).toBe(0);
    expect(todayStats.targetWords).toBe(1000);
    expect(todayStats.targetMet).toBe(false);
  });

  it('should calculate session duration', async () => {
    await service.startSession(userId, projectId, documentId, 100);
    
    // Wait a bit to ensure duration > 0
    await new Promise(resolve => setTimeout(resolve, 10));
    
    const duration = service.getCurrentSessionDuration();
    expect(duration).toBeGreaterThan(0);
  });
});
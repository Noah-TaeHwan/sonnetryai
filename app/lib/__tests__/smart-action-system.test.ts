import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { SmartActionSystem } from '../smart-action-system';
import type { CreateCharacterPayload, AddLocationPayload, UIUpdateInstruction } from '../smart-action-system';

// Mock Supabase
vi.mock('../supabase', () => {
  const mockSupabase = {
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          eq: vi.fn(() => ({
            single: vi.fn()
          })),
          single: vi.fn()
        })),
        single: vi.fn(),
        order: vi.fn(() => ({
          single: vi.fn()
        })),
        in: vi.fn()
      })),
      insert: vi.fn(() => ({
        select: vi.fn(() => ({
          single: vi.fn()
        }))
      })),
      delete: vi.fn(() => ({
        in: vi.fn()
      }))
    })),
    rpc: vi.fn()
  };
  
  return {
    supabase: mockSupabase
  };
});

describe('SmartActionSystem', () => {
  const mockSessionId = 'test-session-id';
  const mockProjectId = 'test-project-id';
  const mockUserId = 'test-user-id';
  
  let mockSupabase: any;

  beforeEach(async () => {
    vi.clearAllMocks();
    SmartActionSystem.clearActionHistory(mockSessionId);
    
    // Get the mocked supabase instance
    const { supabase } = await import('../supabase');
    mockSupabase = supabase;
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('executeAction', () => {
    it('should execute create_character action successfully', async () => {
      // Mock project validation
      const mockProject = { id: mockProjectId, user_id: mockUserId };
      mockSupabase.from().select().eq().eq().single.mockResolvedValueOnce({
        data: mockProject,
        error: null
      });

      // Mock existing character check (none found)
      mockSupabase.from().select().eq().eq().single.mockResolvedValueOnce({
        data: null,
        error: { code: 'PGRST116' } // Not found
      });

      // Mock character creation
      const mockCharacter = {
        id: 'char-1',
        name: '김철수',
        role: 'protagonist',
        description: '주인공 캐릭터',
        project_id: mockProjectId
      };
      mockSupabase.from().insert().select().single.mockResolvedValueOnce({
        data: mockCharacter,
        error: null
      });

      const payload: CreateCharacterPayload = {
        characters: [{
          name: '김철수',
          role: 'protagonist',
          description: '주인공 캐릭터'
        }]
      };

      const result = await SmartActionSystem.executeAction(
        mockSessionId,
        mockProjectId,
        'create_character',
        payload,
        mockUserId
      );

      expect(result.success).toBe(true);
      expect(result.data.characters).toHaveLength(1);
      expect(result.data.characters[0].name).toBe('김철수');
      expect(result.data.count).toBe(1);
    });

    it('should execute add_location action successfully', async () => {
      // Mock project validation
      const mockProject = { id: mockProjectId, user_id: mockUserId };
      mockSupabase.from().select().eq().eq().single.mockResolvedValueOnce({
        data: mockProject,
        error: null
      });

      // Mock existing location check (none found)
      mockSupabase.from().select().eq().eq().single.mockResolvedValueOnce({
        data: null,
        error: { code: 'PGRST116' } // Not found
      });

      // Mock location creation
      const mockLocation = {
        id: 'loc-1',
        name: '서울',
        description: '대한민국의 수도',
        location_type: 'settlement',
        project_id: mockProjectId
      };
      mockSupabase.from().insert().select().single.mockResolvedValueOnce({
        data: mockLocation,
        error: null
      });

      const payload: AddLocationPayload = {
        locations: [{
          name: '서울',
          description: '대한민국의 수도',
          locationType: 'settlement'
        }]
      };

      const result = await SmartActionSystem.executeAction(
        mockSessionId,
        mockProjectId,
        'add_location',
        payload,
        mockUserId
      );

      expect(result.success).toBe(true);
      expect(result.data.locations).toHaveLength(1);
      expect(result.data.locations[0].name).toBe('서울');
      expect(result.data.count).toBe(1);
    });

    it('should handle project access denied', async () => {
      // Mock project validation failure
      mockSupabase.from().select().eq().eq().single.mockResolvedValueOnce({
        data: null,
        error: { message: 'Project not found' }
      });

      const payload: CreateCharacterPayload = {
        characters: [{ name: '김철수' }]
      };

      const result = await SmartActionSystem.executeAction(
        mockSessionId,
        mockProjectId,
        'create_character',
        payload,
        mockUserId
      );

      expect(result.success).toBe(false);
      expect(result.error).toBe('Project not found or access denied');
    });

    it('should skip existing characters', async () => {
      // Mock project validation
      const mockProject = { id: mockProjectId, user_id: mockUserId };
      mockSupabase.from().select().eq().eq().single.mockResolvedValueOnce({
        data: mockProject,
        error: null
      });

      // Mock existing character found
      mockSupabase.from().select().eq().eq().single.mockResolvedValueOnce({
        data: { id: 'existing-char', name: '김철수' },
        error: null
      });

      const payload: CreateCharacterPayload = {
        characters: [{ name: '김철수' }]
      };

      const result = await SmartActionSystem.executeAction(
        mockSessionId,
        mockProjectId,
        'create_character',
        payload,
        mockUserId
      );

      expect(result.success).toBe(false);
      expect(result.error).toBe('No new characters were created (all already exist)');
    });

    it('should handle unknown action type', async () => {
      const result = await SmartActionSystem.executeAction(
        mockSessionId,
        mockProjectId,
        'unknown_action',
        {},
        mockUserId
      );

      expect(result.success).toBe(false);
      expect(result.error).toBe('Unknown action type: unknown_action');
    });
  });

  describe('undoLastAction', () => {
    it('should undo character creation successfully', async () => {
      // First, execute an action to have something to undo
      const mockProject = { id: mockProjectId, user_id: mockUserId };
      mockSupabase.from().select().eq().eq().single.mockResolvedValue({
        data: mockProject,
        error: null
      });

      mockSupabase.from().select().eq().eq().single.mockResolvedValue({
        data: null,
        error: { code: 'PGRST116' }
      });

      const mockCharacter = {
        id: 'char-1',
        name: '김철수',
        project_id: mockProjectId
      };
      mockSupabase.from().insert().select().single.mockResolvedValue({
        data: mockCharacter,
        error: null
      });

      // Execute action
      await SmartActionSystem.executeAction(
        mockSessionId,
        mockProjectId,
        'create_character',
        { characters: [{ name: '김철수' }] },
        mockUserId
      );

      // Mock undo verification
      mockSupabase.from().select().in.mockResolvedValueOnce({
        data: [{ id: 'char-1', name: '김철수', projects: { user_id: mockUserId } }],
        error: null
      });

      // Mock undo deletion
      mockSupabase.from().delete().in.mockResolvedValueOnce({
        error: null
      });

      // Undo the action
      const undoResult = await SmartActionSystem.undoLastAction(mockSessionId, mockUserId);

      expect(undoResult.success).toBe(true);
      expect(undoResult.data.deletedCharacters).toHaveLength(1);
    });

    it('should handle no undoable actions', async () => {
      const result = await SmartActionSystem.undoLastAction(mockSessionId, mockUserId);

      expect(result.success).toBe(false);
      expect(result.error).toBe('No undoable actions found');
    });
  });

  describe('action history', () => {
    it('should track action history', async () => {
      // Mock successful action execution
      const mockProject = { id: mockProjectId, user_id: mockUserId };
      mockSupabase.from().select().eq().eq().single.mockResolvedValue({
        data: mockProject,
        error: null
      });

      mockSupabase.from().select().eq().eq().single.mockResolvedValue({
        data: null,
        error: { code: 'PGRST116' }
      });

      const mockCharacter = {
        id: 'char-1',
        name: '김철수',
        project_id: mockProjectId
      };
      mockSupabase.from().insert().select().single.mockResolvedValue({
        data: mockCharacter,
        error: null
      });

      await SmartActionSystem.executeAction(
        mockSessionId,
        mockProjectId,
        'create_character',
        { characters: [{ name: '김철수' }] },
        mockUserId
      );

      const history = SmartActionSystem.getActionHistory(mockSessionId);
      expect(history).toHaveLength(1);
      expect(history[0].actionType).toBe('create_character');
      expect(history[0].canUndo).toBe(true);
    });

    it('should get last undoable action', async () => {
      // Mock successful action execution
      const mockProject = { id: mockProjectId, user_id: mockUserId };
      mockSupabase.from().select().eq().eq().single.mockResolvedValue({
        data: mockProject,
        error: null
      });

      mockSupabase.from().select().eq().eq().single.mockResolvedValue({
        data: null,
        error: { code: 'PGRST116' }
      });

      const mockCharacter = {
        id: 'char-1',
        name: '김철수',
        project_id: mockProjectId
      };
      mockSupabase.from().insert().select().single.mockResolvedValue({
        data: mockCharacter,
        error: null
      });

      await SmartActionSystem.executeAction(
        mockSessionId,
        mockProjectId,
        'create_character',
        { characters: [{ name: '김철수' }] },
        mockUserId
      );

      const lastUndoable = SmartActionSystem.getLastUndoableAction(mockSessionId);
      expect(lastUndoable).not.toBeNull();
      expect(lastUndoable?.actionType).toBe('create_character');
    });

    it('should clear action history', () => {
      SmartActionSystem.clearActionHistory(mockSessionId);
      const history = SmartActionSystem.getActionHistory(mockSessionId);
      expect(history).toHaveLength(0);
    });
  });

  describe('rollback mechanism', () => {
    it('should rollback on character creation failure', async () => {
      // Mock project validation
      const mockProject = { id: mockProjectId, user_id: mockUserId };
      mockSupabase.from().select().eq().eq().single.mockResolvedValueOnce({
        data: mockProject,
        error: null
      });

      // Mock first character creation success
      mockSupabase.from().select().eq().eq().single.mockResolvedValueOnce({
        data: null,
        error: { code: 'PGRST116' }
      });

      const mockCharacter1 = {
        id: 'char-1',
        name: '김철수',
        project_id: mockProjectId
      };
      mockSupabase.from().insert().select().single.mockResolvedValueOnce({
        data: mockCharacter1,
        error: null
      });

      // Mock second character creation failure
      mockSupabase.from().select().eq().eq().single.mockResolvedValueOnce({
        data: null,
        error: { code: 'PGRST116' }
      });

      mockSupabase.from().insert().select().single.mockResolvedValueOnce({
        data: null,
        error: { message: 'Database error' }
      });

      // Mock rollback deletion
      mockSupabase.from().delete().in.mockResolvedValueOnce({
        error: null
      });

      const payload: CreateCharacterPayload = {
        characters: [
          { name: '김철수' },
          { name: '이영희' }
        ]
      };

      const result = await SmartActionSystem.executeAction(
        mockSessionId,
        mockProjectId,
        'create_character',
        payload,
        mockUserId
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain('Failed to create character "이영희"');
      
      // Verify rollback was called
      expect(mockSupabase.from().delete().in).toHaveBeenCalledWith(['char-1']);
    });
  });

  describe('UI update system', () => {
    it('should generate UI update instructions on successful action', async () => {
      // Mock project validation
      const mockProject = { id: mockProjectId, user_id: mockUserId };
      mockSupabase.from().select().eq().eq().single.mockResolvedValue({
        data: mockProject,
        error: null
      });

      // Mock character creation
      mockSupabase.from().select().eq().eq().single.mockResolvedValue({
        data: null,
        error: { code: 'PGRST116' }
      });

      const mockCharacter = {
        id: 'char-1',
        name: '김철수',
        project_id: mockProjectId
      };
      mockSupabase.from().insert().select().single.mockResolvedValue({
        data: mockCharacter,
        error: null
      });

      const payload: CreateCharacterPayload = {
        characters: [{ name: '김철수' }]
      };

      const result = await SmartActionSystem.executeAction(
        mockSessionId,
        mockProjectId,
        'create_character',
        payload,
        mockUserId
      );

      expect(result.success).toBe(true);
      expect(result.uiUpdates).toBeDefined();
      expect(result.uiUpdates).toHaveLength(2);
      
      const refreshInstruction = result.uiUpdates?.find(u => u.type === 'refresh_characters');
      const notificationInstruction = result.uiUpdates?.find(u => u.type === 'show_notification');
      
      expect(refreshInstruction).toBeDefined();
      expect(refreshInstruction?.priority).toBe('high');
      expect(notificationInstruction).toBeDefined();
      expect(notificationInstruction?.priority).toBe('medium');
    });

    it('should register and call UI update callbacks', async () => {
      const mockCallback = vi.fn();
      SmartActionSystem.registerUIUpdateCallback(mockSessionId, mockCallback);

      const mockInstructions: UIUpdateInstruction[] = [
        { type: 'refresh_characters', priority: 'high' },
        { type: 'show_notification', priority: 'medium', payload: { type: 'success', title: 'Test', message: 'Test message' } }
      ];

      // Simulate UI updates (this would normally be called internally)
      const executeUIUpdates = (SmartActionSystem as any).executeUIUpdates;
      await executeUIUpdates(mockSessionId, mockInstructions);

      expect(mockCallback).toHaveBeenCalledWith(mockInstructions);

      SmartActionSystem.unregisterUIUpdateCallback(mockSessionId);
    });
  });

  describe('action validation', () => {
    it('should validate create_character action', async () => {
      // Mock project validation
      const mockProject = { id: mockProjectId, user_id: mockUserId };
      mockSupabase.from().select().eq().eq().single.mockResolvedValue({
        data: mockProject,
        error: null
      });

      const validPayload: CreateCharacterPayload = {
        characters: [{ name: '김철수' }]
      };

      const result = await SmartActionSystem.validateAction(
        'create_character',
        validPayload,
        mockProjectId,
        mockUserId
      );

      expect(result.valid).toBe(true);
    });

    it('should reject invalid character payload', async () => {
      // Mock project validation
      const mockProject = { id: mockProjectId, user_id: mockUserId };
      mockSupabase.from().select().eq().eq().single.mockResolvedValue({
        data: mockProject,
        error: null
      });

      const invalidPayload: CreateCharacterPayload = {
        characters: [{ name: '' }] // Empty name
      };

      const result = await SmartActionSystem.validateAction(
        'create_character',
        invalidPayload,
        mockProjectId,
        mockUserId
      );

      expect(result.valid).toBe(false);
      expect(result.error).toBe('Character name is required');
    });

    it('should reject unknown action types', async () => {
      const result = await SmartActionSystem.validateAction(
        'unknown_action',
        {},
        mockProjectId,
        mockUserId
      );

      expect(result.valid).toBe(false);
      expect(result.error).toBe('Unknown action type: unknown_action');
    });
  });

  describe('action statistics', () => {
    it('should track action statistics', async () => {
      // Execute a few actions first
      const mockProject = { id: mockProjectId, user_id: mockUserId };
      mockSupabase.from().select().eq().eq().single.mockResolvedValue({
        data: mockProject,
        error: null
      });

      mockSupabase.from().select().eq().eq().single.mockResolvedValue({
        data: null,
        error: { code: 'PGRST116' }
      });

      const mockCharacter = {
        id: 'char-1',
        name: '김철수',
        project_id: mockProjectId
      };
      mockSupabase.from().insert().select().single.mockResolvedValue({
        data: mockCharacter,
        error: null
      });

      await SmartActionSystem.executeAction(
        mockSessionId,
        mockProjectId,
        'create_character',
        { characters: [{ name: '김철수' }] },
        mockUserId
      );

      const stats = SmartActionSystem.getActionStatistics(mockSessionId);

      expect(stats.totalActions).toBe(1);
      expect(stats.undoableActions).toBe(1);
      expect(stats.actionsByType['create_character']).toBe(1);
      expect(stats.lastActionTime).toBeDefined();
    });
  });
});
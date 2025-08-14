import { supabase } from './supabase';
import type { Character, Location, Project } from './database.types';

export interface SmartActionResult {
  success: boolean;
  data?: any;
  error?: string;
  rollbackData?: any;
  uiUpdates?: UIUpdateInstruction[];
}

export interface UIUpdateInstruction {
  type: 'refresh_characters' | 'refresh_locations' | 'refresh_project' | 'update_document' | 'show_notification';
  payload?: any;
  priority: 'high' | 'medium' | 'low';
}

export interface ActionHistoryEntry {
  id: string;
  sessionId: string;
  actionType: string;
  payload: any;
  result: SmartActionResult;
  timestamp: Date;
  canUndo: boolean;
  rollbackInstructions?: RollbackInstruction[];
}

export interface RollbackInstruction {
  type: 'delete_entities' | 'restore_entities' | 'update_entities';
  entityType: 'character' | 'location' | 'document';
  entityIds: string[];
  originalData?: any[];
}

export interface CreateCharacterPayload {
  characters: Array<{
    name: string;
    role?: 'protagonist' | 'antagonist' | 'supporting' | 'minor';
    description?: string;
    traits?: string[];
    dialogueStyle?: string;
    aliases?: string[];
  }>;
}

export interface AddLocationPayload {
  locations: Array<{
    name: string;
    description?: string;
    locationType?: string;
    parentLocationId?: string;
  }>;
}

export class SmartActionSystem {
  private static actionHistory = new Map<string, ActionHistoryEntry[]>();
  private static maxHistorySize = 50;
  private static uiUpdateCallbacks = new Map<string, (instructions: UIUpdateInstruction[]) => void>();

  /**
   * Registers a UI update callback for a session
   */
  static registerUIUpdateCallback(sessionId: string, callback: (instructions: UIUpdateInstruction[]) => void): void {
    this.uiUpdateCallbacks.set(sessionId, callback);
  }

  /**
   * Unregisters a UI update callback for a session
   */
  static unregisterUIUpdateCallback(sessionId: string): void {
    this.uiUpdateCallbacks.delete(sessionId);
  }

  /**
   * Executes a smart action with enhanced rollback support and UI updates
   */
  static async executeAction(
    sessionId: string,
    projectId: string,
    actionType: string,
    payload: any,
    userId: string
  ): Promise<SmartActionResult> {
    const startTime = Date.now();
    const actionId = crypto.randomUUID();
    
    try {
      let result: SmartActionResult;
      let rollbackInstructions: RollbackInstruction[] = [];
      
      switch (actionType) {
        case 'create_character':
          const characterResult = await this.createCharacters(projectId, payload as CreateCharacterPayload, userId);
          rollbackInstructions = characterResult.success ? [{
            type: 'delete_entities',
            entityType: 'character',
            entityIds: characterResult.rollbackData || []
          }] : [];
          result = characterResult;
          break;
        
        case 'add_location':
          const locationResult = await this.addLocations(projectId, payload as AddLocationPayload, userId);
          rollbackInstructions = locationResult.success ? [{
            type: 'delete_entities',
            entityType: 'location',
            entityIds: locationResult.rollbackData || []
          }] : [];
          result = locationResult;
          break;
        
        default:
          result = {
            success: false,
            error: `Unknown action type: ${actionType}`
          };
      }

      // Add to history if successful
      if (result.success) {
        this.addToHistory(sessionId, {
          id: actionId,
          sessionId,
          actionType,
          payload,
          result,
          timestamp: new Date(),
          canUndo: this.canUndoAction(actionType),
          rollbackInstructions
        });
      }

      // Add performance metadata
      result.data = {
        ...result.data,
        executionTime: Date.now() - startTime,
        actionId
      };

      // Execute UI updates if successful
      if (result.success && result.uiUpdates) {
        await this.executeUIUpdates(sessionId, result.uiUpdates);
      }

      return result;
    } catch (error) {
      console.error('Smart action execution failed:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      };
    }
  }

  /**
   * Executes UI update instructions
   */
  private static async executeUIUpdates(sessionId: string, instructions: UIUpdateInstruction[]): Promise<void> {
    const callback = this.uiUpdateCallbacks.get(sessionId);
    if (callback) {
      // Sort by priority (high -> medium -> low)
      const sortedInstructions = instructions.sort((a, b) => {
        const priorityOrder = { high: 0, medium: 1, low: 2 };
        return priorityOrder[a.priority] - priorityOrder[b.priority];
      });
      
      callback(sortedInstructions);
    }
  }

  /**
   * Creates characters from AI suggestions with enhanced rollback and UI updates
   */
  private static async createCharacters(
    projectId: string,
    payload: CreateCharacterPayload,
    userId: string
  ): Promise<SmartActionResult> {
    const createdCharacters: Character[] = [];
    const rollbackData: string[] = [];
    const transaction = supabase.rpc('begin_transaction');

    try {
      // Validate project ownership
      const { data: project, error: projectError } = await supabase
        .from('projects')
        .select('id, user_id')
        .eq('id', projectId)
        .eq('user_id', userId)
        .single();

      if (projectError || !project) {
        return {
          success: false,
          error: 'Project not found or access denied'
        };
      }

      // Create each character
      for (const characterData of payload.characters) {
        // Check if character already exists
        const { data: existingCharacter } = await supabase
          .from('characters')
          .select('id, name')
          .eq('project_id', projectId)
          .eq('name', characterData.name)
          .single();

        if (existingCharacter) {
          console.warn(`Character "${characterData.name}" already exists, skipping`);
          continue;
        }

        // Create character with enhanced metadata
        const { data: newCharacter, error: characterError } = await supabase
          .from('characters')
          .insert({
            project_id: projectId,
            name: characterData.name,
            role: characterData.role || 'supporting',
            description: characterData.description,
            traits: characterData.traits,
            dialogue_style: characterData.dialogueStyle,
            aliases: characterData.aliases,
            mention_count: 0,
            metadata: {
              created_by: 'ai_action',
              created_at: new Date().toISOString(),
              source: 'smart_action_system',
              version: '1.0'
            }
          })
          .select()
          .single();

        if (characterError) {
          // Enhanced rollback with transaction support
          await this.executeRollback([{
            type: 'delete_entities',
            entityType: 'character',
            entityIds: rollbackData
          }]);
          return {
            success: false,
            error: `Failed to create character "${characterData.name}": ${characterError.message}`
          };
        }

        createdCharacters.push(newCharacter);
        rollbackData.push(newCharacter.id);
      }

      if (createdCharacters.length === 0) {
        return {
          success: false,
          error: 'No new characters were created (all already exist)'
        };
      }

      // Generate UI update instructions
      const uiUpdates: UIUpdateInstruction[] = [
        {
          type: 'refresh_characters',
          priority: 'high',
          payload: { projectId, newCharacters: createdCharacters }
        },
        {
          type: 'show_notification',
          priority: 'medium',
          payload: {
            type: 'success',
            title: 'Characters Created',
            message: `Successfully created ${createdCharacters.length} character(s): ${createdCharacters.map(c => c.name).join(', ')}`
          }
        }
      ];

      return {
        success: true,
        data: {
          characters: createdCharacters,
          count: createdCharacters.length
        },
        rollbackData: rollbackData,
        uiUpdates
      };
    } catch (error) {
      // Enhanced rollback with detailed error handling
      await this.executeRollback([{
        type: 'delete_entities',
        entityType: 'character',
        entityIds: rollbackData
      }]);
      throw error;
    }
  }

  /**
   * Adds locations from AI suggestions with enhanced rollback and UI updates
   */
  private static async addLocations(
    projectId: string,
    payload: AddLocationPayload,
    userId: string
  ): Promise<SmartActionResult> {
    const createdLocations: Location[] = [];
    const rollbackData: string[] = [];

    try {
      // Validate project ownership
      const { data: project, error: projectError } = await supabase
        .from('projects')
        .select('id, user_id')
        .eq('id', projectId)
        .eq('user_id', userId)
        .single();

      if (projectError || !project) {
        return {
          success: false,
          error: 'Project not found or access denied'
        };
      }

      // Create each location
      for (const locationData of payload.locations) {
        // Check if location already exists
        const { data: existingLocation } = await supabase
          .from('locations')
          .select('id, name')
          .eq('project_id', projectId)
          .eq('name', locationData.name)
          .single();

        if (existingLocation) {
          console.warn(`Location "${locationData.name}" already exists, skipping`);
          continue;
        }

        // Validate parent location if specified
        let parentLocationId = locationData.parentLocationId;
        if (parentLocationId) {
          const { data: parentLocation } = await supabase
            .from('locations')
            .select('id')
            .eq('id', parentLocationId)
            .eq('project_id', projectId)
            .single();

          if (!parentLocation) {
            console.warn(`Parent location not found, creating as root location`);
            parentLocationId = undefined;
          }
        }

        // Create location with enhanced metadata
        const { data: newLocation, error: locationError } = await supabase
          .from('locations')
          .insert({
            project_id: projectId,
            name: locationData.name,
            description: locationData.description,
            location_type: locationData.locationType,
            parent_location_id: parentLocationId,
            mention_count: 0,
            metadata: {
              created_by: 'ai_action',
              created_at: new Date().toISOString(),
              source: 'smart_action_system',
              version: '1.0'
            }
          })
          .select()
          .single();

        if (locationError) {
          // Enhanced rollback
          await this.executeRollback([{
            type: 'delete_entities',
            entityType: 'location',
            entityIds: rollbackData
          }]);
          return {
            success: false,
            error: `Failed to create location "${locationData.name}": ${locationError.message}`
          };
        }

        createdLocations.push(newLocation);
        rollbackData.push(newLocation.id);
      }

      if (createdLocations.length === 0) {
        return {
          success: false,
          error: 'No new locations were created (all already exist)'
        };
      }

      // Generate UI update instructions
      const uiUpdates: UIUpdateInstruction[] = [
        {
          type: 'refresh_locations',
          priority: 'high',
          payload: { projectId, newLocations: createdLocations }
        },
        {
          type: 'show_notification',
          priority: 'medium',
          payload: {
            type: 'success',
            title: 'Locations Added',
            message: `Successfully added ${createdLocations.length} location(s): ${createdLocations.map(l => l.name).join(', ')}`
          }
        }
      ];

      return {
        success: true,
        data: {
          locations: createdLocations,
          count: createdLocations.length
        },
        rollbackData: rollbackData,
        uiUpdates
      };
    } catch (error) {
      // Enhanced rollback
      await this.executeRollback([{
        type: 'delete_entities',
        entityType: 'location',
        entityIds: rollbackData
      }]);
      throw error;
    }
  }

  /**
   * Enhanced rollback execution system
   */
  private static async executeRollback(instructions: RollbackInstruction[]): Promise<void> {
    for (const instruction of instructions) {
      try {
        switch (instruction.type) {
          case 'delete_entities':
            await this.deleteEntities(instruction.entityType, instruction.entityIds);
            break;
          case 'restore_entities':
            if (instruction.originalData) {
              await this.restoreEntities(instruction.entityType, instruction.originalData);
            }
            break;
          case 'update_entities':
            if (instruction.originalData) {
              await this.updateEntities(instruction.entityType, instruction.originalData);
            }
            break;
        }
      } catch (error) {
        console.error(`Rollback failed for ${instruction.type}:`, error);
        // Continue with other rollback instructions even if one fails
      }
    }
  }

  /**
   * Deletes entities by type and IDs
   */
  private static async deleteEntities(entityType: string, entityIds: string[]): Promise<void> {
    if (entityIds.length === 0) return;

    const tableName = entityType === 'character' ? 'characters' : 'locations';
    await supabase.from(tableName).delete().in('id', entityIds);
  }

  /**
   * Restores entities from original data
   */
  private static async restoreEntities(entityType: string, originalData: any[]): Promise<void> {
    if (originalData.length === 0) return;

    const tableName = entityType === 'character' ? 'characters' : 'locations';
    await supabase.from(tableName).insert(originalData);
  }

  /**
   * Updates entities with original data
   */
  private static async updateEntities(entityType: string, originalData: any[]): Promise<void> {
    if (originalData.length === 0) return;

    const tableName = entityType === 'character' ? 'characters' : 'locations';
    
    for (const entity of originalData) {
      await supabase
        .from(tableName)
        .update(entity)
        .eq('id', entity.id);
    }
  }

  /**
   * Enhanced undo system with UI updates
   */
  static async undoLastAction(sessionId: string, userId: string): Promise<SmartActionResult> {
    const history = this.actionHistory.get(sessionId) || [];
    const lastAction = history[history.length - 1];

    if (!lastAction || !lastAction.canUndo) {
      return {
        success: false,
        error: 'No undoable actions found'
      };
    }

    try {
      let undoResult: SmartActionResult;
      let uiUpdates: UIUpdateInstruction[] = [];

      // Execute rollback using enhanced rollback instructions
      if (lastAction.rollbackInstructions) {
        await this.executeRollback(lastAction.rollbackInstructions);
        
        // Generate appropriate UI updates based on action type
        switch (lastAction.actionType) {
          case 'create_character':
            uiUpdates = [
              {
                type: 'refresh_characters',
                priority: 'high',
                payload: { projectId: lastAction.payload.projectId }
              },
              {
                type: 'show_notification',
                priority: 'medium',
                payload: {
                  type: 'info',
                  title: 'Action Undone',
                  message: 'Character creation has been undone'
                }
              }
            ];
            break;
          
          case 'add_location':
            uiUpdates = [
              {
                type: 'refresh_locations',
                priority: 'high',
                payload: { projectId: lastAction.payload.projectId }
              },
              {
                type: 'show_notification',
                priority: 'medium',
                payload: {
                  type: 'info',
                  title: 'Action Undone',
                  message: 'Location addition has been undone'
                }
              }
            ];
            break;
        }

        undoResult = {
          success: true,
          data: {
            undoneAction: lastAction.actionType,
            actionId: lastAction.id,
            timestamp: new Date()
          },
          uiUpdates
        };
      } else {
        // Fallback to legacy undo methods
        switch (lastAction.actionType) {
          case 'create_character':
            undoResult = await this.undoCharacterCreation(lastAction.result.rollbackData, userId);
            break;
          
          case 'add_location':
            undoResult = await this.undoLocationCreation(lastAction.result.rollbackData, userId);
            break;
          
          default:
            return {
              success: false,
              error: `Cannot undo action type: ${lastAction.actionType}`
            };
        }
      }

      if (undoResult.success) {
        // Remove from history
        history.pop();
        this.actionHistory.set(sessionId, history);

        // Execute UI updates
        if (undoResult.uiUpdates) {
          await this.executeUIUpdates(sessionId, undoResult.uiUpdates);
        }
      }

      return undoResult;
    } catch (error) {
      console.error('Undo action failed:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Undo failed'
      };
    }
  }

  /**
   * Gets action history for a session
   */
  static getActionHistory(sessionId: string): ActionHistoryEntry[] {
    return this.actionHistory.get(sessionId) || [];
  }

  /**
   * Clears action history for a session
   */
  static clearActionHistory(sessionId: string): void {
    this.actionHistory.delete(sessionId);
  }

  /**
   * Gets the last undoable action for a session
   */
  static getLastUndoableAction(sessionId: string): ActionHistoryEntry | null {
    const history = this.actionHistory.get(sessionId) || [];
    for (let i = history.length - 1; i >= 0; i--) {
      if (history[i].canUndo) {
        return history[i];
      }
    }
    return null;
  }

  /**
   * Gets action statistics for a session
   */
  static getActionStatistics(sessionId: string): {
    totalActions: number;
    undoableActions: number;
    actionsByType: Record<string, number>;
    lastActionTime?: Date;
  } {
    const history = this.actionHistory.get(sessionId) || [];
    const actionsByType: Record<string, number> = {};
    
    history.forEach(action => {
      actionsByType[action.actionType] = (actionsByType[action.actionType] || 0) + 1;
    });

    return {
      totalActions: history.length,
      undoableActions: history.filter(a => a.canUndo).length,
      actionsByType,
      lastActionTime: history.length > 0 ? history[history.length - 1].timestamp : undefined
    };
  }

  /**
   * Validates if an action can be executed
   */
  static async validateAction(
    actionType: string,
    payload: any,
    projectId: string,
    userId: string
  ): Promise<{ valid: boolean; error?: string }> {
    try {
      // Check project access
      const { data: project, error: projectError } = await supabase
        .from('projects')
        .select('id, user_id')
        .eq('id', projectId)
        .eq('user_id', userId)
        .single();

      if (projectError || !project) {
        return { valid: false, error: 'Project not found or access denied' };
      }

      // Action-specific validation
      switch (actionType) {
        case 'create_character':
          const characterPayload = payload as CreateCharacterPayload;
          if (!characterPayload.characters || characterPayload.characters.length === 0) {
            return { valid: false, error: 'No characters specified' };
          }
          
          for (const char of characterPayload.characters) {
            if (!char.name || char.name.trim().length === 0) {
              return { valid: false, error: 'Character name is required' };
            }
          }
          break;

        case 'add_location':
          const locationPayload = payload as AddLocationPayload;
          if (!locationPayload.locations || locationPayload.locations.length === 0) {
            return { valid: false, error: 'No locations specified' };
          }
          
          for (const loc of locationPayload.locations) {
            if (!loc.name || loc.name.trim().length === 0) {
              return { valid: false, error: 'Location name is required' };
            }
          }
          break;

        default:
          return { valid: false, error: `Unknown action type: ${actionType}` };
      }

      return { valid: true };
    } catch (error) {
      return { 
        valid: false, 
        error: error instanceof Error ? error.message : 'Validation failed' 
      };
    }
  }

  // Private helper methods

  private static addToHistory(sessionId: string, entry: ActionHistoryEntry): void {
    const history = this.actionHistory.get(sessionId) || [];
    history.push(entry);

    // Limit history size
    if (history.length > this.maxHistorySize) {
      history.shift();
    }

    this.actionHistory.set(sessionId, history);
  }

  private static canUndoAction(actionType: string): boolean {
    return ['create_character', 'add_location'].includes(actionType);
  }

  private static async rollbackCharacterCreation(characterIds: string[]): Promise<void> {
    if (characterIds.length === 0) return;

    try {
      await supabase
        .from('characters')
        .delete()
        .in('id', characterIds);
    } catch (error) {
      console.error('Failed to rollback character creation:', error);
    }
  }

  private static async rollbackLocationCreation(locationIds: string[]): Promise<void> {
    if (locationIds.length === 0) return;

    try {
      await supabase
        .from('locations')
        .delete()
        .in('id', locationIds);
    } catch (error) {
      console.error('Failed to rollback location creation:', error);
    }
  }

  private static async undoCharacterCreation(
    characterIds: string[],
    userId: string
  ): Promise<SmartActionResult> {
    if (!characterIds || characterIds.length === 0) {
      return {
        success: false,
        error: 'No character IDs to undo'
      };
    }

    try {
      // Verify ownership before deletion
      const { data: characters, error: fetchError } = await supabase
        .from('characters')
        .select('id, name, project_id, projects!inner(user_id)')
        .in('id', characterIds);

      if (fetchError) {
        return {
          success: false,
          error: `Failed to verify characters: ${fetchError.message}`
        };
      }

      // Check if user owns all characters
      const unauthorizedCharacters = characters?.filter(
        char => (char.projects as any).user_id !== userId
      );

      if (unauthorizedCharacters && unauthorizedCharacters.length > 0) {
        return {
          success: false,
          error: 'Access denied: Cannot undo characters you do not own'
        };
      }

      // Delete characters
      const { error: deleteError } = await supabase
        .from('characters')
        .delete()
        .in('id', characterIds);

      if (deleteError) {
        return {
          success: false,
          error: `Failed to delete characters: ${deleteError.message}`
        };
      }

      return {
        success: true,
        data: {
          deletedCharacters: characters?.map(c => ({ id: c.id, name: c.name })) || [],
          count: characterIds.length
        }
      };
    } catch (error) {
      console.error('Undo character creation failed:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Undo failed'
      };
    }
  }

  private static async undoLocationCreation(
    locationIds: string[],
    userId: string
  ): Promise<SmartActionResult> {
    if (!locationIds || locationIds.length === 0) {
      return {
        success: false,
        error: 'No location IDs to undo'
      };
    }

    try {
      // Verify ownership before deletion
      const { data: locations, error: fetchError } = await supabase
        .from('locations')
        .select('id, name, project_id, projects!inner(user_id)')
        .in('id', locationIds);

      if (fetchError) {
        return {
          success: false,
          error: `Failed to verify locations: ${fetchError.message}`
        };
      }

      // Check if user owns all locations
      const unauthorizedLocations = locations?.filter(
        loc => (loc.projects as any).user_id !== userId
      );

      if (unauthorizedLocations && unauthorizedLocations.length > 0) {
        return {
          success: false,
          error: 'Access denied: Cannot undo locations you do not own'
        };
      }

      // Delete locations
      const { error: deleteError } = await supabase
        .from('locations')
        .delete()
        .in('id', locationIds);

      if (deleteError) {
        return {
          success: false,
          error: `Failed to delete locations: ${deleteError.message}`
        };
      }

      return {
        success: true,
        data: {
          deletedLocations: locations?.map(l => ({ id: l.id, name: l.name })) || [],
          count: locationIds.length
        }
      };
    } catch (error) {
      console.error('Undo location creation failed:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Undo failed'
      };
    }
  }
}

/**
 * Enhanced hook for managing smart actions in React components
 */
export function useSmartActions(
  sessionId: string, 
  projectId: string, 
  userId: string,
  uiUpdateCallback?: (instructions: UIUpdateInstruction[]) => void
) {
  // Register UI update callback
  if (uiUpdateCallback) {
    SmartActionSystem.registerUIUpdateCallback(sessionId, uiUpdateCallback);
  }

  const executeAction = async (actionType: string, payload: any) => {
    // Validate action before execution
    const validation = await SmartActionSystem.validateAction(actionType, payload, projectId, userId);
    if (!validation.valid) {
      return {
        success: false,
        error: validation.error
      };
    }

    return await SmartActionSystem.executeAction(sessionId, projectId, actionType, payload, userId);
  };

  const undoLastAction = async () => {
    return await SmartActionSystem.undoLastAction(sessionId, userId);
  };

  const getActionHistory = () => {
    return SmartActionSystem.getActionHistory(sessionId);
  };

  const getLastUndoableAction = () => {
    return SmartActionSystem.getLastUndoableAction(sessionId);
  };

  const getActionStatistics = () => {
    return SmartActionSystem.getActionStatistics(sessionId);
  };

  const clearHistory = () => {
    SmartActionSystem.clearActionHistory(sessionId);
  };

  const validateAction = async (actionType: string, payload: any) => {
    return await SmartActionSystem.validateAction(actionType, payload, projectId, userId);
  };

  // Cleanup function
  const cleanup = () => {
    SmartActionSystem.unregisterUIUpdateCallback(sessionId);
  };

  return {
    executeAction,
    undoLastAction,
    getActionHistory,
    getLastUndoableAction,
    getActionStatistics,
    clearHistory,
    validateAction,
    cleanup
  };
}
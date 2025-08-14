import { useCallback, useEffect, useState } from 'react';
import { supabase } from '~/lib/supabase';
import type { UIUpdateInstruction } from '~/lib/smart-action-system';

export interface UIUpdateCallbacks {
  onCharactersUpdated?: (characters: any[]) => void;
  onLocationsUpdated?: (locations: any[]) => void;
  onProjectUpdated?: (project: any) => void;
  onNotification?: (notification: NotificationPayload) => void;
}

export interface NotificationPayload {
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  message: string;
  duration?: number;
}

/**
 * Enhanced hook for managing UI state updates after smart actions
 */
export function useSmartActionUI(projectId: string, callbacks: UIUpdateCallbacks = {}) {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdateTime, setLastUpdateTime] = useState<Date | null>(null);

  const refreshCharacters = useCallback(async () => {
    try {
      setIsRefreshing(true);
      const { data: characters, error } = await supabase
        .from('characters')
        .select('*')
        .eq('project_id', projectId)
        .order('created_at', { ascending: true });

      if (error) {
        console.error('Failed to refresh characters:', error);
        callbacks.onNotification?.({
          type: 'error',
          title: 'Refresh Failed',
          message: 'Failed to refresh characters'
        });
        return;
      }

      callbacks.onCharactersUpdated?.(characters || []);
      setLastUpdateTime(new Date());
    } catch (error) {
      console.error('Error refreshing characters:', error);
      callbacks.onNotification?.({
        type: 'error',
        title: 'Error',
        message: 'Error refreshing characters'
      });
    } finally {
      setIsRefreshing(false);
    }
  }, [projectId, callbacks]);

  const refreshLocations = useCallback(async () => {
    try {
      setIsRefreshing(true);
      const { data: locations, error } = await supabase
        .from('locations')
        .select('*')
        .eq('project_id', projectId)
        .order('created_at', { ascending: true });

      if (error) {
        console.error('Failed to refresh locations:', error);
        callbacks.onNotification?.({
          type: 'error',
          title: 'Refresh Failed',
          message: 'Failed to refresh locations'
        });
        return;
      }

      callbacks.onLocationsUpdated?.(locations || []);
      setLastUpdateTime(new Date());
    } catch (error) {
      console.error('Error refreshing locations:', error);
      callbacks.onNotification?.({
        type: 'error',
        title: 'Error',
        message: 'Error refreshing locations'
      });
    } finally {
      setIsRefreshing(false);
    }
  }, [projectId, callbacks]);

  const refreshProject = useCallback(async () => {
    try {
      setIsRefreshing(true);
      const { data: project, error } = await supabase
        .from('projects')
        .select('*')
        .eq('id', projectId)
        .single();

      if (error) {
        console.error('Failed to refresh project:', error);
        callbacks.onNotification?.({
          type: 'error',
          title: 'Refresh Failed',
          message: 'Failed to refresh project'
        });
        return;
      }

      callbacks.onProjectUpdated?.(project);
      setLastUpdateTime(new Date());
    } catch (error) {
      console.error('Error refreshing project:', error);
      callbacks.onNotification?.({
        type: 'error',
        title: 'Error',
        message: 'Error refreshing project'
      });
    } finally {
      setIsRefreshing(false);
    }
  }, [projectId, callbacks]);

  const refreshAll = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([
        refreshCharacters(),
        refreshLocations(),
        refreshProject()
      ]);
    } finally {
      setIsRefreshing(false);
    }
  }, [refreshCharacters, refreshLocations, refreshProject]);

  /**
   * Processes UI update instructions from smart actions
   */
  const processUIUpdates = useCallback(async (instructions: UIUpdateInstruction[]) => {
    for (const instruction of instructions) {
      try {
        switch (instruction.type) {
          case 'refresh_characters':
            await refreshCharacters();
            break;
          
          case 'refresh_locations':
            await refreshLocations();
            break;
          
          case 'refresh_project':
            await refreshProject();
            break;
          
          case 'show_notification':
            if (instruction.payload && callbacks.onNotification) {
              callbacks.onNotification(instruction.payload as NotificationPayload);
            }
            break;
          
          case 'update_document':
            // Handle document updates if needed
            console.log('Document update instruction received:', instruction.payload);
            break;
          
          default:
            console.warn('Unknown UI update instruction:', instruction.type);
        }
      } catch (error) {
        console.error(`Failed to process UI update instruction ${instruction.type}:`, error);
      }
    }
  }, [refreshCharacters, refreshLocations, refreshProject, callbacks]);

  /**
   * Debounced refresh to prevent excessive API calls
   */
  const debouncedRefresh = useCallback(
    (() => {
      let timeoutId: NodeJS.Timeout;
      return (type: 'characters' | 'locations' | 'project' | 'all') => {
        clearTimeout(timeoutId);
        timeoutId = setTimeout(() => {
          switch (type) {
            case 'characters':
              refreshCharacters();
              break;
            case 'locations':
              refreshLocations();
              break;
            case 'project':
              refreshProject();
              break;
            case 'all':
              refreshAll();
              break;
          }
        }, 300); // 300ms debounce
      };
    })(),
    [refreshCharacters, refreshLocations, refreshProject, refreshAll]
  );

  return {
    refreshCharacters,
    refreshLocations,
    refreshProject,
    refreshAll,
    processUIUpdates,
    debouncedRefresh,
    isRefreshing,
    lastUpdateTime
  };
}
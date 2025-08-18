import { dataService } from './data-service-adapter';
import { supabase } from './supabase';
import { logger } from './logger';
import type { 
  Database, 
  Profile, 
  Project, 
  Document, 
  Character, 
  Location,
  ProjectType,
  ProjectGenre,
  DocumentType 
} from './database.types';

// Profile operations
export const profileService = {
  async getProfile(userId: string): Promise<Profile | null> {
    return dataService.getProfile(userId);
  },

  async updateProfile(userId: string, updates: Partial<Profile>): Promise<Profile | null> {
    return dataService.updateProfile(userId, updates);
  }
};

// Project operations
export const projectService = {
  async getUserProjects(userId: string): Promise<Project[]> {
    return dataService.getUserProjects(userId);
  },

  async getProject(projectId: string, userId?: string): Promise<Project | null> {
    return dataService.getProject(projectId, userId);
  },

  async createProject(userId: string, projectData: Omit<Project, 'id' | 'user_id' | 'created_at' | 'updated_at'>): Promise<Project> {
    return dataService.createProject(userId, projectData);
  },

  async updateProject(projectId: string, updates: Partial<Project>): Promise<Project> {
    return dataService.updateProject(projectId, updates);
  },

  async deleteProject(projectId: string): Promise<void> {
    return dataService.deleteProject(projectId);
  }
};

// Document operations
export const documentService = {
  async getProjectDocuments(projectId: string): Promise<Document[]> {
    return dataService.getProjectDocuments(projectId);
  },

  async getDocument(documentId: string): Promise<Document | null> {
    return dataService.getDocument(documentId);
  },

  async createDocument(documentData: Omit<Document, 'id' | 'created_at' | 'updated_at' | 'word_count'>): Promise<Document> {
    return dataService.createDocument(documentData);
  },

  async updateDocument(documentId: string, updates: Partial<Document>): Promise<Document> {
    return dataService.updateDocument(documentId, updates);
  },

  async deleteDocument(documentId: string): Promise<void> {
    return dataService.deleteDocument(documentId);
  },

  async autoSaveDocument(documentId: string, content: string): Promise<void> {
    return dataService.autoSaveDocument(documentId, content);
  }
};

// Character operations
export const characterService = {
  async getProjectCharacters(projectId: string): Promise<Character[]> {
    return dataService.getProjectCharacters(projectId);
  },

  async createCharacter(characterData: Omit<Character, 'id' | 'created_at' | 'updated_at'>): Promise<Character> {
    return dataService.createCharacter(characterData);
  },

  async updateCharacter(characterId: string, updates: Partial<Character>): Promise<Character> {
    return dataService.updateCharacter(characterId, updates);
  },

  async deleteCharacter(characterId: string): Promise<void> {
    return dataService.deleteCharacter(characterId);
  }
};

// Location operations
export const locationService = {
  async getProjectLocations(projectId: string): Promise<Location[]> {
    return dataService.getProjectLocations(projectId);
  },

  async createLocation(locationData: Omit<Location, 'id' | 'created_at' | 'updated_at'>): Promise<Location> {
    return dataService.createLocation(locationData);
  },

  async updateLocation(locationId: string, updates: Partial<Location>): Promise<Location> {
    return dataService.updateLocation(locationId, updates);
  },

  async deleteLocation(locationId: string): Promise<void> {
    return dataService.deleteLocation(locationId);
  }
};

// Service info
export const serviceInfo = {
  getCurrentAdapter() {
    return dataService.getCurrentAdapterInfo();
  },

  async switchToSupabase(): Promise<boolean> {
    return dataService.switchToSupabase();
  },

  switchToLocalStorage(): void {
    dataService.switchToLocalStorage();
  },

  async waitForInitialization(): Promise<void> {
    return dataService.waitForInitialization();
  }
};

// Real-time subscriptions (only works with Supabase)
export const realtimeService = {
  subscribeToProject(projectId: string, callback: (payload: any) => void) {
    const adapterInfo = dataService.getCurrentAdapterInfo();
    if (!adapterInfo.supportsRealtime) {
      logger.debug('Realtime subscriptions not supported with current adapter:', adapterInfo.name);
      return { unsubscribe: () => {} };
    }

    // Check if supabase is available
    if (!supabase) {
      logger.warn('Supabase client not available for realtime subscriptions');
      return { unsubscribe: () => {} };
    }

    try {
      return supabase
        .channel(`project:${projectId}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'projects',
            filter: `id=eq.${projectId}`
          },
          callback
        )
        .subscribe();
    } catch (error) {
      logger.error('Failed to subscribe to project changes:', error);
      return { unsubscribe: () => {} };
    }
  },

  subscribeToUserProjects(userId: string, callback: (payload: any) => void) {
    const adapterInfo = dataService.getCurrentAdapterInfo();
    if (!adapterInfo.supportsRealtime) {
      logger.debug('Realtime subscriptions not supported with current adapter:', adapterInfo.name);
      return { unsubscribe: () => {} };
    }

    // Check if supabase is available
    if (!supabase) {
      logger.warn('Supabase client not available for realtime subscriptions');
      return { unsubscribe: () => {} };
    }

    try {
      return supabase
        .channel(`user_projects:${userId}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'projects',
            filter: `user_id=eq.${userId}`
          },
          callback
        )
        .subscribe();
    } catch (error) {
      logger.error('Failed to subscribe to user projects:', error);
      return { unsubscribe: () => {} };
    }
  },

  subscribeToDocuments(projectId: string, callback: (payload: any) => void) {
    const adapterInfo = dataService.getCurrentAdapterInfo();
    if (!adapterInfo.supportsRealtime) {
      logger.debug('Realtime subscriptions not supported with current adapter:', adapterInfo.name);
      return { unsubscribe: () => {} };
    }

    // Check if supabase is available
    if (!supabase) {
      logger.warn('Supabase client not available for realtime subscriptions');
      return { unsubscribe: () => {} };
    }

    try {
      return supabase
        .channel(`documents:${projectId}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'documents',
            filter: `project_id=eq.${projectId}`
          },
          callback
        )
        .subscribe();
    } catch (error) {
      logger.error('Failed to subscribe to document changes:', error);
      return { unsubscribe: () => {} };
    }
  },

  // Subscribe to specific document changes
  subscribeToDocument(documentId: string, callback: (payload: any) => void) {
    const adapterInfo = dataService.getCurrentAdapterInfo();
    if (!adapterInfo.supportsRealtime) {
      logger.debug('Realtime subscriptions not supported with current adapter:', adapterInfo.name);
      return { unsubscribe: () => {} };
    }

    // Check if supabase is available
    if (!supabase) {
      logger.warn('Supabase client not available for realtime subscriptions');
      return { unsubscribe: () => {} };
    }

    try {
      return supabase
        .channel(`document:${documentId}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'documents',
            filter: `id=eq.${documentId}`
          },
          callback
        )
        .subscribe();
    } catch (error) {
      logger.error('Failed to subscribe to document changes:', error);
      return { unsubscribe: () => {} };
    }
  }
};

// Utility functions
export const dbUtils = {
  async testConnection(): Promise<boolean> {
    try {
      const adapterInfo = dataService.getCurrentAdapterInfo();
      if (adapterInfo.name === 'Local Storage') {
        return true; // Local storage is always available
      }

      // Test with a simple query
      const projects = await dataService.getUserProjects('test');
      return true;
    } catch (error) {
      console.error('Database connection test failed:', error);
      return false;
    }
  },

  async getUserStats(userId: string) {
    try {
      const projects = await dataService.getUserProjects(userId);
      const projectCount = projects.length;
      const totalWords = projects.reduce((sum, p) => sum + (p.current_word_count || 0), 0);

      return {
        projectCount,
        totalWords
      };
    } catch (error) {
      console.error('Failed to get user stats:', error);
      return {
        projectCount: 0,
        totalWords: 0
      };
    }
  },

  getAdapterInfo() {
    return dataService.getCurrentAdapterInfo();
  }
};
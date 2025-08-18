/**
 * Local Storage Manager
 * Handles all local data persistence without external dependencies
 */

export interface Project {
  id: string;
  title: string;
  description?: string;
  genre: string;
  project_type: string;
  created_at: string;
  updated_at: string;
  current_word_count: number;
  target_word_count?: number;
  status: 'draft' | 'in_progress' | 'completed' | 'archived';
  settings: ProjectSettings;
  metadata: Record<string, any>;
}

export interface Document {
  id: string;
  project_id: string;
  title: string;
  content: string;
  document_type: 'chapter' | 'scene' | 'character_profile' | 'location_profile' | 'outline' | 'notes';
  parent_id?: string;
  order_index: number;
  word_count: number;
  created_at: string;
  updated_at: string;
  metadata: Record<string, any>;
}

export interface Character {
  id: string;
  project_id: string;
  name: string;
  role: 'protagonist' | 'antagonist' | 'supporting' | 'minor';
  description?: string;
  traits: string[];
  dialogue_style?: string;
  relationships: string[];
  first_appearance?: string;
  created_at: string;
  updated_at: string;
}

export interface Location {
  id: string;
  project_id: string;
  name: string;
  description?: string;
  location_type: string;
  importance: 'major' | 'minor';
  first_appearance?: string;
  created_at: string;
  updated_at: string;
}

export interface ProjectSettings {
  language: string;
  theme: 'light' | 'dark' | 'auto';
  autoSave: boolean;
  autoSaveInterval: number;
  wordCountGoal?: number;
  dailyWordGoal?: number;
  notifications: boolean;
}

export interface ProjectSummary {
  id: string;
  title: string;
  genre: string;
  current_word_count: number;
  target_word_count?: number;
  updated_at: string;
  status: string;
}

export interface StorageStats {
  totalProjects: number;
  totalDocuments: number;
  totalWords: number;
  storageUsed: number; // in bytes
  lastBackup?: string;
}

export class LocalStorageManager {
  private readonly PREFIX = 'sonnetryai_';
  private readonly VERSION = '1.0';
  private cache: Map<string, any> = new Map();
  private autoSaveTimers: Map<string, NodeJS.Timeout> = new Map();

  constructor() {
    // Only initialize if we're in a browser environment
    if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
      this.initializeStorage();
      this.setupAutoCleanup();
    }
  }

  /**
   * Check if localStorage is available
   */
  private isStorageAvailable(): boolean {
    return typeof window !== 'undefined' && typeof localStorage !== 'undefined';
  }

  /**
   * Initialize storage with default settings
   */
  private initializeStorage(): void {
    if (!this.isStorageAvailable()) return;
    
    // Check if this is first time initialization
    const version = localStorage.getItem(`${this.PREFIX}version`);
    if (!version) {
      localStorage.setItem(`${this.PREFIX}version`, this.VERSION);
      localStorage.setItem(`${this.PREFIX}initialized_at`, new Date().toISOString());
      
      // Create default project list
      this.saveProjectList([]);
    }
  }

  /**
   * Setup automatic cleanup of old data
   */
  private setupAutoCleanup(): void {
    // Clean up cache every 5 minutes
    setInterval(() => {
      this.cleanupCache();
    }, 5 * 60 * 1000);
  }

  /**
   * Generate unique ID (UUID format for compatibility with Supabase)
   */
  private generateId(): string {
    return crypto.randomUUID();
  }

  /**
   * Get storage key for a specific item
   */
  private getStorageKey(type: string, id?: string): string {
    return id ? `${this.PREFIX}${type}_${id}` : `${this.PREFIX}${type}`;
  }

  /**
   * Save data to localStorage with caching
   */
  private saveToStorage(key: string, data: any): void {
    if (!this.isStorageAvailable()) {
      console.warn('localStorage not available, storing in memory cache only');
      this.cache.set(key, data);
      return;
    }

    try {
      const serialized = JSON.stringify({
        data,
        timestamp: Date.now(),
        version: this.VERSION
      });
      
      localStorage.setItem(key, serialized);
      this.cache.set(key, data);
    } catch (error) {
      console.error('Failed to save to localStorage:', error);
      throw new Error('Storage quota exceeded or data serialization failed');
    }
  }

  /**
   * Load data from localStorage with caching
   */
  private loadFromStorage<T>(key: string): T | null {
    // Check cache first
    if (this.cache.has(key)) {
      return this.cache.get(key);
    }

    if (!this.isStorageAvailable()) {
      return null;
    }

    try {
      const stored = localStorage.getItem(key);
      if (!stored) return null;

      const parsed = JSON.parse(stored);
      
      // Validate version compatibility
      if (parsed.version !== this.VERSION) {
        console.warn(`Version mismatch for ${key}: ${parsed.version} vs ${this.VERSION}`);
        // Could implement migration logic here
      }

      this.cache.set(key, parsed.data);
      return parsed.data;
    } catch (error) {
      console.error(`Failed to load from localStorage: ${key}`, error);
      return null;
    }
  }

  /**
   * Remove data from localStorage and cache
   */
  private removeFromStorage(key: string): void {
    if (this.isStorageAvailable()) {
      localStorage.removeItem(key);
    }
    this.cache.delete(key);
  }

  /**
   * Clean up old cache entries
   */
  private cleanupCache(): void {
    const maxCacheSize = 100;
    if (this.cache.size > maxCacheSize) {
      // Remove oldest entries (simple LRU-like cleanup)
      const entries = Array.from(this.cache.entries());
      const toRemove = entries.slice(0, entries.length - maxCacheSize);
      toRemove.forEach(([key]) => this.cache.delete(key));
    }
  }

  // Project Management

  /**
   * Create a new project
   */
  async createProject(projectData: Omit<Project, 'id' | 'created_at' | 'updated_at'>): Promise<Project> {
    const now = new Date().toISOString();
    const project: Project = {
      id: this.generateId(),
      created_at: now,
      updated_at: now,
      current_word_count: 0,
      status: 'draft',
      settings: {
        language: 'ko',
        theme: 'dark',
        autoSave: true,
        autoSaveInterval: 2000,
        notifications: true,
        ...projectData.settings
      },
      metadata: {},
      ...projectData
    };

    // Save project
    const projectKey = this.getStorageKey('project', project.id);
    this.saveToStorage(projectKey, project);

    // Update project list
    await this.updateProjectList(project);

    return project;
  }

  /**
   * Save an existing project (for test mode compatibility)
   */
  async saveProject(project: Project): Promise<Project> {
    // Save project
    const projectKey = this.getStorageKey('project', project.id);
    this.saveToStorage(projectKey, project);

    // Update project list
    await this.updateProjectList(project);

    return project;
  }

  /**
   * Load a project by ID
   */
  async loadProject(id: string): Promise<Project | null> {
    const projectKey = this.getStorageKey('project', id);
    return this.loadFromStorage<Project>(projectKey);
  }

  /**
   * Update an existing project
   */
  async updateProject(id: string, updates: Partial<Project>): Promise<Project> {
    const existing = await this.loadProject(id);
    if (!existing) {
      throw new Error(`Project not found: ${id}`);
    }

    const updated: Project = {
      ...existing,
      ...updates,
      updated_at: new Date().toISOString()
    };

    const projectKey = this.getStorageKey('project', id);
    this.saveToStorage(projectKey, updated);

    // Update project list
    await this.updateProjectList(updated);

    return updated;
  }

  /**
   * Delete a project and all its related data
   */
  async deleteProject(id: string): Promise<void> {
    // Delete all documents
    const documents = await this.getProjectDocuments(id);
    for (const doc of documents) {
      await this.deleteDocument(doc.id);
    }

    // Delete all characters
    const characters = await this.getProjectCharacters(id);
    for (const char of characters) {
      await this.deleteCharacter(char.id);
    }

    // Delete all locations
    const locations = await this.getProjectLocations(id);
    for (const loc of locations) {
      await this.deleteLocation(loc.id);
    }

    // Delete project
    const projectKey = this.getStorageKey('project', id);
    this.removeFromStorage(projectKey);

    // Update project list
    const projects = await this.listProjects();
    const filtered = projects.filter(p => p.id !== id);
    this.saveProjectList(filtered);
  }

  /**
   * List all projects
   */
  async listProjects(): Promise<ProjectSummary[]> {
    const listKey = this.getStorageKey('project_list');
    const projects = this.loadFromStorage<ProjectSummary[]>(listKey) || [];
    
    // Sort by updated_at descending
    return projects.sort((a, b) => 
      new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
    );
  }

  /**
   * Update project list with project summary
   */
  private async updateProjectList(project: Project): Promise<void> {
    const projects = await this.listProjects();
    const existingIndex = projects.findIndex(p => p.id === project.id);

    const summary: ProjectSummary = {
      id: project.id,
      title: project.title,
      genre: project.genre,
      current_word_count: project.current_word_count,
      target_word_count: project.target_word_count,
      updated_at: project.updated_at,
      status: project.status
    };

    if (existingIndex >= 0) {
      projects[existingIndex] = summary;
    } else {
      projects.push(summary);
    }

    this.saveProjectList(projects);
  }

  /**
   * Save project list
   */
  private saveProjectList(projects: ProjectSummary[]): void {
    const listKey = this.getStorageKey('project_list');
    this.saveToStorage(listKey, projects);
  }

  // Document Management

  /**
   * Create a new document
   */
  async createDocument(documentData: Omit<Document, 'id' | 'created_at' | 'updated_at' | 'word_count'>): Promise<Document> {
    const now = new Date().toISOString();
    const document: Document = {
      id: this.generateId(),
      created_at: now,
      updated_at: now,
      word_count: this.countWords(documentData.content || ''),
      metadata: {},
      ...documentData
    };

    const docKey = this.getStorageKey('document', document.id);
    this.saveToStorage(docKey, document);

    // Update project word count
    await this.updateProjectWordCount(document.project_id);

    return document;
  }

  /**
   * Load a document by ID
   */
  async loadDocument(id: string): Promise<Document | null> {
    const docKey = this.getStorageKey('document', id);
    return this.loadFromStorage<Document>(docKey);
  }

  /**
   * Update a document
   */
  async updateDocument(id: string, updates: Partial<Document>): Promise<Document> {
    const existing = await this.loadDocument(id);
    if (!existing) {
      throw new Error(`Document not found: ${id}`);
    }

    const updated: Document = {
      ...existing,
      ...updates,
      updated_at: new Date().toISOString()
    };

    // Update word count if content changed
    if (updates.content !== undefined) {
      updated.word_count = this.countWords(updates.content);
    }

    const docKey = this.getStorageKey('document', id);
    this.saveToStorage(docKey, updated);

    // Update project word count
    await this.updateProjectWordCount(updated.project_id);

    return updated;
  }

  /**
   * Delete a document
   */
  async deleteDocument(id: string): Promise<void> {
    const document = await this.loadDocument(id);
    if (!document) return;

    const docKey = this.getStorageKey('document', id);
    this.removeFromStorage(docKey);

    // Update project word count
    await this.updateProjectWordCount(document.project_id);
  }

  /**
   * Get all documents for a project
   */
  async getProjectDocuments(projectId: string): Promise<Document[]> {
    const documents: Document[] = [];
    
    // Scan localStorage for documents belonging to this project
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith(`${this.PREFIX}document_`)) {
        const doc = this.loadFromStorage<Document>(key);
        if (doc && doc.project_id === projectId) {
          documents.push(doc);
        }
      }
    }

    // Sort by order_index
    return documents.sort((a, b) => a.order_index - b.order_index);
  }

  /**
   * Auto-save document with debouncing
   */
  async autoSaveDocument(id: string, content: string, debounceMs: number = 2000): Promise<void> {
    // Clear existing timer
    const existingTimer = this.autoSaveTimers.get(id);
    if (existingTimer) {
      clearTimeout(existingTimer);
    }

    // Set new timer
    const timer = setTimeout(async () => {
      try {
        await this.updateDocument(id, { content });
        console.log(`Auto-saved document: ${id}`);
      } catch (error) {
        console.error(`Auto-save failed for document ${id}:`, error);
      } finally {
        this.autoSaveTimers.delete(id);
      }
    }, debounceMs);

    this.autoSaveTimers.set(id, timer);
  }

  // Character Management

  /**
   * Create a new character
   */
  async createCharacter(characterData: Omit<Character, 'id' | 'created_at' | 'updated_at'>): Promise<Character> {
    const now = new Date().toISOString();
    const character: Character = {
      id: this.generateId(),
      created_at: now,
      updated_at: now,
      traits: [],
      relationships: [],
      ...characterData
    };

    const charKey = this.getStorageKey('character', character.id);
    this.saveToStorage(charKey, character);

    return character;
  }

  /**
   * Load a character by ID
   */
  async loadCharacter(id: string): Promise<Character | null> {
    const charKey = this.getStorageKey('character', id);
    return this.loadFromStorage<Character>(charKey);
  }

  /**
   * Update a character
   */
  async updateCharacter(id: string, updates: Partial<Character>): Promise<Character> {
    const existing = await this.loadCharacter(id);
    if (!existing) {
      throw new Error(`Character not found: ${id}`);
    }

    const updated: Character = {
      ...existing,
      ...updates,
      updated_at: new Date().toISOString()
    };

    const charKey = this.getStorageKey('character', id);
    this.saveToStorage(charKey, updated);

    return updated;
  }

  /**
   * Delete a character
   */
  async deleteCharacter(id: string): Promise<void> {
    const charKey = this.getStorageKey('character', id);
    this.removeFromStorage(charKey);
  }

  /**
   * Get all characters for a project
   */
  async getProjectCharacters(projectId: string): Promise<Character[]> {
    const characters: Character[] = [];
    
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith(`${this.PREFIX}character_`)) {
        const char = this.loadFromStorage<Character>(key);
        if (char && char.project_id === projectId) {
          characters.push(char);
        }
      }
    }

    return characters.sort((a, b) => a.name.localeCompare(b.name));
  }

  // Location Management

  /**
   * Create a new location
   */
  async createLocation(locationData: Omit<Location, 'id' | 'created_at' | 'updated_at'>): Promise<Location> {
    const now = new Date().toISOString();
    const location: Location = {
      id: this.generateId(),
      created_at: now,
      updated_at: now,
      ...locationData
    };

    const locKey = this.getStorageKey('location', location.id);
    this.saveToStorage(locKey, location);

    return location;
  }

  /**
   * Load a location by ID
   */
  async loadLocation(id: string): Promise<Location | null> {
    const locKey = this.getStorageKey('location', id);
    return this.loadFromStorage<Location>(locKey);
  }

  /**
   * Update a location
   */
  async updateLocation(id: string, updates: Partial<Location>): Promise<Location> {
    const existing = await this.loadLocation(id);
    if (!existing) {
      throw new Error(`Location not found: ${id}`);
    }

    const updated: Location = {
      ...existing,
      ...updates,
      updated_at: new Date().toISOString()
    };

    const locKey = this.getStorageKey('location', id);
    this.saveToStorage(locKey, updated);

    return updated;
  }

  /**
   * Delete a location
   */
  async deleteLocation(id: string): Promise<void> {
    const locKey = this.getStorageKey('location', id);
    this.removeFromStorage(locKey);
  }

  /**
   * Get all locations for a project
   */
  async getProjectLocations(projectId: string): Promise<Location[]> {
    const locations: Location[] = [];
    
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith(`${this.PREFIX}location_`)) {
        const loc = this.loadFromStorage<Location>(key);
        if (loc && loc.project_id === projectId) {
          locations.push(loc);
        }
      }
    }

    return locations.sort((a, b) => a.name.localeCompare(b.name));
  }

  // Utility Methods

  /**
   * Count words in text
   */
  private countWords(text: string): number {
    if (!text) return 0;
    return text.trim().split(/\s+/).filter(word => word.length > 0).length;
  }

  /**
   * Update project word count based on all documents
   */
  private async updateProjectWordCount(projectId: string): Promise<void> {
    const documents = await this.getProjectDocuments(projectId);
    const totalWords = documents.reduce((sum, doc) => sum + doc.word_count, 0);
    
    await this.updateProject(projectId, { current_word_count: totalWords });
  }

  /**
   * Get storage statistics
   */
  async getStorageStats(): Promise<StorageStats> {
    const projects = await this.listProjects();
    let totalDocuments = 0;
    let totalWords = 0;

    for (const project of projects) {
      const documents = await this.getProjectDocuments(project.id);
      totalDocuments += documents.length;
      totalWords += project.current_word_count;
    }

    // Calculate storage usage
    let storageUsed = 0;
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith(this.PREFIX)) {
        const value = localStorage.getItem(key);
        if (value) {
          storageUsed += key.length + value.length;
        }
      }
    }

    return {
      totalProjects: projects.length,
      totalDocuments,
      totalWords,
      storageUsed,
      lastBackup: this.loadFromStorage<string>(this.getStorageKey('last_backup'))
    };
  }

  /**
   * Export all data for backup
   */
  async exportData(): Promise<{
    version: string;
    exportedAt: string;
    projects: Project[];
    documents: Document[];
    characters: Character[];
    locations: Location[];
  }> {
    const projects = [];
    const documents = [];
    const characters = [];
    const locations = [];

    // Collect all data
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key?.startsWith(this.PREFIX)) continue;

      const data = this.loadFromStorage(key);
      if (!data) continue;

      if (key.includes('project_') && !key.includes('project_list')) {
        projects.push(data);
      } else if (key.includes('document_')) {
        documents.push(data);
      } else if (key.includes('character_')) {
        characters.push(data);
      } else if (key.includes('location_')) {
        locations.push(data);
      }
    }

    return {
      version: this.VERSION,
      exportedAt: new Date().toISOString(),
      projects,
      documents,
      characters,
      locations
    };
  }

  /**
   * Import data from backup
   */
  async importData(data: {
    projects: Project[];
    documents: Document[];
    characters: Character[];
    locations: Location[];
  }): Promise<void> {
    // Import projects
    for (const project of data.projects) {
      const projectKey = this.getStorageKey('project', project.id);
      this.saveToStorage(projectKey, project);
    }

    // Import documents
    for (const document of data.documents) {
      const docKey = this.getStorageKey('document', document.id);
      this.saveToStorage(docKey, document);
    }

    // Import characters
    for (const character of data.characters) {
      const charKey = this.getStorageKey('character', character.id);
      this.saveToStorage(charKey, character);
    }

    // Import locations
    for (const location of data.locations) {
      const locKey = this.getStorageKey('location', location.id);
      this.saveToStorage(locKey, location);
    }

    // Rebuild project list
    const projectSummaries: ProjectSummary[] = data.projects.map(p => ({
      id: p.id,
      title: p.title,
      genre: p.genre,
      current_word_count: p.current_word_count,
      target_word_count: p.target_word_count,
      updated_at: p.updated_at,
      status: p.status
    }));

    this.saveProjectList(projectSummaries);

    // Save import timestamp
    const backupKey = this.getStorageKey('last_backup');
    this.saveToStorage(backupKey, new Date().toISOString());
  }

  /**
   * Clear all data (use with caution)
   */
  async clearAllData(): Promise<void> {
    const keysToRemove = [];
    
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith(this.PREFIX)) {
        keysToRemove.push(key);
      }
    }

    keysToRemove.forEach(key => localStorage.removeItem(key));
    this.cache.clear();
    this.autoSaveTimers.clear();
  }

  /**
   * Force save all pending auto-saves
   */
  async flushAutoSaves(): Promise<void> {
    const promises = [];
    
    for (const [docId, timer] of this.autoSaveTimers) {
      clearTimeout(timer);
      promises.push(this.loadDocument(docId).then(doc => {
        if (doc) {
          return this.updateDocument(docId, { content: doc.content });
        }
      }));
    }

    this.autoSaveTimers.clear();
    await Promise.all(promises);
  }
}
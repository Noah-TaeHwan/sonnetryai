/**
 * Advanced Context Management System
 * Handles conversation history, project context, and real-time synchronization
 * for AI chat sessions with token optimization and debounced updates
 */

import { supabase } from './supabase';
import type { 
  ChatMessageWithActions, 
  Project, 
  Character, 
  Location, 
  Document,
  ChatContext 
} from './database.types';

export interface ContextualMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  context: ChatContext;
  tokenCount: number;
  relevanceScore: number; // 0-1, how relevant this message is to current context
}

export interface ProjectContextSnapshot {
  project: Project;
  characters: Character[];
  locations: Location[];
  documents: Document[];
  lastUpdated: Date;
  version: number; // Incremented on each update
}

export interface DocumentEditContext {
  documentId: string;
  content: string;
  cursorPosition: number;
  selectedText?: string;
  lastModified: Date;
  wordCount: number;
}

export interface ContextUpdateEvent {
  type: 'project_changed' | 'character_updated' | 'location_updated' | 'document_edited';
  timestamp: Date;
  data: any;
  affectedSessions: string[];
}

export interface TokenOptimizationConfig {
  maxContextTokens: number;
  maxHistoryMessages: number;
  prioritizeRecentMessages: boolean;
  includeProjectContext: boolean;
  includeDocumentContext: boolean;
  compressionThreshold: number; // Token count threshold for compression
}

export class AdvancedContextManager {
  private static instance: AdvancedContextManager;
  private contextCache = new Map<string, ProjectContextSnapshot>();
  private messageHistory = new Map<string, ContextualMessage[]>();
  private documentContexts = new Map<string, DocumentEditContext>();
  private updateQueue = new Map<string, NodeJS.Timeout>();
  private subscriptions = new Map<string, () => void>();
  
  private readonly DEFAULT_CONFIG: TokenOptimizationConfig = {
    maxContextTokens: 8000, // Leave room for response
    maxHistoryMessages: 10,
    prioritizeRecentMessages: true,
    includeProjectContext: true,
    includeDocumentContext: true,
    compressionThreshold: 6000
  };

  static getInstance(): AdvancedContextManager {
    if (!AdvancedContextManager.instance) {
      AdvancedContextManager.instance = new AdvancedContextManager();
    }
    return AdvancedContextManager.instance;
  }

  /**
   * Initializes context management for a chat session
   */
  async initializeSession(
    sessionId: string,
    projectId: string,
    config?: Partial<TokenOptimizationConfig>
  ): Promise<void> {
    const finalConfig = { ...this.DEFAULT_CONFIG, ...config };
    
    // Load project context snapshot
    await this.loadProjectContext(projectId);
    
    // Load conversation history with token optimization
    await this.loadConversationHistory(sessionId, finalConfig);
    
    // Set up real-time subscriptions
    this.setupRealtimeSubscriptions(sessionId, projectId);
  }

  /**
   * Loads and caches project context
   */
  private async loadProjectContext(projectId: string): Promise<ProjectContextSnapshot> {
    // Check cache first
    const cached = this.contextCache.get(projectId);
    if (cached && this.isContextFresh(cached)) {
      return cached;
    }

    try {
      // Load project data
      const [projectResult, charactersResult, locationsResult, documentsResult] = await Promise.all([
        supabase.from('projects').select('*').eq('id', projectId).single(),
        supabase.from('characters').select('*').eq('project_id', projectId),
        supabase.from('locations').select('*').eq('project_id', projectId),
        supabase.from('documents').select('*').eq('project_id', projectId).order('created_at', { ascending: true })
      ]);

      if (projectResult.error) {
        throw new Error(`Failed to load project: ${projectResult.error.message}`);
      }

      const snapshot: ProjectContextSnapshot = {
        project: projectResult.data,
        characters: charactersResult.data || [],
        locations: locationsResult.data || [],
        documents: documentsResult.data || [],
        lastUpdated: new Date(),
        version: cached ? cached.version + 1 : 1
      };

      // Cache the snapshot
      this.contextCache.set(projectId, snapshot);
      
      return snapshot;
    } catch (error) {
      console.error('Failed to load project context:', error);
      throw error;
    }
  }

  /**
   * Loads conversation history with token optimization
   */
  private async loadConversationHistory(
    sessionId: string,
    config: TokenOptimizationConfig
  ): Promise<ContextualMessage[]> {
    try {
      // Load raw messages from database
      const { data: rawMessages, error } = await supabase
        .from('chat_messages')
        .select('*')
        .eq('session_id', sessionId)
        .order('created_at', { ascending: false })
        .limit(config.maxHistoryMessages * 2); // Load more than needed for filtering

      if (error) {
        throw new Error(`Failed to load conversation history: ${error.message}`);
      }

      // Convert to contextual messages with token counting
      const contextualMessages: ContextualMessage[] = (rawMessages || [])
        .map(msg => ({
          id: msg.id,
          role: msg.role as 'user' | 'assistant',
          content: msg.content,
          timestamp: new Date(msg.created_at),
          context: msg.context || {},
          tokenCount: this.estimateTokens(msg.content),
          relevanceScore: this.calculateRelevanceScore(msg, rawMessages || [])
        }))
        .reverse(); // Restore chronological order

      // Optimize for token limits
      const optimizedHistory = this.optimizeMessageHistory(contextualMessages, config);
      
      // Cache the optimized history
      this.messageHistory.set(sessionId, optimizedHistory);
      
      return optimizedHistory;
    } catch (error) {
      console.error('Failed to load conversation history:', error);
      return [];
    }
  }

  /**
   * Optimizes message history for token limits
   */
  private optimizeMessageHistory(
    messages: ContextualMessage[],
    config: TokenOptimizationConfig
  ): ContextualMessage[] {
    if (messages.length === 0) return [];

    let totalTokens = 0;
    const optimizedMessages: ContextualMessage[] = [];
    
    // Always include the most recent messages
    const recentMessages = messages.slice(-config.maxHistoryMessages);
    
    if (config.prioritizeRecentMessages) {
      // Start from most recent and work backwards
      for (let i = recentMessages.length - 1; i >= 0; i--) {
        const message = recentMessages[i];
        
        if (totalTokens + message.tokenCount <= config.maxContextTokens) {
          optimizedMessages.unshift(message);
          totalTokens += message.tokenCount;
        } else if (totalTokens < config.compressionThreshold) {
          // Try to compress the message if we haven't hit compression threshold
          const compressed = this.compressMessage(message);
          if (totalTokens + compressed.tokenCount <= config.maxContextTokens) {
            optimizedMessages.unshift(compressed);
            totalTokens += compressed.tokenCount;
          }
        }
      }
    } else {
      // Include messages based on relevance score
      const sortedByRelevance = [...recentMessages].sort((a, b) => b.relevanceScore - a.relevanceScore);
      
      for (const message of sortedByRelevance) {
        if (totalTokens + message.tokenCount <= config.maxContextTokens) {
          optimizedMessages.push(message);
          totalTokens += message.tokenCount;
        }
      }
      
      // Sort back to chronological order
      optimizedMessages.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
    }

    return optimizedMessages;
  }

  /**
   * Compresses a message to reduce token count
   */
  private compressMessage(message: ContextualMessage): ContextualMessage {
    let compressedContent = message.content;
    
    // Remove excessive whitespace
    compressedContent = compressedContent.replace(/\s+/g, ' ').trim();
    
    // Truncate very long messages
    if (compressedContent.length > 500) {
      compressedContent = compressedContent.substring(0, 450) + '... [truncated]';
    }
    
    return {
      ...message,
      content: compressedContent,
      tokenCount: this.estimateTokens(compressedContent)
    };
  }

  /**
   * Calculates relevance score for a message
   */
  private calculateRelevanceScore(message: any, allMessages: any[]): number {
    let score = 0.5; // Base score
    
    // Recent messages are more relevant
    const messageIndex = allMessages.findIndex(m => m.id === message.id);
    const recencyScore = messageIndex / allMessages.length;
    score += recencyScore * 0.3;
    
    // Messages with context are more relevant
    if (message.context && Object.keys(message.context).length > 0) {
      score += 0.2;
    }
    
    // Longer messages might be more relevant (but not always)
    const lengthScore = Math.min(message.content.length / 1000, 1) * 0.1;
    score += lengthScore;
    
    return Math.min(score, 1);
  }

  /**
   * Sets up real-time subscriptions for context updates
   */
  private setupRealtimeSubscriptions(sessionId: string, projectId: string): void {
    // Subscribe to project changes
    const projectSubscription = supabase
      .channel(`project-${projectId}`)
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'projects', filter: `id=eq.${projectId}` },
        (payload) => this.handleProjectUpdate(payload, sessionId, projectId)
      )
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'characters', filter: `project_id=eq.${projectId}` },
        (payload) => this.handleCharacterUpdate(payload, sessionId, projectId)
      )
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'locations', filter: `project_id=eq.${projectId}` },
        (payload) => this.handleLocationUpdate(payload, sessionId, projectId)
      )
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'documents', filter: `project_id=eq.${projectId}` },
        (payload) => this.handleDocumentUpdate(payload, sessionId, projectId)
      )
      .subscribe();

    // Store subscription for cleanup
    this.subscriptions.set(sessionId, () => {
      supabase.removeChannel(projectSubscription);
    });
  }

  /**
   * Handles project updates
   */
  private async handleProjectUpdate(payload: any, sessionId: string, projectId: string): Promise<void> {
    console.log('Project updated:', payload);
    
    // Invalidate cache
    this.contextCache.delete(projectId);
    
    // Reload project context
    await this.loadProjectContext(projectId);
    
    // Emit update event
    this.emitContextUpdate({
      type: 'project_changed',
      timestamp: new Date(),
      data: payload,
      affectedSessions: [sessionId]
    });
  }

  /**
   * Handles character updates
   */
  private async handleCharacterUpdate(payload: any, sessionId: string, projectId: string): Promise<void> {
    console.log('Character updated:', payload);
    
    // Invalidate cache
    this.contextCache.delete(projectId);
    
    // Reload project context
    await this.loadProjectContext(projectId);
    
    // Emit update event
    this.emitContextUpdate({
      type: 'character_updated',
      timestamp: new Date(),
      data: payload,
      affectedSessions: [sessionId]
    });
  }

  /**
   * Handles location updates
   */
  private async handleLocationUpdate(payload: any, sessionId: string, projectId: string): Promise<void> {
    console.log('Location updated:', payload);
    
    // Invalidate cache
    this.contextCache.delete(projectId);
    
    // Reload project context
    await this.loadProjectContext(projectId);
    
    // Emit update event
    this.emitContextUpdate({
      type: 'location_updated',
      timestamp: new Date(),
      data: payload,
      affectedSessions: [sessionId]
    });
  }

  /**
   * Handles document updates
   */
  private async handleDocumentUpdate(payload: any, sessionId: string, projectId: string): Promise<void> {
    console.log('Document updated:', payload);
    
    // Invalidate cache
    this.contextCache.delete(projectId);
    
    // Reload project context
    await this.loadProjectContext(projectId);
    
    // Emit update event
    this.emitContextUpdate({
      type: 'document_edited',
      timestamp: new Date(),
      data: payload,
      affectedSessions: [sessionId]
    });
  }

  /**
   * Updates document editing context with debouncing
   */
  updateDocumentContext(
    sessionId: string,
    documentId: string,
    content: string,
    cursorPosition: number,
    selectedText?: string,
    debounceMs: number = 1000
  ): void {
    // Clear existing timeout
    const existingTimeout = this.updateQueue.get(`${sessionId}-${documentId}`);
    if (existingTimeout) {
      clearTimeout(existingTimeout);
    }

    // Set new timeout for debounced update
    const timeout = setTimeout(() => {
      const context: DocumentEditContext = {
        documentId,
        content,
        cursorPosition,
        selectedText,
        lastModified: new Date(),
        wordCount: this.countWords(content)
      };

      this.documentContexts.set(`${sessionId}-${documentId}`, context);
      this.updateQueue.delete(`${sessionId}-${documentId}`);
      
      // Emit update event
      this.emitContextUpdate({
        type: 'document_edited',
        timestamp: new Date(),
        data: context,
        affectedSessions: [sessionId]
      });
    }, debounceMs);

    this.updateQueue.set(`${sessionId}-${documentId}`, timeout);
  }

  /**
   * Adds a new message to the conversation history
   */
  addMessageToHistory(
    sessionId: string,
    message: ChatMessageWithActions,
    context: ChatContext
  ): void {
    const contextualMessage: ContextualMessage = {
      id: message.id,
      role: message.role as 'user' | 'assistant',
      content: message.content,
      timestamp: new Date(message.created_at),
      context,
      tokenCount: this.estimateTokens(message.content),
      relevanceScore: 1.0 // New messages are highly relevant
    };

    const history = this.messageHistory.get(sessionId) || [];
    history.push(contextualMessage);

    // Keep only the most recent messages within limits
    if (history.length > this.DEFAULT_CONFIG.maxHistoryMessages) {
      history.splice(0, history.length - this.DEFAULT_CONFIG.maxHistoryMessages);
    }

    this.messageHistory.set(sessionId, history);
  }

  /**
   * Gets optimized context for AI generation
   */
  getOptimizedContext(
    sessionId: string,
    projectId: string,
    config?: Partial<TokenOptimizationConfig>
  ): {
    conversationHistory: ContextualMessage[];
    projectContext: ProjectContextSnapshot | null;
    documentContext: DocumentEditContext | null;
    totalTokens: number;
  } {
    const finalConfig = { ...this.DEFAULT_CONFIG, ...config };
    
    // Get conversation history
    const conversationHistory = this.messageHistory.get(sessionId) || [];
    
    // Get project context
    const projectContext = this.contextCache.get(projectId) || null;
    
    // Get document context (find the most recent one for this session)
    let documentContext: DocumentEditContext | null = null;
    for (const [key, context] of this.documentContexts.entries()) {
      if (key.startsWith(sessionId)) {
        if (!documentContext || context.lastModified > documentContext.lastModified) {
          documentContext = context;
        }
      }
    }

    // Calculate total tokens
    let totalTokens = 0;
    
    // Add conversation history tokens
    totalTokens += conversationHistory.reduce((sum, msg) => sum + msg.tokenCount, 0);
    
    // Add project context tokens (estimated)
    if (projectContext && finalConfig.includeProjectContext) {
      totalTokens += this.estimateProjectContextTokens(projectContext);
    }
    
    // Add document context tokens
    if (documentContext && finalConfig.includeDocumentContext) {
      totalTokens += this.estimateTokens(documentContext.content.slice(-1000)); // Last 1000 chars
    }

    return {
      conversationHistory,
      projectContext,
      documentContext,
      totalTokens
    };
  }

  /**
   * Estimates token count for project context
   */
  private estimateProjectContextTokens(context: ProjectContextSnapshot): number {
    let tokens = 0;
    
    // Project info
    tokens += this.estimateTokens(JSON.stringify({
      title: context.project.title,
      genre: context.project.genre,
      description: context.project.description
    }));
    
    // Characters (summarized)
    tokens += context.characters.reduce((sum, char) => {
      return sum + this.estimateTokens(`${char.name}: ${char.role} - ${char.description?.slice(0, 100) || ''}`);
    }, 0);
    
    // Locations (summarized)
    tokens += context.locations.reduce((sum, loc) => {
      return sum + this.estimateTokens(`${loc.name}: ${loc.description?.slice(0, 100) || ''}`);
    }, 0);
    
    return tokens;
  }

  /**
   * Estimates token count for text (rough approximation)
   */
  private estimateTokens(text: string): number {
    // Rough approximation: 1 token ≈ 4 characters for English/Korean mixed text
    return Math.ceil(text.length / 4);
  }

  /**
   * Counts words in text
   */
  private countWords(text: string): number {
    return text.trim().split(/\s+/).filter(word => word.length > 0).length;
  }

  /**
   * Checks if context snapshot is fresh (within 5 minutes)
   */
  private isContextFresh(snapshot: ProjectContextSnapshot): boolean {
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
    return snapshot.lastUpdated > fiveMinutesAgo;
  }

  /**
   * Emits context update event
   */
  private emitContextUpdate(event: ContextUpdateEvent): void {
    // In a real implementation, this would emit to event listeners
    console.log('Context update event:', event);
    
    // You could implement event listeners here
    // this.eventEmitter.emit('contextUpdate', event);
  }

  /**
   * Cleans up resources for a session
   */
  cleanupSession(sessionId: string): void {
    // Remove subscription
    const unsubscribe = this.subscriptions.get(sessionId);
    if (unsubscribe) {
      unsubscribe();
      this.subscriptions.delete(sessionId);
    }

    // Clear message history
    this.messageHistory.delete(sessionId);

    // Clear document contexts for this session
    for (const key of this.documentContexts.keys()) {
      if (key.startsWith(sessionId)) {
        this.documentContexts.delete(key);
      }
    }

    // Clear update queue for this session
    for (const [key, timeout] of this.updateQueue.entries()) {
      if (key.startsWith(sessionId)) {
        clearTimeout(timeout);
        this.updateQueue.delete(key);
      }
    }
  }

  /**
   * Gets conversation history for a session
   */
  getConversationHistory(sessionId: string): ContextualMessage[] {
    return this.messageHistory.get(sessionId) || [];
  }

  /**
   * Gets project context snapshot
   */
  getProjectContext(projectId: string): ProjectContextSnapshot | null {
    return this.contextCache.get(projectId) || null;
  }

  /**
   * Gets document context for a session
   */
  getDocumentContext(sessionId: string, documentId: string): DocumentEditContext | null {
    return this.documentContexts.get(`${sessionId}-${documentId}`) || null;
  }

  /**
   * Forces refresh of project context
   */
  async refreshProjectContext(projectId: string): Promise<ProjectContextSnapshot> {
    this.contextCache.delete(projectId);
    return await this.loadProjectContext(projectId);
  }

  /**
   * Gets memory usage statistics
   */
  getMemoryStats(): {
    cachedProjects: number;
    totalMessages: number;
    documentContexts: number;
    pendingUpdates: number;
  } {
    let totalMessages = 0;
    for (const history of this.messageHistory.values()) {
      totalMessages += history.length;
    }

    return {
      cachedProjects: this.contextCache.size,
      totalMessages,
      documentContexts: this.documentContexts.size,
      pendingUpdates: this.updateQueue.size
    };
  }

  /**
   * Disposes of the context manager and cleans up all resources
   */
  dispose(): void {
    // Clear all subscriptions
    for (const unsubscribe of this.subscriptions.values()) {
      unsubscribe();
    }
    this.subscriptions.clear();

    // Clear all timeouts
    for (const timeout of this.updateQueue.values()) {
      clearTimeout(timeout);
    }
    this.updateQueue.clear();

    // Clear all caches
    this.contextCache.clear();
    this.messageHistory.clear();
    this.documentContexts.clear();
  }
}

// Export singleton instance
export const advancedContextManager = AdvancedContextManager.getInstance();
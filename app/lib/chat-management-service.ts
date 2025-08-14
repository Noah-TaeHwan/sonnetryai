/**
 * Chat Management Service
 * Handles advanced chat session management features including search, tags, bookmarks, and exports
 */

import { supabase } from './supabase';
import type { ChatSession, ChatMessage, ChatExport } from './database.types';

export interface ChatSearchOptions {
  query?: string;
  tags?: string[];
  category?: string;
  isBookmarked?: boolean;
  isArchived?: boolean;
  dateRange?: {
    start: Date;
    end: Date;
  };
  limit?: number;
  offset?: number;
}

export interface ChatSearchResult {
  sessions: ChatSession[];
  messages: Array<ChatMessage & { session_title: string }>;
  totalCount: number;
  hasMore: boolean;
}

export interface ChatExportOptions {
  format: 'markdown' | 'pdf' | 'json';
  includeMetadata?: boolean;
  includeActions?: boolean;
  dateRange?: {
    start: Date;
    end: Date;
  };
}

export interface ChatStats {
  totalSessions: number;
  totalMessages: number;
  bookmarkedSessions: number;
  archivedSessions: number;
  sessionsByCategory: Record<string, number>;
  sessionsByTag: Record<string, number>;
  messagesByDate: Array<{ date: string; count: number }>;
}

export class ChatManagementService {
  /**
   * Searches chat sessions and messages
   */
  static async searchChats(
    projectId: string,
    userId: string,
    options: ChatSearchOptions
  ): Promise<ChatSearchResult> {
    const limit = options.limit || 20;
    const offset = options.offset || 0;

    try {
      let sessionQuery = supabase
        .from('chat_sessions')
        .select('*')
        .eq('project_id', projectId)
        .eq('user_id', userId);

      let messageQuery = supabase
        .from('chat_messages')
        .select(`
          *,
          chat_sessions!inner(title, project_id, user_id)
        `)
        .eq('chat_sessions.project_id', projectId)
        .eq('chat_sessions.user_id', userId);

      // Apply filters
      if (options.query) {
        const searchQuery = options.query.trim();
        
        // Search sessions by title, mode, category, and tags
        sessionQuery = sessionQuery.or(`
          title.ilike.%${searchQuery}%,
          mode.ilike.%${searchQuery}%,
          category.ilike.%${searchQuery}%,
          search_vector.fts.${searchQuery}
        `);

        // Search messages by content
        messageQuery = messageQuery.or(`
          content.ilike.%${searchQuery}%,
          search_vector.fts.${searchQuery}
        `);
      }

      if (options.tags && options.tags.length > 0) {
        sessionQuery = sessionQuery.overlaps('tags', options.tags);
      }

      if (options.category) {
        sessionQuery = sessionQuery.eq('category', options.category);
      }

      if (options.isBookmarked !== undefined) {
        sessionQuery = sessionQuery.eq('is_bookmarked', options.isBookmarked);
      }

      if (options.isArchived !== undefined) {
        sessionQuery = sessionQuery.eq('is_archived', options.isArchived);
      }

      if (options.dateRange) {
        const { start, end } = options.dateRange;
        sessionQuery = sessionQuery
          .gte('created_at', start.toISOString())
          .lte('created_at', end.toISOString());
        
        messageQuery = messageQuery
          .gte('created_at', start.toISOString())
          .lte('created_at', end.toISOString());
      }

      // Execute queries
      const [sessionsResult, messagesResult] = await Promise.all([
        sessionQuery
          .order('updated_at', { ascending: false })
          .range(offset, offset + limit - 1),
        messageQuery
          .order('created_at', { ascending: false })
          .range(offset, offset + limit - 1)
      ]);

      if (sessionsResult.error) {
        throw new Error(`Failed to search sessions: ${sessionsResult.error.message}`);
      }

      if (messagesResult.error) {
        throw new Error(`Failed to search messages: ${messagesResult.error.message}`);
      }

      // Format message results
      const formattedMessages = messagesResult.data?.map(msg => ({
        ...msg,
        session_title: (msg as any).chat_sessions?.title || 'Untitled'
      })) || [];

      // Get total count for pagination
      const totalSessions = sessionsResult.data?.length || 0;
      const totalMessages = messagesResult.data?.length || 0;
      const totalCount = totalSessions + totalMessages;

      return {
        sessions: sessionsResult.data || [],
        messages: formattedMessages,
        totalCount,
        hasMore: totalCount === limit
      };

    } catch (error) {
      console.error('Chat search error:', error);
      throw error;
    }
  }

  /**
   * Updates session tags
   */
  static async updateSessionTags(
    sessionId: string,
    tags: string[]
  ): Promise<void> {
    const { error } = await supabase
      .from('chat_sessions')
      .update({ 
        tags,
        updated_at: new Date().toISOString()
      })
      .eq('id', sessionId);

    if (error) {
      throw new Error(`Failed to update session tags: ${error.message}`);
    }
  }

  /**
   * Updates session category
   */
  static async updateSessionCategory(
    sessionId: string,
    category: string | null
  ): Promise<void> {
    const { error } = await supabase
      .from('chat_sessions')
      .update({ 
        category,
        updated_at: new Date().toISOString()
      })
      .eq('id', sessionId);

    if (error) {
      throw new Error(`Failed to update session category: ${error.message}`);
    }
  }

  /**
   * Toggles session bookmark status
   */
  static async toggleSessionBookmark(
    sessionId: string,
    isBookmarked: boolean
  ): Promise<void> {
    const { error } = await supabase
      .from('chat_sessions')
      .update({ 
        is_bookmarked: isBookmarked,
        updated_at: new Date().toISOString()
      })
      .eq('id', sessionId);

    if (error) {
      throw new Error(`Failed to toggle session bookmark: ${error.message}`);
    }
  }

  /**
   * Archives or unarchives a session
   */
  static async toggleSessionArchive(
    sessionId: string,
    isArchived: boolean
  ): Promise<void> {
    const updateData: any = { 
      is_archived: isArchived,
      updated_at: new Date().toISOString()
    };

    if (isArchived) {
      updateData.archived_at = new Date().toISOString();
    } else {
      updateData.archived_at = null;
    }

    const { error } = await supabase
      .from('chat_sessions')
      .update(updateData)
      .eq('id', sessionId);

    if (error) {
      throw new Error(`Failed to toggle session archive: ${error.message}`);
    }
  }

  /**
   * Gets all available tags for a project
   */
  static async getProjectTags(
    projectId: string,
    userId: string
  ): Promise<string[]> {
    const { data, error } = await supabase
      .from('chat_sessions')
      .select('tags')
      .eq('project_id', projectId)
      .eq('user_id', userId)
      .not('tags', 'is', null);

    if (error) {
      throw new Error(`Failed to get project tags: ${error.message}`);
    }

    // Flatten and deduplicate tags
    const allTags = new Set<string>();
    data?.forEach(session => {
      if (session.tags && Array.isArray(session.tags)) {
        session.tags.forEach(tag => allTags.add(tag));
      }
    });

    return Array.from(allTags).sort();
  }

  /**
   * Gets all available categories for a project
   */
  static async getProjectCategories(
    projectId: string,
    userId: string
  ): Promise<string[]> {
    const { data, error } = await supabase
      .from('chat_sessions')
      .select('category')
      .eq('project_id', projectId)
      .eq('user_id', userId)
      .not('category', 'is', null);

    if (error) {
      // If category column doesn't exist, return empty array
      if (error.message?.includes('column') && error.message?.includes('category')) {
        return [];
      }
      throw new Error(`Failed to get project categories: ${error.message}`);
    }

    // Deduplicate categories
    const categories = new Set<string>();
    data?.forEach(session => {
      if (session.category) {
        categories.add(session.category);
      }
    });

    return Array.from(categories).sort();
  }

  /**
   * Gets chat statistics for a project
   */
  static async getChatStats(
    projectId: string,
    userId: string
  ): Promise<ChatStats> {
    try {
      // Get session stats
      let sessions: any[] = [];
      const { data: sessionsData, error: sessionsError } = await supabase
        .from('chat_sessions')
        .select('category, tags, is_bookmarked, is_archived, created_at')
        .eq('project_id', projectId)
        .eq('user_id', userId);

      if (sessionsError) {
        // If columns don't exist, use fallback data
        if (sessionsError.message?.includes('column')) {
          const { data: fallbackSessions, error: fallbackError } = await supabase
            .from('chat_sessions')
            .select('is_bookmarked, is_archived, created_at')
            .eq('project_id', projectId)
            .eq('user_id', userId);
          
          if (fallbackError) {
            throw new Error(`Failed to get session stats: ${fallbackError.message}`);
          }
          
          // Use fallback data without category/tags
          sessions = fallbackSessions?.map(session => ({
            ...session,
            category: null,
            tags: null
          })) || [];
        } else {
          throw new Error(`Failed to get session stats: ${sessionsError.message}`);
        }
      } else {
        sessions = sessionsData || [];
      }

      // Get message stats
      const { data: messageStats, error: messageError } = await supabase
        .from('chat_messages')
        .select(`
          created_at,
          chat_sessions!inner(project_id, user_id)
        `)
        .eq('chat_sessions.project_id', projectId)
        .eq('chat_sessions.user_id', userId);

      if (messageError) {
        throw new Error(`Failed to get message stats: ${messageError.message}`);
      }

      // Calculate stats
      const totalSessions = sessions?.length || 0;
      const totalMessages = messageStats?.length || 0;
      const bookmarkedSessions = sessions?.filter(s => s.is_bookmarked).length || 0;
      const archivedSessions = sessions?.filter(s => s.is_archived).length || 0;

      // Sessions by category
      const sessionsByCategory: Record<string, number> = {};
      sessions?.forEach(session => {
        const category = session.category || 'uncategorized';
        sessionsByCategory[category] = (sessionsByCategory[category] || 0) + 1;
      });

      // Sessions by tag
      const sessionsByTag: Record<string, number> = {};
      sessions?.forEach(session => {
        if (session.tags && Array.isArray(session.tags)) {
          session.tags.forEach(tag => {
            sessionsByTag[tag] = (sessionsByTag[tag] || 0) + 1;
          });
        }
      });

      // Messages by date (last 30 days)
      const messagesByDate: Array<{ date: string; count: number }> = [];
      const last30Days = new Date();
      last30Days.setDate(last30Days.getDate() - 30);

      const messageDateCounts: Record<string, number> = {};
      messageStats?.forEach(msg => {
        const date = new Date(msg.created_at).toISOString().split('T')[0];
        if (new Date(date) >= last30Days) {
          messageDateCounts[date] = (messageDateCounts[date] || 0) + 1;
        }
      });

      // Fill in missing dates with 0
      for (let d = new Date(last30Days); d <= new Date(); d.setDate(d.getDate() + 1)) {
        const dateStr = d.toISOString().split('T')[0];
        messagesByDate.push({
          date: dateStr,
          count: messageDateCounts[dateStr] || 0
        });
      }

      return {
        totalSessions,
        totalMessages,
        bookmarkedSessions,
        archivedSessions,
        sessionsByCategory,
        sessionsByTag,
        messagesByDate
      };

    } catch (error) {
      console.error('Failed to get chat stats:', error);
      throw error;
    }
  }

  /**
   * Exports a chat session
   */
  static async exportChatSession(
    sessionId: string,
    userId: string,
    options: ChatExportOptions
  ): Promise<ChatExport> {
    try {
      // Create export record
      const { data: exportRecord, error: exportError } = await supabase
        .from('chat_exports')
        .insert({
          session_id: sessionId,
          user_id: userId,
          export_type: options.format,
          status: 'pending'
        })
        .select()
        .single();

      if (exportError) {
        throw new Error(`Failed to create export record: ${exportError.message}`);
      }

      // Start export processing in background
      this.processExport(exportRecord.id, sessionId, options).catch(error => {
        console.error('Export processing failed:', error);
        // Update export record with error
        supabase
          .from('chat_exports')
          .update({
            status: 'failed',
            error_message: error.message
          })
          .eq('id', exportRecord.id);
      });

      return exportRecord;

    } catch (error) {
      console.error('Export initiation failed:', error);
      throw error;
    }
  }

  /**
   * Gets export status
   */
  static async getExportStatus(exportId: string): Promise<ChatExport | null> {
    const { data, error } = await supabase
      .from('chat_exports')
      .select('*')
      .eq('id', exportId)
      .single();

    if (error) {
      console.error('Failed to get export status:', error);
      return null;
    }

    return data;
  }

  /**
   * Gets user's export history
   */
  static async getUserExports(
    userId: string,
    limit: number = 20
  ): Promise<ChatExport[]> {
    const { data, error } = await supabase
      .from('chat_exports')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      throw new Error(`Failed to get user exports: ${error.message}`);
    }

    return data || [];
  }

  /**
   * Processes export in background
   */
  private static async processExport(
    exportId: string,
    sessionId: string,
    options: ChatExportOptions
  ): Promise<void> {
    try {
      // Update status to processing
      await supabase
        .from('chat_exports')
        .update({ status: 'processing' })
        .eq('id', exportId);

      // Get session and messages
      const [sessionResult, messagesResult] = await Promise.all([
        supabase
          .from('chat_sessions')
          .select('*')
          .eq('id', sessionId)
          .single(),
        supabase
          .from('chat_messages')
          .select('*')
          .eq('session_id', sessionId)
          .order('created_at', { ascending: true })
      ]);

      if (sessionResult.error) {
        throw new Error(`Failed to get session: ${sessionResult.error.message}`);
      }

      if (messagesResult.error) {
        throw new Error(`Failed to get messages: ${messagesResult.error.message}`);
      }

      const session = sessionResult.data;
      const messages = messagesResult.data || [];

      // Filter messages by date range if specified
      let filteredMessages = messages;
      if (options.dateRange) {
        const { start, end } = options.dateRange;
        filteredMessages = messages.filter(msg => {
          const msgDate = new Date(msg.created_at);
          return msgDate >= start && msgDate <= end;
        });
      }

      // Generate export content
      let exportContent: string;
      let fileSize: number;

      switch (options.format) {
        case 'markdown':
          exportContent = this.generateMarkdownExport(session, filteredMessages, options);
          break;
        case 'json':
          exportContent = this.generateJSONExport(session, filteredMessages, options);
          break;
        case 'pdf':
          // For PDF, we'll generate markdown first and then convert
          // In a real implementation, you'd use a PDF library
          exportContent = this.generateMarkdownExport(session, filteredMessages, options);
          break;
        default:
          throw new Error(`Unsupported export format: ${options.format}`);
      }

      fileSize = new Blob([exportContent]).size;

      // In a real implementation, you would upload the file to storage
      // For now, we'll store the content directly (not recommended for production)
      const fileName = `chat-export-${sessionId}-${Date.now()}.${options.format}`;
      const fileUrl = `data:text/plain;base64,${btoa(exportContent)}`;

      // Update export record
      await supabase
        .from('chat_exports')
        .update({
          status: 'completed',
          file_url: fileUrl,
          file_size: fileSize
        })
        .eq('id', exportId);

    } catch (error) {
      console.error('Export processing error:', error);
      
      // Update export record with error
      await supabase
        .from('chat_exports')
        .update({
          status: 'failed',
          error_message: error instanceof Error ? error.message : 'Unknown error'
        })
        .eq('id', exportId);
    }
  }

  /**
   * Generates markdown export
   */
  private static generateMarkdownExport(
    session: ChatSession,
    messages: ChatMessage[],
    options: ChatExportOptions
  ): string {
    let markdown = `# ${session.title || 'Chat Session'}\n\n`;
    
    if (options.includeMetadata) {
      markdown += `**Session Details:**\n`;
      markdown += `- ID: ${session.id}\n`;
      markdown += `- Mode: ${session.mode}\n`;
      markdown += `- Created: ${new Date(session.created_at).toLocaleString()}\n`;
      markdown += `- Updated: ${new Date(session.updated_at).toLocaleString()}\n`;
      
      if (session.category) {
        markdown += `- Category: ${session.category}\n`;
      }
      
      if (session.tags && session.tags.length > 0) {
        markdown += `- Tags: ${session.tags.join(', ')}\n`;
      }
      
      markdown += `\n---\n\n`;
    }

    messages.forEach((message, index) => {
      const timestamp = new Date(message.created_at).toLocaleString();
      const role = message.role === 'user' ? '👤 User' : '🤖 Assistant';
      
      markdown += `## ${role} (${timestamp})\n\n`;
      markdown += `${message.content}\n\n`;
      
      if (options.includeActions && message.actions && Array.isArray(message.actions) && message.actions.length > 0) {
        markdown += `**Actions:**\n`;
        (message.actions as any[]).forEach(action => {
          markdown += `- ${action.label}: ${action.description}\n`;
        });
        markdown += `\n`;
      }
      
      if (index < messages.length - 1) {
        markdown += `---\n\n`;
      }
    });

    return markdown;
  }

  /**
   * Generates JSON export
   */
  private static generateJSONExport(
    session: ChatSession,
    messages: ChatMessage[],
    options: ChatExportOptions
  ): string {
    const exportData: any = {
      session: {
        id: session.id,
        title: session.title,
        mode: session.mode,
        created_at: session.created_at,
        updated_at: session.updated_at
      },
      messages: messages.map(msg => ({
        id: msg.id,
        role: msg.role,
        content: msg.content,
        created_at: msg.created_at,
        ...(options.includeActions && { actions: msg.actions }),
        ...(options.includeMetadata && { 
          context: msg.context,
          metadata: msg.metadata 
        })
      })),
      export_info: {
        generated_at: new Date().toISOString(),
        format: 'json',
        include_metadata: options.includeMetadata || false,
        include_actions: options.includeActions || false,
        message_count: messages.length
      }
    };

    if (options.includeMetadata) {
      exportData.session.category = session.category;
      exportData.session.tags = session.tags;
      exportData.session.is_bookmarked = session.is_bookmarked;
      exportData.session.is_archived = session.is_archived;
      exportData.session.context = session.context;
    }

    return JSON.stringify(exportData, null, 2);
  }

  /**
   * Bulk operations for session management
   */
  static async bulkUpdateSessions(
    sessionIds: string[],
    updates: {
      tags?: string[];
      category?: string | null;
      is_bookmarked?: boolean;
      is_archived?: boolean;
    }
  ): Promise<void> {
    const updateData: any = {
      updated_at: new Date().toISOString(),
      ...updates
    };

    if (updates.is_archived) {
      updateData.archived_at = new Date().toISOString();
    } else if (updates.is_archived === false) {
      updateData.archived_at = null;
    }

    const { error } = await supabase
      .from('chat_sessions')
      .update(updateData)
      .in('id', sessionIds);

    if (error) {
      throw new Error(`Failed to bulk update sessions: ${error.message}`);
    }
  }

  /**
   * Deletes multiple sessions
   */
  static async bulkDeleteSessions(sessionIds: string[]): Promise<void> {
    // Delete messages first
    const { error: messagesError } = await supabase
      .from('chat_messages')
      .delete()
      .in('session_id', sessionIds);

    if (messagesError) {
      throw new Error(`Failed to delete messages: ${messagesError.message}`);
    }

    // Delete sessions
    const { error: sessionsError } = await supabase
      .from('chat_sessions')
      .delete()
      .in('id', sessionIds);

    if (sessionsError) {
      throw new Error(`Failed to delete sessions: ${sessionsError.message}`);
    }
  }
}
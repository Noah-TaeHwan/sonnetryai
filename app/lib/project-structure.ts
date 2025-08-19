import { useState, useEffect } from 'react';
import { documentService, realtimeService } from './database';
import type { Document, DocumentType } from './database.types';

export interface ProjectStructureNode {
  id: string;
  title: string;
  type: DocumentType;
  parentId: string | null;
  orderIndex: number;
  wordCount: number;
  children: ProjectStructureNode[];
  metadata?: any;
}

export interface ProjectStructure {
  parts: ProjectStructureNode[];
  chapters: Map<string, ProjectStructureNode[]>;
  allDocuments: Map<string, ProjectStructureNode>;
}

export class ProjectStructureManager {
  private projectId: string;
  private documents: Map<string, Document> = new Map();
  private listeners: Set<(structure: ProjectStructure) => void> = new Set();
  private realtimeSubscription: any = null;

  constructor(projectId: string) {
    this.projectId = projectId;
    this.setupRealtimeSubscription();
  }

  // Setup real-time subscription for document changes
  private setupRealtimeSubscription() {
    this.realtimeSubscription = realtimeService.subscribeToDocuments(
      this.projectId,
      (payload) => {
        console.log('Document change received:', payload);
        
        // Handle different types of changes
        switch (payload.eventType) {
          case 'INSERT':
            this.documents.set(payload.new.id, payload.new);
            break;
          case 'UPDATE':
            this.documents.set(payload.new.id, payload.new);
            break;
          case 'DELETE':
            this.documents.delete(payload.old.id);
            break;
        }

        // Rebuild and notify structure change
        const documents = Array.from(this.documents.values());
        const structure = this.buildStructureFromDocuments(documents);
        this.notifyListeners(structure);
      }
    );
  }

  // Subscribe to structure changes
  subscribe(listener: (structure: ProjectStructure) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notifyListeners(structure: ProjectStructure) {
    this.listeners.forEach(listener => listener(structure));
  }

  // Load project structure from database
  async loadStructure(): Promise<ProjectStructure> {
    try {
      const documents = await documentService.getProjectDocuments(this.projectId);
      
      // Ensure documents is an array before processing (prevent TypeError)
      const documentsArray = Array.isArray(documents) ? documents : [];
      
      // Update internal cache
      this.documents.clear();
      documentsArray.forEach(doc => this.documents.set(doc.id, doc));

      const structure = this.buildStructureFromDocuments(documentsArray);
      this.notifyListeners(structure);
      return structure;
    } catch (error) {
      console.error('Failed to load project structure:', error);
      throw error;
    }
  }

  // Build hierarchical structure from flat document list
  private buildStructureFromDocuments(documents: Document[]): ProjectStructure {
    const nodeMap = new Map<string, ProjectStructureNode>();
    const allDocuments = new Map<string, ProjectStructureNode>();

    // Convert documents to nodes
    documents.forEach(doc => {
      const node: ProjectStructureNode = {
        id: doc.id,
        title: doc.title,
        type: doc.document_type,
        parentId: doc.parent_id,
        orderIndex: doc.order_index,
        wordCount: doc.word_count || 0,
        children: [],
        metadata: doc.metadata
      };
      nodeMap.set(doc.id, node);
      allDocuments.set(doc.id, node);
    });

    // Build hierarchy
    const parts: ProjectStructureNode[] = [];
    const chapters = new Map<string, ProjectStructureNode[]>();

    nodeMap.forEach(node => {
      if (node.type === 'part' && !node.parentId) {
        parts.push(node);
        chapters.set(node.id, []);
      } else if (node.parentId) {
        const parent = nodeMap.get(node.parentId);
        if (parent) {
          parent.children.push(node);
          
          // If this is a chapter under a part, add to chapters map
          if (node.type === 'chapter' && parent.type === 'part') {
            const partChapters = chapters.get(parent.id) || [];
            partChapters.push(node);
            chapters.set(parent.id, partChapters);
          }
        }
      }
    });

    // Sort by order_index
    parts.sort((a, b) => a.orderIndex - b.orderIndex);
    chapters.forEach(chapterList => {
      chapterList.sort((a, b) => a.orderIndex - b.orderIndex);
    });

    return { parts, chapters, allDocuments };
  }

  // Create a new document
  async createDocument(
    title: string,
    type: DocumentType,
    parentId?: string,
    content?: string
  ): Promise<ProjectStructureNode | null> {
    try {
      // Calculate order index
      const siblings = parentId 
        ? Array.from(this.documents.values()).filter(d => d.parent_id === parentId)
        : Array.from(this.documents.values()).filter(d => d.document_type === type && !d.parent_id);
      
      const orderIndex = Math.max(0, ...siblings.map(s => s.order_index)) + 1;

      const newDoc = await documentService.createDocument({
        project_id: this.projectId,
        parent_id: parentId || null,
        title,
        content: content || '',
        document_type: type,
        order_index: orderIndex
      });

      if (newDoc) {
        this.documents.set(newDoc.id, newDoc);
        
        const node: ProjectStructureNode = {
          id: newDoc.id,
          title: newDoc.title,
          type: newDoc.document_type,
          parentId: newDoc.parent_id,
          orderIndex: newDoc.order_index,
          wordCount: newDoc.word_count || 0,
          children: [],
          metadata: newDoc.metadata
        };

        // Reload and notify
        await this.loadStructure();
        return node;
      }
      return null;
    } catch (error) {
      console.error('Failed to create document:', error);
      throw error;
    }
  }

  // Update document
  async updateDocument(
    documentId: string,
    updates: {
      title?: string;
      content?: string;
      orderIndex?: number;
      parentId?: string;
    }
  ): Promise<boolean> {
    try {
      const result = await documentService.updateDocument(documentId, {
        ...(updates.title && { title: updates.title }),
        ...(updates.content !== undefined && { content: updates.content }),
        ...(updates.orderIndex !== undefined && { order_index: updates.orderIndex }),
        ...(updates.parentId !== undefined && { parent_id: updates.parentId })
      });

      if (result) {
        // Update local cache
        const existing = this.documents.get(documentId);
        if (existing) {
          this.documents.set(documentId, { ...existing, ...result });
        }
        
        // Reload and notify
        await this.loadStructure();
        return true;
      }
      return false;
    } catch (error) {
      console.error('Failed to update document:', error);
      throw error;
    }
  }

  // Delete document
  async deleteDocument(documentId: string): Promise<boolean> {
    try {
      await documentService.deleteDocument(documentId);
      this.documents.delete(documentId);
      await this.loadStructure();
      return true;
    } catch (error) {
      console.error('Failed to delete document:', error);
      throw error;
    }
  }

  // Reorder documents
  async reorderDocuments(
    documentIds: string[]
  ): Promise<boolean> {
    try {
      const updates = documentIds.map((id, index) => ({
        id,
        order_index: index + 1
      }));

      // Update all documents in parallel
      const results = await Promise.all(
        updates.map(update => 
          documentService.updateDocument(update.id, {
            order_index: update.order_index
          })
        )
      );

      const allSuccessful = results.every(result => result !== null);
      if (allSuccessful) {
        await this.loadStructure();
        return true;
      }
      return false;
    } catch (error) {
      console.error('Failed to reorder documents:', error);
      throw error;
    }
  }

  // Get document by ID
  getDocument(documentId: string): Document | undefined {
    return this.documents.get(documentId);
  }

  // Search documents
  searchDocuments(query: string): ProjectStructureNode[] {
    const results: ProjectStructureNode[] = [];
    const lowerQuery = query.toLowerCase();

    this.documents.forEach(doc => {
      if (
        doc.title.toLowerCase().includes(lowerQuery) ||
        (doc.content && doc.content.toLowerCase().includes(lowerQuery))
      ) {
        results.push({
          id: doc.id,
          title: doc.title,
          type: doc.document_type,
          parentId: doc.parent_id,
          orderIndex: doc.order_index,
          wordCount: doc.word_count || 0,
          children: [],
          metadata: doc.metadata
        });
      }
    });

    return results.sort((a, b) => a.orderIndex - b.orderIndex);
  }

  // Get document status based on content
  getDocumentStatus(documentId: string, currentDocumentId?: string): 'incomplete' | 'current' | 'completed' {
    if (documentId === currentDocumentId) {
      return 'current';
    }

    const doc = this.documents.get(documentId);
    if (!doc) return 'incomplete';

    const wordCount = doc.word_count || 0;
    if (wordCount === 0) return 'incomplete';
    if (wordCount > 0 && wordCount < 500) return 'incomplete'; // Arbitrary threshold
    return 'completed';
  }

  // Calculate total word count for a part
  getPartWordCount(partId: string): number {
    let totalWords = 0;
    this.documents.forEach(doc => {
      if (doc.parent_id === partId) {
        totalWords += doc.word_count || 0;
      }
    });
    return totalWords;
  }

  // Get document path (breadcrumb)
  getDocumentPath(documentId: string): ProjectStructureNode[] {
    const path: ProjectStructureNode[] = [];
    let currentId: string | null = documentId;

    while (currentId) {
      const doc = this.documents.get(currentId);
      if (!doc) break;

      const node: ProjectStructureNode = {
        id: doc.id,
        title: doc.title,
        type: doc.document_type,
        parentId: doc.parent_id,
        orderIndex: doc.order_index,
        wordCount: doc.word_count || 0,
        children: [],
        metadata: doc.metadata
      };

      path.unshift(node);
      currentId = doc.parent_id;
    }

    return path;
  }

  // Cleanup method
  destroy() {
    if (this.realtimeSubscription) {
      this.realtimeSubscription.unsubscribe();
      this.realtimeSubscription = null;
    }
    this.listeners.clear();
    this.documents.clear();
  }
}

// Hook for using project structure in React components
export function useProjectStructure(projectId: string, initialized?: boolean) {
  const [manager] = useState(() => new ProjectStructureManager(projectId));
  const [structure, setStructure] = useState<ProjectStructure>({
    parts: [],
    chapters: new Map(),
    allDocuments: new Map()
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // 초기화가 완료되지 않았으면 로딩 연기
    if (initialized === false) {
      console.log(`⏳ [PROJECT_STRUCTURE] Waiting for project initialization: ${projectId}`);
      setLoading(true);
      return;
    }
    
    console.log(`📊 [PROJECT_STRUCTURE] Loading structure for project: ${projectId}, initialized: ${initialized}`);
    
    const unsubscribe = manager.subscribe(setStructure);
    
    // Initial load
    manager.loadStructure()
      .then(() => {
        console.log(`✅ [PROJECT_STRUCTURE] Structure loaded successfully for ${projectId}`);
        setLoading(false);
        setError(null);
      })
      .catch(err => {
        console.error(`❌ [PROJECT_STRUCTURE] Failed to load structure for ${projectId}:`, err);
        setError(err.message);
        setLoading(false);
      });

    return () => {
      unsubscribe();
      manager.destroy();
    };
  }, [manager, initialized]);

  return {
    structure,
    loading,
    error,
    manager,
    // Convenience methods
    createDocument: manager.createDocument.bind(manager),
    updateDocument: manager.updateDocument.bind(manager),
    deleteDocument: manager.deleteDocument.bind(manager),
    reorderDocuments: manager.reorderDocuments.bind(manager),
    searchDocuments: manager.searchDocuments.bind(manager),
    getDocumentStatus: manager.getDocumentStatus.bind(manager),
    getPartWordCount: manager.getPartWordCount.bind(manager),
    getDocumentPath: manager.getDocumentPath.bind(manager)
  };
}
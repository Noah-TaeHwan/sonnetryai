/**
 * Integration example for Advanced Context Manager
 * Demonstrates how to use the advanced context management system
 */

import { AIChatService } from './ai-chat-service';
import { advancedContextManager } from './advanced-context-manager';
import type { ChatContext } from './database.types';

/**
 * Example: Setting up advanced context management for a chat session
 */
export async function setupAdvancedContextExample() {
  const sessionId = 'example-session-1';
  const projectId = 'example-project-1';
  const documentId = 'example-document-1';

  try {
    // 1. Initialize session with advanced context management
    console.log('Initializing advanced context management...');
    await advancedContextManager.initializeSession(sessionId, projectId, {
      maxContextTokens: 8000,
      maxHistoryMessages: 10,
      prioritizeRecentMessages: true,
      includeProjectContext: true,
      includeDocumentContext: true
    });

    // 2. Simulate document editing with real-time context updates
    console.log('Simulating document editing...');
    const documentContent = `
    Chapter 1: The Beginning
    
    Alice walked through the dark forest, her heart pounding with each step.
    The ancient trees seemed to whisper secrets in the wind.
    `;

    // Update document context (debounced)
    AIChatService.updateDocumentContext(
      sessionId,
      documentId,
      documentContent,
      150, // cursor position
      'dark forest', // selected text
      1000 // debounce ms
    );

    // 3. Simulate a chat interaction with enhanced context
    console.log('Simulating AI chat with enhanced context...');
    const chatContext: ChatContext = {
      projectId,
      currentDocument: {
        id: documentId,
        title: 'Chapter 1',
        document_type: 'chapter',
        word_count: 50
      },
      selectedText: 'dark forest',
      activeCharacters: [
        {
          id: 'char-1',
          name: 'Alice',
          role: 'protagonist',
          description: 'A brave young woman',
          traits: ['brave', 'curious']
        }
      ],
      sceneType: 'description',
      previousText: 'Alice walked through the'
    };

    // Get optimized context before generating response
    const optimizedContext = AIChatService.getOptimizedContext(sessionId, projectId);
    console.log('Optimized context:', {
      conversationHistoryLength: optimizedContext.conversationHistory.length,
      hasProjectContext: !!optimizedContext.projectContext,
      hasDocumentContext: !!optimizedContext.documentContext,
      totalTokens: optimizedContext.totalTokens
    });

    // 4. Generate AI response with enhanced context
    const userMessage = "Can you help me make this forest scene more atmospheric?";
    
    // This would normally be called by the UI component
    // const responseGenerator = AIChatService.generateResponse(
    //   userMessage,
    //   chatContext,
    //   sessionId,
    //   'writing_help',
    //   'user-123'
    // );

    console.log('Advanced context management setup complete!');
    
    return {
      sessionId,
      projectId,
      documentId,
      optimizedContext
    };

  } catch (error) {
    console.error('Failed to setup advanced context management:', error);
    throw error;
  }
}

/**
 * Example: Handling real-time context updates
 */
export function handleRealTimeContextUpdates(sessionId: string, projectId: string) {
  // Simulate character update
  console.log('Simulating character update...');
  // This would normally be triggered by Supabase real-time subscriptions
  // when a character is updated in the database
  
  // The advanced context manager would automatically:
  // 1. Invalidate the project context cache
  // 2. Reload the updated project context
  // 3. Emit a context update event
  // 4. Update any active chat sessions with the new context

  // Get updated context
  const updatedContext = advancedContextManager.getOptimizedContext(sessionId, projectId);
  console.log('Context updated with new character information');
  
  return updatedContext;
}

/**
 * Example: Memory management and cleanup
 */
export function demonstrateMemoryManagement(sessionId: string) {
  // Get memory statistics
  const memoryStats = advancedContextManager.getMemoryStats();
  console.log('Memory usage:', memoryStats);

  // Check if cleanup is needed
  if (memoryStats.totalMessages > 100) {
    console.log('High memory usage detected, consider cleanup');
  }

  // Cleanup session when done
  advancedContextManager.cleanupSession(sessionId);
  console.log('Session cleaned up');
}

/**
 * Example: Token optimization
 */
export function demonstrateTokenOptimization(sessionId: string, projectId: string) {
  // Get context with different optimization settings
  const contexts = [
    // High token limit - include everything
    advancedContextManager.getOptimizedContext(sessionId, projectId, {
      maxContextTokens: 10000,
      maxHistoryMessages: 20,
      prioritizeRecentMessages: true
    }),
    
    // Medium token limit - balanced approach
    advancedContextManager.getOptimizedContext(sessionId, projectId, {
      maxContextTokens: 5000,
      maxHistoryMessages: 10,
      prioritizeRecentMessages: true
    }),
    
    // Low token limit - minimal context
    advancedContextManager.getOptimizedContext(sessionId, projectId, {
      maxContextTokens: 2000,
      maxHistoryMessages: 5,
      prioritizeRecentMessages: true
    })
  ];

  console.log('Token optimization results:');
  contexts.forEach((context, index) => {
    const limits = ['High', 'Medium', 'Low'];
    console.log(`${limits[index]} limit:`, {
      totalTokens: context.totalTokens,
      messageCount: context.conversationHistory.length,
      hasProjectContext: !!context.projectContext,
      hasDocumentContext: !!context.documentContext
    });
  });

  return contexts;
}

/**
 * Example usage in a React component
 */
export const ReactComponentExample = `
import { useAdvancedContext } from '../hooks/useAdvancedContext';

function ChatComponent({ sessionId, projectId, documentId }) {
  const {
    context,
    handleEditorChange,
    handleSelectionChange,
    refreshProjectContext,
    getOptimizedContext,
    isLoading,
    error
  } = useAdvancedContext({
    sessionId,
    projectId,
    documentId,
    debounceMs: 1000,
    enableRealTimeSync: true
  });

  // Handle editor content changes
  const onEditorChange = (content, cursorPosition, selectedText) => {
    handleEditorChange(content, cursorPosition, selectedText);
  };

  // Handle text selection changes
  const onSelectionChange = (content, cursorPosition, selectedText) => {
    handleSelectionChange(content, cursorPosition, selectedText);
  };

  // Handle project updates (characters, locations, etc.)
  const onProjectUpdate = async () => {
    await refreshProjectContext();
  };

  // Get current context for AI generation
  const getCurrentContext = () => {
    return getOptimizedContext();
  };

  return (
    <div>
      {isLoading && <div>Loading context...</div>}
      {error && <div>Error: {error}</div>}
      
      <div>
        Context Status:
        - Messages: {context.conversationHistory.length}
        - Total Tokens: {context.totalTokens}
        - Project Context: {context.projectContext ? 'Loaded' : 'Not loaded'}
        - Document Context: {context.documentContext ? 'Active' : 'None'}
      </div>
      
      {/* Your editor and chat components here */}
    </div>
  );
}
`;

// Export the example functions
export {
  setupAdvancedContextExample,
  handleRealTimeContextUpdates,
  demonstrateMemoryManagement,
  demonstrateTokenOptimization
};
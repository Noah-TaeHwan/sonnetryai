// Ghost Text Service Adapter - Switches between mock and real AI services
import { GhostTextEngine, type WritingContext, type GhostTextSuggestion } from './ghost-text-engine';
import { MockGhostTextService } from './mock-ghost-text-service';

export interface GhostTextServiceAdapter {
  generateSuggestion(context: WritingContext): Promise<GhostTextSuggestion>;
  isUsingMockService(): boolean;
  getServiceInfo(): {
    type: 'mock' | 'real';
    status: 'available' | 'unavailable' | 'error';
    reason?: string;
  };
}

export class HybridGhostTextService implements GhostTextServiceAdapter {
  private realService: GhostTextEngine | null = null;
  private mockService: MockGhostTextService;
  private preferMock: boolean = false;
  private lastError: string | null = null;

  constructor(userId?: string, preferMock: boolean = false) {
    this.mockService = new MockGhostTextService();
    this.preferMock = preferMock;
    
    // Try to initialize real service if API key is available
    if (!preferMock && this.hasApiKey()) {
      try {
        this.realService = new GhostTextEngine(userId);
      } catch (error) {
        console.warn('Failed to initialize real Ghost Text service:', error);
        this.lastError = error instanceof Error ? error.message : 'Unknown error';
      }
    }
  }

  /**
   * Generate suggestion using the best available service
   */
  async generateSuggestion(context: WritingContext): Promise<GhostTextSuggestion> {
    // If we prefer mock or real service is unavailable, use mock
    if (this.preferMock || !this.realService) {
      const mockSuggestion = await this.mockService.generateSuggestion(context);
      return {
        ...mockSuggestion,
        // Add mock indicator to the suggestion
        reasoning: `${mockSuggestion.reasoning} (Mock Mode)`
      };
    }

    // Try real service first, fallback to mock on error
    try {
      const realSuggestion = await this.realService.generateSuggestion(context);
      this.lastError = null; // Clear any previous errors
      return realSuggestion;
    } catch (error) {
      console.warn('Real Ghost Text service failed, falling back to mock:', error);
      this.lastError = error instanceof Error ? error.message : 'Unknown error';
      
      const mockSuggestion = await this.mockService.generateSuggestion(context);
      return {
        ...mockSuggestion,
        reasoning: `${mockSuggestion.reasoning} (Fallback Mode - Real service failed)`
      };
    }
  }

  /**
   * Check if currently using mock service
   */
  isUsingMockService(): boolean {
    return this.preferMock || !this.realService || this.lastError !== null;
  }

  /**
   * Get information about the current service
   */
  getServiceInfo(): {
    type: 'mock' | 'real';
    status: 'available' | 'unavailable' | 'error';
    reason?: string;
  } {
    if (this.preferMock) {
      return {
        type: 'mock',
        status: 'available',
        reason: 'Mock mode preferred'
      };
    }

    if (!this.hasApiKey()) {
      return {
        type: 'mock',
        status: 'unavailable',
        reason: 'No API key configured'
      };
    }

    if (!this.realService) {
      return {
        type: 'mock',
        status: 'error',
        reason: 'Failed to initialize real service'
      };
    }

    if (this.lastError) {
      return {
        type: 'mock',
        status: 'error',
        reason: `Real service error: ${this.lastError}`
      };
    }

    return {
      type: 'real',
      status: 'available'
    };
  }

  /**
   * Switch to mock mode
   */
  switchToMockMode(): void {
    this.preferMock = true;
    console.log('Switched to mock Ghost Text mode');
  }

  /**
   * Try to switch to real mode
   */
  async switchToRealMode(): Promise<boolean> {
    if (!this.hasApiKey()) {
      console.warn('Cannot switch to real mode: No API key configured');
      return false;
    }

    try {
      if (!this.realService) {
        this.realService = new GhostTextEngine();
      }
      
      // Test the service with a simple context
      const testContext: WritingContext = {
        previousText: '테스트',
        currentParagraph: '',
        activeCharacters: [],
        sceneType: 'description',
        sessionContext: {
          recentAcceptedSuggestions: [],
          rejectedPatterns: [],
          typingSpeed: 30,
          currentMood: 'focused'
        }
      };

      await this.realService.generateSuggestion(testContext);
      
      this.preferMock = false;
      this.lastError = null;
      console.log('Successfully switched to real Ghost Text mode');
      return true;
    } catch (error) {
      console.error('Failed to switch to real mode:', error);
      this.lastError = error instanceof Error ? error.message : 'Unknown error';
      return false;
    }
  }

  /**
   * Update mock service configuration
   */
  updateMockConfig(config: {
    responseDelay?: number;
    confidenceRange?: [number, number];
    enableGenreSpecific?: boolean;
  }): void {
    this.mockService.updateConfig(config);
  }

  /**
   * Update real service settings
   */
  updateRealServiceSettings(settings: {
    sensitivity?: string;
    length?: string;
  }): void {
    if (this.realService) {
      this.realService.updateSettings(settings);
    }
  }

  /**
   * Get service statistics
   */
  getStats(): {
    currentService: 'mock' | 'real';
    mockStats: ReturnType<MockGhostTextService['getStats']>;
    realStats?: any; // Would be from real service if available
  } {
    return {
      currentService: this.isUsingMockService() ? 'mock' : 'real',
      mockStats: this.mockService.getStats(),
      realStats: this.realService ? 'Available but not implemented in this version' : 'Not available'
    };
  }

  /**
   * Check if API key is available
   */
  private hasApiKey(): boolean {
    const apiKey = import.meta.env.VITE_ANTHROPIC_API_KEY;
    return Boolean(apiKey && apiKey.trim() !== '');
  }

  /**
   * Cancel all pending requests
   */
  cancelAllRequests(): void {
    if (this.realService) {
      this.realService.cancelAllRequests();
    }
    // Mock service doesn't need cancellation as it's synchronous
  }

  /**
   * Record user feedback for learning
   */
  recordUserFeedback(
    suggestionId: string,
    suggestion: GhostTextSuggestion,
    context: WritingContext,
    accepted: boolean,
    partialAcceptance?: { acceptedPortion: string; rejectedPortion: string }
  ): void {
    // Only real service supports feedback learning
    if (this.realService && !this.isUsingMockService()) {
      this.realService.recordUserFeedback(
        suggestionId,
        suggestion,
        context,
        accepted,
        partialAcceptance
      );
    }
    
    // For mock service, we could log feedback for analysis
    console.log('Ghost Text Feedback:', {
      service: this.isUsingMockService() ? 'mock' : 'real',
      accepted,
      suggestion: suggestion.text,
      confidence: suggestion.confidence,
      partialAcceptance
    });
  }
}

// Create and export singleton instance
export const ghostTextService = new HybridGhostTextService();

// Export function to create new instances with specific configuration
export function createGhostTextService(
  userId?: string, 
  preferMock: boolean = false
): HybridGhostTextService {
  return new HybridGhostTextService(userId, preferMock);
}
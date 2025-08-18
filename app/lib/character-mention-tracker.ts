import { supabase } from "./supabase";
import type { Character } from "./database.types";

export interface CharacterMention {
  characterId: string;
  characterName: string;
  documentId: string;
  documentTitle: string;
  position: number;
  context: string; // surrounding text
  timestamp: Date;
  mentionType: "name" | "alias" | "pronoun" | "description";
}

export interface CharacterActivity {
  character: Character;
  lastMention: CharacterMention | null;
  recentMentions: CharacterMention[];
  totalMentions: number;
  isActive: boolean; // mentioned in current document recently
}

export class CharacterMentionTracker {
  private static instance: CharacterMentionTracker;
  private mentionCache = new Map<string, CharacterMention[]>();
  private characterCache = new Map<string, Character[]>();

  static getInstance(): CharacterMentionTracker {
    if (!CharacterMentionTracker.instance) {
      CharacterMentionTracker.instance = new CharacterMentionTracker();
    }
    return CharacterMentionTracker.instance;
  }

  // Detect character mentions in text
  async detectMentions(
    text: string,
    projectId: string,
    documentId: string,
    startPosition: number = 0
  ): Promise<CharacterMention[]> {
    const characters = await this.getProjectCharacters(projectId);
    const mentions: CharacterMention[] = [];

    for (const character of characters) {
      const characterMentions = this.findCharacterInText(
        text,
        character,
        documentId,
        startPosition
      );
      mentions.push(...characterMentions);
    }

    // Sort by position
    mentions.sort((a, b) => a.position - b.position);

    // Update mention counts in database
    await this.updateMentionCounts(mentions);

    return mentions;
  }

  // Find specific character mentions in text
  private findCharacterInText(
    text: string,
    character: Character,
    documentId: string,
    startPosition: number
  ): CharacterMention[] {
    const mentions: CharacterMention[] = [];
    const searchTerms = [character.name, ...(character.aliases || [])];

    for (const term of searchTerms) {
      if (!term || term.length < 2) continue;

      // Create regex for word boundaries to avoid partial matches
      const regex = new RegExp(`\\b${this.escapeRegex(term)}\\b`, "gi");
      let match;

      while ((match = regex.exec(text)) !== null) {
        const position = startPosition + match.index;
        const contextStart = Math.max(0, match.index - 50);
        const contextEnd = Math.min(
          text.length,
          match.index + term.length + 50
        );
        const context = text.slice(contextStart, contextEnd);

        mentions.push({
          characterId: character.id,
          characterName: character.name,
          documentId,
          documentTitle: "", // Will be filled by caller if needed
          position,
          context,
          timestamp: new Date(),
          mentionType: term === character.name ? "name" : "alias",
        });
      }
    }

    return mentions;
  }

  // Get character activity for a project
  async getCharacterActivity(
    projectId: string,
    currentDocumentId?: string
  ): Promise<CharacterActivity[]> {
    const characters = await this.getProjectCharacters(projectId);
    const activities: CharacterActivity[] = [];

    for (const character of characters) {
      const recentMentions = await this.getRecentMentions(character.id, 10);
      const lastMention = recentMentions[0] || null;

      // Check if character is active in current document
      let isActive = false;
      if (currentDocumentId) {
        const currentDocMentions = recentMentions.filter(
          (m) => m.documentId === currentDocumentId
        );
        // Consider active if mentioned in last 5 mentions or within last hour
        const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
        isActive =
          currentDocMentions.length > 0 &&
          currentDocMentions.some((m) => m.timestamp > oneHourAgo);
      }

      activities.push({
        character,
        lastMention,
        recentMentions: recentMentions.slice(0, 5), // Last 5 mentions
        totalMentions: character.mention_count || 0,
        isActive,
      });
    }

    // Sort by activity (active first, then by recent mentions)
    activities.sort((a, b) => {
      if (a.isActive && !b.isActive) return -1;
      if (!a.isActive && b.isActive) return 1;

      const aLastTime = a.lastMention?.timestamp.getTime() || 0;
      const bLastTime = b.lastMention?.timestamp.getTime() || 0;
      return bLastTime - aLastTime;
    });

    return activities;
  }

  // Get recent mentions for a character
  private async getRecentMentions(
    characterId: string,
    limit: number = 10
  ): Promise<CharacterMention[]> {
    // In a real implementation, this would query a mentions table
    // For now, we'll return cached mentions or empty array
    const cached = this.mentionCache.get(characterId) || [];
    return cached.slice(0, limit);
  }

  // Update mention counts in database
  private async updateMentionCounts(
    mentions: CharacterMention[]
  ): Promise<void> {
    const characterCounts = new Map<string, number>();

    // Count mentions per character
    for (const mention of mentions) {
      const current = characterCounts.get(mention.characterId) || 0;
      characterCounts.set(mention.characterId, current + 1);
    }

    // Update database
    for (const characterId of characterCounts.keys()) {
      const count = characterCounts.get(characterId)!;
      
      // First get current mention count
      const { data: currentChar } = await supabase
        .from("characters")
        .select("mention_count")
        .eq("id", characterId)
        .single();
      
      const currentCount = currentChar?.mention_count || 0;
      const newCount = currentCount + count;
      
      await supabase
        .from("characters")
        .update({
          mention_count: newCount,
          updated_at: new Date().toISOString(),
        })
        .eq("id", characterId);
    }

    // Cache mentions for quick access
    for (const mention of mentions) {
      const existing = this.mentionCache.get(mention.characterId) || [];
      existing.unshift(mention);
      // Keep only last 50 mentions in cache
      this.mentionCache.set(mention.characterId, existing.slice(0, 50));
    }
  }

  // Get project characters with caching
  private async getProjectCharacters(projectId: string): Promise<Character[]> {
    if (this.characterCache.has(projectId)) {
      return this.characterCache.get(projectId)!;
    }

    // Test mode check: skip Supabase API calls
    if (this.isTestMode()) {
      console.log('🧪 Test Mode: Skipping getProjectCharacters, returning empty array');
      return [];
    }

    const { data: characters, error } = await supabase
      .from("characters")
      .select("*")
      .eq("project_id", projectId)
      .order("mention_count", { ascending: false, nullsFirst: false });

    if (error) {
      console.error("Error fetching characters:", error);
      return [];
    }

    this.characterCache.set(projectId, characters || []);
    return characters || [];
  }

  // Check if we're in test mode (bypassAuth enabled)
  private isTestMode(): boolean {
    if (typeof window === 'undefined') return false;
    const bypassAuth = new URLSearchParams(window.location.search).get('bypassAuth');
    return bypassAuth === 'true';
  }

  // Clear cache for a project (call when characters are updated)
  clearProjectCache(projectId: string): void {
    this.characterCache.delete(projectId);
  }

  // Escape regex special characters
  private escapeRegex(string: string): string {
    return string.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  // Track character mention in real-time (called during typing)
  async trackMentionInRealTime(
    text: string,
    projectId: string,
    documentId: string,
    cursorPosition: number
  ): Promise<Character[]> {
    // Get text around cursor (last 100 characters)
    const contextStart = Math.max(0, cursorPosition - 100);
    const contextText = text.slice(contextStart, cursorPosition + 50);

    const mentions = await this.detectMentions(
      contextText,
      projectId,
      documentId,
      contextStart
    );

    // Return characters mentioned in the context
    const mentionedCharacterIds = new Set(mentions.map((m) => m.characterId));
    const characters = await this.getProjectCharacters(projectId);

    return characters.filter((c) => mentionedCharacterIds.has(c.id));
  }

  // Get the most recently mentioned character
  async getCurrentActiveCharacter(
    projectId: string,
    documentId: string,
    cursorPosition: number
  ): Promise<Character | null> {
    const recentCharacters = await this.trackMentionInRealTime(
      "", // Will be provided by caller
      projectId,
      documentId,
      cursorPosition
    );

    return recentCharacters[0] || null;
  }

  // Update character's last mention position
  async updateCharacterLastMention(
    characterId: string,
    documentId: string,
    position: number
  ): Promise<void> {
    await supabase
      .from("characters")
      .update({
        first_appearance_document_id: documentId,
        first_appearance_position: position,
        updated_at: new Date().toISOString(),
      })
      .eq("id", characterId);
  }
}

// Export singleton instance
export const characterMentionTracker = CharacterMentionTracker.getInstance();

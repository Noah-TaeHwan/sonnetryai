/**
 * Optimized search utilities for large documents
 * Implements efficient text search with indexing and caching
 */

interface SearchIndex {
  words: Map<string, number[]>; // word -> array of positions
  lines: string[];
  lastUpdated: number;
  version: number;
}

interface SearchResult {
  position: number;
  line: number;
  column: number;
  context: string;
  match: string;
  score: number;
}

interface SearchOptions {
  caseSensitive?: boolean;
  wholeWord?: boolean;
  regex?: boolean;
  maxResults?: number;
  contextLength?: number;
  fuzzy?: boolean;
  fuzzyThreshold?: number;
}

class OptimizedSearch {
  private index: SearchIndex | null = null;
  private content: string = '';
  private indexingThreshold = 10000; // Characters threshold for indexing
  private debounceTimeout: NodeJS.Timeout | null = null;

  constructor() {
    this.index = {
      words: new Map(),
      lines: [],
      lastUpdated: 0,
      version: 0
    };
  }

  // Update content and rebuild index if necessary
  updateContent(content: string, force: boolean = false) {
    if (this.content === content && !force) {
      return;
    }

    this.content = content;

    // Debounce indexing for frequent updates
    if (this.debounceTimeout) {
      clearTimeout(this.debounceTimeout);
    }

    this.debounceTimeout = setTimeout(() => {
      if (content.length > this.indexingThreshold) {
        this.buildIndex(content);
      }
    }, 500);
  }

  // Build search index for large documents
  private buildIndex(content: string) {
    const startTime = performance.now();
    
    const lines = content.split('\n');
    const words = new Map<string, number[]>();
    
    let position = 0;
    
    for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
      const line = lines[lineIndex];
      const lineWords = this.extractWords(line);
      
      for (const { word, start } of lineWords) {
        const normalizedWord = word.toLowerCase();
        const absolutePosition = position + start;
        
        if (!words.has(normalizedWord)) {
          words.set(normalizedWord, []);
        }
        words.get(normalizedWord)!.push(absolutePosition);
      }
      
      position += line.length + 1; // +1 for newline character
    }

    this.index = {
      words,
      lines,
      lastUpdated: Date.now(),
      version: (this.index?.version || 0) + 1
    };

    const indexTime = performance.now() - startTime;
    console.debug(`Search index built in ${indexTime.toFixed(2)}ms for ${content.length} characters`);
  }

  // Extract words from text with positions
  private extractWords(text: string): Array<{ word: string; start: number }> {
    const words: Array<{ word: string; start: number }> = [];
    const wordRegex = /\b\w+\b/g;
    let match;

    while ((match = wordRegex.exec(text)) !== null) {
      words.push({
        word: match[0],
        start: match.index
      });
    }

    return words;
  }

  // Main search function
  search(query: string, options: SearchOptions = {}): SearchResult[] {
    const {
      caseSensitive = false,
      wholeWord = false,
      regex = false,
      maxResults = 100,
      contextLength = 50,
      fuzzy = false,
      fuzzyThreshold = 0.8
    } = options;

    if (!query.trim()) {
      return [];
    }

    const startTime = performance.now();
    let results: SearchResult[] = [];

    try {
      if (regex) {
        results = this.regexSearch(query, options);
      } else if (this.shouldUseIndex()) {
        results = this.indexedSearch(query, options);
      } else {
        results = this.linearSearch(query, options);
      }

      // Apply fuzzy matching if requested
      if (fuzzy && !regex) {
        results = this.applyFuzzyMatching(results, query, fuzzyThreshold);
      }

      // Sort by relevance score
      results.sort((a, b) => b.score - a.score);

      // Limit results
      results = results.slice(0, maxResults);

      const searchTime = performance.now() - startTime;
      console.debug(`Search completed in ${searchTime.toFixed(2)}ms, found ${results.length} results`);

    } catch (error) {
      console.error('Search error:', error);
      return [];
    }

    return results;
  }

  // Check if we should use indexed search
  private shouldUseIndex(): boolean {
    return this.index !== null && 
           this.content.length > this.indexingThreshold &&
           this.index.words.size > 0;
  }

  // Indexed search for large documents
  private indexedSearch(query: string, options: SearchOptions): SearchResult[] {
    if (!this.index) return [];

    const { caseSensitive = false, wholeWord = false, contextLength = 50 } = options;
    const results: SearchResult[] = [];
    
    const searchTerms = query.toLowerCase().split(/\s+/).filter(term => term.length > 0);
    
    for (const term of searchTerms) {
      const normalizedTerm = caseSensitive ? term : term.toLowerCase();
      
      // Find matching words in index
      for (const [indexedWord, positions] of this.index.words) {
        const wordToCheck = caseSensitive ? indexedWord : indexedWord.toLowerCase();
        
        let matches = false;
        if (wholeWord) {
          matches = wordToCheck === normalizedTerm;
        } else {
          matches = wordToCheck.includes(normalizedTerm);
        }

        if (matches) {
          for (const position of positions) {
            const result = this.createSearchResult(position, term, contextLength);
            if (result) {
              results.push(result);
            }
          }
        }
      }
    }

    return this.deduplicateResults(results);
  }

  // Linear search for smaller documents or regex
  private linearSearch(query: string, options: SearchOptions): SearchResult[] {
    const { caseSensitive = false, wholeWord = false, contextLength = 50 } = options;
    const results: SearchResult[] = [];
    
    const searchText = caseSensitive ? this.content : this.content.toLowerCase();
    const searchQuery = caseSensitive ? query : query.toLowerCase();
    
    let searchRegex: RegExp;
    
    if (wholeWord) {
      const escapedQuery = searchQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      searchRegex = new RegExp(`\\b${escapedQuery}\\b`, caseSensitive ? 'g' : 'gi');
    } else {
      const escapedQuery = searchQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      searchRegex = new RegExp(escapedQuery, caseSensitive ? 'g' : 'gi');
    }

    let match;
    while ((match = searchRegex.exec(searchText)) !== null) {
      const result = this.createSearchResult(match.index, match[0], contextLength);
      if (result) {
        results.push(result);
      }
      
      // Prevent infinite loop with zero-width matches
      if (match[0].length === 0) {
        searchRegex.lastIndex++;
      }
    }

    return results;
  }

  // Regex search
  private regexSearch(pattern: string, options: SearchOptions): SearchResult[] {
    const { caseSensitive = false, maxResults = 100, contextLength = 50 } = options;
    const results: SearchResult[] = [];

    try {
      const flags = caseSensitive ? 'g' : 'gi';
      const regex = new RegExp(pattern, flags);
      
      let match;
      while ((match = regex.exec(this.content)) !== null && results.length < maxResults) {
        const result = this.createSearchResult(match.index, match[0], contextLength);
        if (result) {
          results.push(result);
        }
        
        // Prevent infinite loop
        if (match[0].length === 0) {
          regex.lastIndex++;
        }
      }
    } catch (error) {
      console.error('Invalid regex pattern:', error);
    }

    return results;
  }

  // Create search result object
  private createSearchResult(position: number, match: string, contextLength: number): SearchResult | null {
    if (position < 0 || position >= this.content.length) {
      return null;
    }

    // Calculate line and column
    const beforeText = this.content.substring(0, position);
    const line = beforeText.split('\n').length - 1;
    const lastNewlineIndex = beforeText.lastIndexOf('\n');
    const column = position - lastNewlineIndex - 1;

    // Extract context
    const contextStart = Math.max(0, position - contextLength);
    const contextEnd = Math.min(this.content.length, position + match.length + contextLength);
    const context = this.content.substring(contextStart, contextEnd);

    // Calculate relevance score
    const score = this.calculateRelevanceScore(match, context, position);

    return {
      position,
      line,
      column,
      context,
      match,
      score
    };
  }

  // Calculate relevance score for ranking
  private calculateRelevanceScore(match: string, context: string, position: number): number {
    let score = 1;

    // Longer matches get higher scores
    score += match.length * 0.1;

    // Matches at word boundaries get higher scores
    const beforeChar = position > 0 ? this.content[position - 1] : ' ';
    const afterChar = position + match.length < this.content.length ? 
                     this.content[position + match.length] : ' ';
    
    if (/\s/.test(beforeChar) && /\s/.test(afterChar)) {
      score += 0.5; // Whole word match
    }

    // Matches near the beginning of lines get slightly higher scores
    const lineStart = this.content.lastIndexOf('\n', position);
    const positionInLine = position - lineStart - 1;
    if (positionInLine < 10) {
      score += 0.2;
    }

    return score;
  }

  // Apply fuzzy matching to results
  private applyFuzzyMatching(results: SearchResult[], query: string, threshold: number): SearchResult[] {
    return results.filter(result => {
      const similarity = this.calculateStringSimilarity(result.match.toLowerCase(), query.toLowerCase());
      return similarity >= threshold;
    });
  }

  // Calculate string similarity (Levenshtein distance based)
  private calculateStringSimilarity(str1: string, str2: string): number {
    const matrix = Array(str2.length + 1).fill(null).map(() => Array(str1.length + 1).fill(null));

    for (let i = 0; i <= str1.length; i++) {
      matrix[0][i] = i;
    }

    for (let j = 0; j <= str2.length; j++) {
      matrix[j][0] = j;
    }

    for (let j = 1; j <= str2.length; j++) {
      for (let i = 1; i <= str1.length; i++) {
        const indicator = str1[i - 1] === str2[j - 1] ? 0 : 1;
        matrix[j][i] = Math.min(
          matrix[j][i - 1] + 1,     // deletion
          matrix[j - 1][i] + 1,     // insertion
          matrix[j - 1][i - 1] + indicator // substitution
        );
      }
    }

    const maxLength = Math.max(str1.length, str2.length);
    return maxLength === 0 ? 1 : (maxLength - matrix[str2.length][str1.length]) / maxLength;
  }

  // Remove duplicate results
  private deduplicateResults(results: SearchResult[]): SearchResult[] {
    const seen = new Set<number>();
    return results.filter(result => {
      if (seen.has(result.position)) {
        return false;
      }
      seen.add(result.position);
      return true;
    });
  }

  // Get search statistics
  getSearchStats() {
    return {
      contentLength: this.content.length,
      indexedWords: this.index?.words.size || 0,
      indexVersion: this.index?.version || 0,
      lastIndexUpdate: this.index?.lastUpdated || 0,
      isIndexed: this.shouldUseIndex()
    };
  }

  // Clear index and content
  clear() {
    this.content = '';
    this.index = {
      words: new Map(),
      lines: [],
      lastUpdated: 0,
      version: 0
    };
    
    if (this.debounceTimeout) {
      clearTimeout(this.debounceTimeout);
      this.debounceTimeout = null;
    }
  }
}

// Singleton instance
let optimizedSearch: OptimizedSearch | null = null;

export function getOptimizedSearch(): OptimizedSearch {
  if (!optimizedSearch) {
    optimizedSearch = new OptimizedSearch();
  }
  return optimizedSearch;
}

// React hook for optimized search
import { useEffect } from 'react';

export function useOptimizedSearch(content: string) {
  const search = getOptimizedSearch();
  
  // Update content when it changes
  useEffect(() => {
    search.updateContent(content);
  }, [content, search]);

  return {
    search: (query: string, options?: SearchOptions) => search.search(query, options),
    stats: search.getSearchStats(),
    clear: () => search.clear()
  };
}

export { OptimizedSearch, type SearchResult, type SearchOptions };
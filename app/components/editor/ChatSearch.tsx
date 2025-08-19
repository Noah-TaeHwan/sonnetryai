/**
 * Chat Search Component
 * Provides advanced search functionality for chat sessions and messages
 */

import { useState, useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { 
  Search, 
  Filter, 
  X, 
  Calendar,
  Tag,
  Bookmark,
  Archive,
  MessageCircle,
  Clock,
  ChevronDown,
  ChevronUp
} from "lucide-react";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { ScrollArea } from "~/components/ui/scroll-area";
import { Badge } from "~/components/ui/badge";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "~/components/ui/collapsible";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "~/components/ui/popover";
import { Checkbox } from "~/components/ui/checkbox";
import { cn } from "~/lib/utils";
import { ChatManagementService, type ChatSearchOptions, type ChatSearchResult } from "~/lib/chat-management-service";
import type { ChatSession, ChatMessage } from "~/lib/database.types";

interface ChatSearchProps {
  projectId: string;
  userId: string;
  onSessionSelect: (sessionId: string) => void;
  onClose: () => void;
}

interface SearchFilters {
  tags: string[];
  categories: string[];
  isBookmarked: boolean | null;
  isArchived: boolean | null;
  dateRange: {
    start: Date | null;
    end: Date | null;
  };
}

export function ChatSearch({ projectId, userId, onSessionSelect, onClose }: ChatSearchProps) {
  const { t } = useTranslation();
  
  // Search state
  const [query, setQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<ChatSearchResult | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  
  // Filter state
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<SearchFilters>({
    tags: [],
    categories: [],
    isBookmarked: null,
    isArchived: null,
    dateRange: {
      start: null,
      end: null
    }
  });
  
  // Available options
  const [availableTags, setAvailableTags] = useState<string[]>([]);
  const [availableCategories, setAvailableCategories] = useState<string[]>([]);
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);

  // Load available tags and categories
  useEffect(() => {
    const loadOptions = async () => {
      try {
        const [tags, categories] = await Promise.all([
          ChatManagementService.getProjectTags(projectId, userId),
          ChatManagementService.getProjectCategories(projectId, userId)
        ]);
        
        setAvailableTags(tags);
        setAvailableCategories(categories);
      } catch (error) {
        console.error('Failed to load search options:', error);
      }
    };

    loadOptions();
  }, [projectId, userId]);

  // Build search options
  const searchOptions = useMemo((): ChatSearchOptions => {
    const options: ChatSearchOptions = {
      limit: 20,
      offset: currentPage * 20
    };

    if (query.trim()) {
      options.query = query.trim();
    }

    if (filters.tags.length > 0) {
      options.tags = filters.tags;
    }

    if (filters.categories.length > 0 && filters.categories[0]) {
      options.category = filters.categories[0]; // Single category for now
    }

    if (filters.isBookmarked !== null) {
      options.isBookmarked = filters.isBookmarked;
    }

    if (filters.isArchived !== null) {
      options.isArchived = filters.isArchived;
    }

    if (filters.dateRange.start && filters.dateRange.end) {
      options.dateRange = {
        start: filters.dateRange.start,
        end: filters.dateRange.end
      };
    }

    return options;
  }, [query, filters, currentPage]);

  // Perform search
  const performSearch = async (resetPage = true) => {
    if (resetPage) {
      setCurrentPage(0);
    }

    setIsSearching(true);
    setSearchError(null);

    try {
      const options = resetPage ? { ...searchOptions, offset: 0 } : searchOptions;
      const results = await ChatManagementService.searchChats(projectId, userId, options);
      
      if (resetPage) {
        setSearchResults(results);
      } else {
        // Append to existing results for pagination
        setSearchResults(prev => prev ? {
          ...results,
          sessions: [...prev.sessions, ...results.sessions],
          messages: [...prev.messages, ...results.messages]
        } : results);
      }
      
      setHasMore(results.hasMore);
    } catch (error) {
      console.error('Search failed:', error);
      setSearchError(error instanceof Error ? error.message : 'Search failed');
    } finally {
      setIsSearching(false);
    }
  };

  // Search when query or filters change
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (query.trim() || Object.values(filters).some(f => 
        f !== null && 
        (Array.isArray(f) ? f.length > 0 : f !== null)
      )) {
        performSearch(true);
      } else {
        setSearchResults(null);
      }
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [searchOptions]);

  // Handle filter changes
  const updateFilter = <K extends keyof SearchFilters>(
    key: K,
    value: SearchFilters[K]
  ) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const toggleTag = (tag: string) => {
    setFilters(prev => ({
      ...prev,
      tags: prev.tags.includes(tag)
        ? prev.tags.filter(t => t !== tag)
        : [...prev.tags, tag]
    }));
  };

  const toggleCategory = (category: string) => {
    setFilters(prev => ({
      ...prev,
      categories: prev.categories.includes(category)
        ? prev.categories.filter(c => c !== category)
        : [category] // Single category selection
    }));
  };

  const clearFilters = () => {
    setFilters({
      tags: [],
      categories: [],
      isBookmarked: null,
      isArchived: null,
      dateRange: {
        start: null,
        end: null
      }
    });
  };

  const hasActiveFilters = useMemo(() => {
    return filters.tags.length > 0 ||
           filters.categories.length > 0 ||
           filters.isBookmarked !== null ||
           filters.isArchived !== null ||
           filters.dateRange.start !== null ||
           filters.dateRange.end !== null;
  }, [filters]);

  const handleSessionClick = (sessionId: string) => {
    onSessionSelect(sessionId);
    onClose();
  };

  const loadMore = () => {
    setCurrentPage(prev => prev + 1);
  };

  return (
    <div className="h-full flex flex-col bg-gray-900 border-l border-white/[0.08]">
      {/* Header */}
      <div className="p-4 border-b border-white/[0.08]">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-medium text-white flex items-center gap-2">
            <Search className="w-4 h-4" />
            {t('editor.chat.searchTitle')}
          </h3>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 w-7 p-0"
            onClick={onClose}
          >
            <X className="w-4 h-4" />
          </Button>
        </div>

        {/* Search Input */}
        <div className="relative mb-3">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            placeholder={t('editor.chat.searchPlaceholder')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-10 bg-gray-800 border-gray-700 text-white placeholder-gray-400"
          />
        </div>

        {/* Filter Toggle */}
        <div className="flex items-center justify-between">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowFilters(!showFilters)}
            className="text-gray-400 hover:text-white"
          >
            <Filter className="w-4 h-4 mr-2" />
            {t('editor.chat.filter')}
            {hasActiveFilters && (
              <Badge variant="secondary" className="ml-2 h-4 px-1 text-xs">
                {filters.tags.length + filters.categories.length + 
                 (filters.isBookmarked !== null ? 1 : 0) + 
                 (filters.isArchived !== null ? 1 : 0) +
                 (filters.dateRange.start ? 1 : 0)}
              </Badge>
            )}
            {showFilters ? (
              <ChevronUp className="w-4 h-4 ml-2" />
            ) : (
              <ChevronDown className="w-4 h-4 ml-2" />
            )}
          </Button>
          
          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={clearFilters}
              className="text-gray-400 hover:text-white text-xs"
            >
              {t('editor.chat.reset')}
            </Button>
          )}
        </div>
      </div>

      {/* Filters */}
      <Collapsible open={showFilters} onOpenChange={setShowFilters}>
        <CollapsibleContent className="border-b border-white/[0.08]">
          <div className="p-4 space-y-4">
            {/* Tags Filter */}
            {availableTags.length > 0 && (
              <div>
                <label className="text-sm font-medium text-gray-300 mb-2 block">
                  {t('editor.chat.tags')}
                </label>
                <div className="flex flex-wrap gap-2">
                  {availableTags.map(tag => (
                    <Badge
                      key={tag}
                      variant={filters.tags.includes(tag) ? "default" : "outline"}
                      className={cn(
                        "cursor-pointer transition-colors",
                        filters.tags.includes(tag)
                          ? "bg-purple-500 text-white"
                          : "border-gray-600 text-gray-300 hover:border-purple-400"
                      )}
                      onClick={() => toggleTag(tag)}
                    >
                      <Tag className="w-3 h-3 mr-1" />
                      {tag}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Categories Filter */}
            {availableCategories.length > 0 && (
              <div>
                <label className="text-sm font-medium text-gray-300 mb-2 block">
                  {t('editor.chat.categories')}
                </label>
                <div className="flex flex-wrap gap-2">
                  {availableCategories.map(category => (
                    <Badge
                      key={category}
                      variant={filters.categories.includes(category) ? "default" : "outline"}
                      className={cn(
                        "cursor-pointer transition-colors",
                        filters.categories.includes(category)
                          ? "bg-blue-500 text-white"
                          : "border-gray-600 text-gray-300 hover:border-blue-400"
                      )}
                      onClick={() => toggleCategory(category)}
                    >
                      {category}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Status Filters */}
            <div className="grid grid-cols-2 gap-4">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="bookmarked"
                  checked={filters.isBookmarked === true}
                  onCheckedChange={(checked) => 
                    updateFilter('isBookmarked', checked ? true : null)
                  }
                />
                <label htmlFor="bookmarked" className="text-sm text-gray-300 flex items-center gap-1">
                  <Bookmark className="w-3 h-3" />
                  {t('editor.chat.bookmarked')}
                </label>
              </div>
              
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="archived"
                  checked={filters.isArchived === true}
                  onCheckedChange={(checked) => 
                    updateFilter('isArchived', checked ? true : null)
                  }
                />
                <label htmlFor="archived" className="text-sm text-gray-300 flex items-center gap-1">
                  <Archive className="w-3 h-3" />
                  {t('editor.chat.archived')}
                </label>
              </div>
            </div>

            {/* Date Range Filter */}
            <div>
              <label className="text-sm font-medium text-gray-300 mb-2 block">
                {t('editor.chat.dateRange')}
              </label>
              <div className="grid grid-cols-2 gap-2">
                <Input
                  type="date"
                  value={filters.dateRange.start?.toISOString().split('T')[0] || ''}
                  onChange={(e) => updateFilter('dateRange', {
                    ...filters.dateRange,
                    start: e.target.value ? new Date(e.target.value) : null
                  })}
                  className="bg-gray-800 border-gray-700 text-white text-sm"
                />
                <Input
                  type="date"
                  value={filters.dateRange.end?.toISOString().split('T')[0] || ''}
                  onChange={(e) => updateFilter('dateRange', {
                    ...filters.dateRange,
                    end: e.target.value ? new Date(e.target.value) : null
                  })}
                  className="bg-gray-800 border-gray-700 text-white text-sm"
                />
              </div>
            </div>
          </div>
        </CollapsibleContent>
      </Collapsible>

      {/* Results */}
      <ScrollArea className="flex-1">
        <div className="p-4">
          {isSearching && currentPage === 0 && (
            <div className="text-center py-8">
              <div className="animate-spin w-6 h-6 border-2 border-purple-500 border-t-transparent rounded-full mx-auto mb-2" />
              <p className="text-sm text-gray-400">{t('editor.chat.searching')}</p>
            </div>
          )}

          {searchError && (
            <div className="text-center py-8">
              <p className="text-sm text-red-400 mb-2">{t('editor.chat.searchError')}</p>
              <p className="text-xs text-gray-500">{searchError}</p>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => performSearch(true)}
                className="mt-2"
              >
                {t('editor.chat.retrySearch')}
              </Button>
            </div>
          )}

          {searchResults && (
            <div className="space-y-4">
              {/* Sessions */}
              {searchResults.sessions.length > 0 && (
                <div>
                  <h4 className="text-sm font-medium text-gray-300 mb-3 flex items-center gap-2">
                    <MessageCircle className="w-4 h-4" />
                    {t('editor.chat.conversationSessions', { count: searchResults.sessions.length })}
                  </h4>
                  <div className="space-y-2">
                    {searchResults.sessions.map(session => (
                      <div
                        key={session.id}
                        className="p-3 bg-gray-800 rounded-lg cursor-pointer hover:bg-gray-700 transition-colors"
                        onClick={() => handleSessionClick(session.id)}
                      >
                        <div className="flex items-start justify-between mb-2">
                          <h5 className="font-medium text-white text-sm truncate">
                            {session.title || t('editor.chat.untitled')}
                          </h5>
                          <div className="flex items-center gap-1 ml-2">
                            {session.is_bookmarked && (
                              <Bookmark className="w-3 h-3 text-yellow-400" />
                            )}
                            {session.is_archived && (
                              <Archive className="w-3 h-3 text-gray-400" />
                            )}
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-2 text-xs text-gray-400 mb-2">
                          <Clock className="w-3 h-3" />
                          {new Date(session.updated_at).toLocaleDateString()}
                          <span>•</span>
                          <span className="capitalize">{session.mode}</span>
                          {session.category && (
                            <>
                              <span>•</span>
                              <span>{session.category}</span>
                            </>
                          )}
                        </div>
                        
                        {session.tags && session.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {session.tags.map(tag => (
                              <Badge key={tag} variant="outline" className="text-xs h-4 px-1">
                                {tag}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Messages */}
              {searchResults.messages.length > 0 && (
                <div>
                  <h4 className="text-sm font-medium text-gray-300 mb-3">
                    {t('editor.chat.messages', { count: searchResults.messages.length })}
                  </h4>
                  <div className="space-y-2">
                    {searchResults.messages.map(message => (
                      <div
                        key={message.id}
                        className="p-3 bg-gray-800 rounded-lg cursor-pointer hover:bg-gray-700 transition-colors"
                        onClick={() => handleSessionClick(message.session_id)}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs text-gray-400">
                            {message.session_title}
                          </span>
                          <span className="text-xs text-gray-500">
                            {new Date(message.created_at).toLocaleDateString()}
                          </span>
                        </div>
                        
                        <p className="text-sm text-gray-200 line-clamp-3">
                          {message.content}
                        </p>
                        
                        <div className="mt-2 flex items-center gap-2">
                          <Badge 
                            variant="outline" 
                            className={cn(
                              "text-xs h-4 px-1",
                              message.role === 'user' 
                                ? "border-blue-400 text-blue-300"
                                : "border-purple-400 text-purple-300"
                            )}
                          >
                            {message.role === 'user' ? t('editor.chat.user') : t('editor.chat.ai')}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Load More */}
              {hasMore && (
                <div className="text-center pt-4">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={loadMore}
                    disabled={isSearching}
                    className="text-gray-400 hover:text-white"
                  >
                    {isSearching ? t('editor.chat.loading') : t('editor.chat.loadMore')}
                  </Button>
                </div>
              )}

              {/* No Results */}
              {searchResults.sessions.length === 0 && searchResults.messages.length === 0 && (
                <div className="text-center py-8">
                  <Search className="w-12 h-12 text-gray-600 mx-auto mb-3" />
                  <p className="text-sm text-gray-400 mb-1">{t('editor.chat.noResults')}</p>
                  <p className="text-xs text-gray-500">
                    {t('editor.chat.noResultsHint')}
                  </p>
                </div>
              )}
            </div>
          )}

          {!searchResults && !isSearching && !searchError && (
            <div className="text-center py-8">
              <Search className="w-12 h-12 text-gray-600 mx-auto mb-3" />
              <p className="text-sm text-gray-400 mb-1">{t('editor.chat.searchTitle')}</p>
              <p className="text-xs text-gray-500">
                {t('editor.chat.searchInstructions')}
              </p>
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
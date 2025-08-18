import { useTranslation } from "react-i18next";
import { motion, AnimatePresence } from "framer-motion";
import { BookOpen, ChevronDown, Users, MapPin, Edit3, Plus, Clock, MessageCircle } from "lucide-react";
import { Card, CardHeader, CardContent } from "~/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs";
import { Button } from "~/components/ui/button";
import { Badge } from "~/components/ui/badge";
import { cn } from "~/lib/utils";
import { useState, useEffect } from "react";
import { characterMentionTracker, type CharacterActivity } from "~/lib/character-mention-tracker";
import type { Character, Location } from "~/lib/database.types";
import { supabase } from "~/lib/supabase";

interface StoryCardProps {
  isExpanded: boolean;
  onToggle: () => void;
  projectId: string;
  currentDocumentId?: string;
  onCharacterEdit?: (character: Character) => void;
  onLocationEdit?: (location: Location) => void;
  onAddCharacter?: () => void;
  onAddLocation?: () => void;
}

export function StoryCard({ 
  isExpanded, 
  onToggle,
  projectId,
  currentDocumentId,
  onCharacterEdit,
  onLocationEdit,
  onAddCharacter,
  onAddLocation
}: StoryCardProps) {
  const { t } = useTranslation();
  const [characterActivities, setCharacterActivities] = useState<CharacterActivity[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("characters");

  // Load story data
  useEffect(() => {
    loadStoryData();
  }, [projectId, currentDocumentId]);

  const loadStoryData = async () => {
    try {
      setLoading(true);
      
      // Load character activities
      const activities = await characterMentionTracker.getCharacterActivity(
        projectId, 
        currentDocumentId
      );
      setCharacterActivities(activities);

      // Test mode check: skip Supabase API calls for locations
      if (isTestMode()) {
        console.log('🧪 Test Mode: Skipping locations load, using empty array');
        setLocations([]);
      } else {
        // Load locations
        const { data: locationsData, error: locationsError } = await supabase
          .from('locations')
          .select('*')
          .eq('project_id', projectId)
          .order('mention_count', { ascending: false, nullsFirst: false });

        if (locationsError) {
          console.error('Error loading locations:', locationsError);
        } else {
          setLocations(locationsData || []);
        }
      }
    } catch (error) {
      console.error('Error loading story data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Check if we're in test mode (bypassAuth enabled)
  const isTestMode = (): boolean => {
    if (typeof window === 'undefined') return false;
    const bypassAuth = new URLSearchParams(window.location.search).get('bypassAuth');
    return bypassAuth === 'true';
  };

  const formatLastMention = (timestamp: Date | null): string => {
    if (!timestamp) return t("editor.never");
    
    const now = new Date();
    const diff = now.getTime() - timestamp.getTime();
    const minutes = Math.floor(diff / (1000 * 60));
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    if (minutes < 1) return t("editor.justNow");
    if (minutes < 60) return t("editor.minutesAgo", { count: minutes });
    if (hours < 24) return t("editor.hoursAgo", { count: hours });
    return t("editor.daysAgo", { count: days });
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'protagonist': return 'bg-blue-500/20 text-blue-300';
      case 'antagonist': return 'bg-red-500/20 text-red-300';
      case 'supporting': return 'bg-green-500/20 text-green-300';
      case 'minor': return 'bg-gray-500/20 text-gray-300';
      default: return 'bg-purple-500/20 text-purple-300';
    }
  };

  const getCurrentActiveLocation = (): Location | null => {
    // In a real implementation, this would track the current location based on recent mentions
    // For now, return the most mentioned location
    return locations.find(loc => (loc.mention_count || 0) > 0) || null;
  };

  if (loading) {
    return (
      <Card className="border-white/10 bg-gray-900/30">
        <CardHeader className="cursor-pointer flex items-center justify-between p-3" onClick={onToggle}>
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-purple-400" />
            <span className="font-medium text-sm text-white">
              {t("editor.story")}
            </span>
          </div>
          <ChevronDown className={cn("w-4 h-4 text-gray-400 transition-transform", isExpanded && "rotate-180")} />
        </CardHeader>
        {isExpanded && (
          <CardContent className="p-3 pt-0">
            <div className="animate-pulse space-y-3">
              <div className="h-8 bg-gray-700 rounded"></div>
              <div className="space-y-2">
                <div className="h-12 bg-gray-700 rounded"></div>
                <div className="h-12 bg-gray-700 rounded"></div>
              </div>
            </div>
          </CardContent>
        )}
      </Card>
    );
  }

  const activeLocation = getCurrentActiveLocation();

  return (
    <Card
      className={cn(
        "border-white/10 transition-all duration-300",
        isExpanded ? "bg-gray-900/50" : "bg-gray-900/30"
      )}
    >
      <CardHeader
        className="cursor-pointer flex items-center justify-between p-3"
        onClick={onToggle}
      >
        <div className="flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-purple-400" />
          <span className="font-medium text-sm text-white">
            {t("editor.story")}
          </span>
          {/* Show active indicators */}
          <div className="flex items-center gap-1">
            {characterActivities.some(ca => ca.isActive) && (
              <div className="w-2 h-2 bg-blue-400 rounded-full" title={t("editor.activeCharacters")} />
            )}
            {activeLocation && (
              <div className="w-2 h-2 bg-green-400 rounded-full" title={t("editor.activeLocation")} />
            )}
          </div>
        </div>
        <ChevronDown
          className={cn(
            "w-4 h-4 text-gray-400 transition-transform",
            isExpanded && "rotate-180"
          )}
        />
      </CardHeader>
      
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <CardContent className="p-3 pt-0">
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="grid w-full grid-cols-2 h-8 bg-gray-800/50">
                  <TabsTrigger 
                    value="characters"
                    className="text-xs data-[state=active]:bg-purple-500/20"
                  >
                    <Users className="w-3 h-3 mr-1" />
                    {t("editor.characters")} ({characterActivities.length})
                  </TabsTrigger>
                  <TabsTrigger 
                    value="locations"
                    className="text-xs data-[state=active]:bg-purple-500/20"
                  >
                    <MapPin className="w-3 h-3 mr-1" />
                    {t("editor.locations")} ({locations.length})
                  </TabsTrigger>
                </TabsList>
                
                <TabsContent value="characters" className="mt-2 space-y-2">
                  {/* Add Character Button */}
                  <Button
                    onClick={onAddCharacter}
                    variant="ghost"
                    size="sm"
                    className="w-full h-8 text-xs border border-dashed border-gray-600 hover:border-purple-500/50 hover:bg-purple-500/10"
                  >
                    <Plus className="w-3 h-3 mr-1" />
                    {t("editor.addCharacter")}
                  </Button>

                  {characterActivities.length === 0 ? (
                    <div className="text-center py-4 text-xs text-gray-500">
                      {t("editor.noCharacters")}
                    </div>
                  ) : (
                    characterActivities.map((activity) => (
                      <div
                        key={activity.character.id}
                        className={cn(
                          "p-2 rounded transition-colors cursor-pointer group",
                          activity.isActive
                            ? "bg-blue-500/10 hover:bg-blue-500/20 ring-1 ring-blue-500/30"
                            : "bg-gray-800/30 hover:bg-gray-800/50"
                        )}
                        onClick={() => onCharacterEdit?.(activity.character)}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex items-start gap-2 flex-1">
                            <Users className={cn(
                              "w-3 h-3 mt-0.5",
                              activity.isActive ? "text-blue-400" : "text-purple-400"
                            )} />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <div className="text-xs font-medium text-white truncate">
                                  {activity.character.name}
                                </div>
                                <Badge 
                                  variant="secondary" 
                                  className={cn("text-xs px-1 py-0 h-4", getRoleColor(activity.character.role))}
                                >
                                  {t(`editor.roles.${activity.character.role}`)}
                                </Badge>
                              </div>
                              
                              {activity.lastMention && (
                                <div className="text-xs text-gray-500 flex items-center gap-1 mt-1">
                                  <Clock className="w-3 h-3" />
                                  {formatLastMention(activity.lastMention.timestamp)}
                                </div>
                              )}
                              
                              {activity.totalMentions > 0 && (
                                <div className="text-xs text-gray-400 flex items-center gap-1">
                                  <MessageCircle className="w-3 h-3" />
                                  {activity.totalMentions} {t("editor.mentions")}
                                </div>
                              )}
                            </div>
                          </div>
                          
                          <Button
                            variant="ghost"
                            size="sm"
                            className="opacity-0 group-hover:opacity-100 h-6 w-6 p-0"
                            onClick={(e) => {
                              e.stopPropagation();
                              onCharacterEdit?.(activity.character);
                            }}
                          >
                            <Edit3 className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>
                    ))
                  )}
                </TabsContent>
                
                <TabsContent value="locations" className="mt-2 space-y-2">
                  {/* Add Location Button */}
                  <Button
                    onClick={onAddLocation}
                    variant="ghost"
                    size="sm"
                    className="w-full h-8 text-xs border border-dashed border-gray-600 hover:border-purple-500/50 hover:bg-purple-500/10"
                  >
                    <Plus className="w-3 h-3 mr-1" />
                    {t("editor.addLocation")}
                  </Button>

                  {locations.length === 0 ? (
                    <div className="text-center py-4 text-xs text-gray-500">
                      {t("editor.noLocations")}
                    </div>
                  ) : (
                    locations.map((location) => {
                      const isActive = activeLocation?.id === location.id;
                      return (
                        <div
                          key={location.id}
                          className={cn(
                            "p-2 rounded transition-colors cursor-pointer group",
                            isActive
                              ? "bg-green-500/10 hover:bg-green-500/20 ring-1 ring-green-500/30"
                              : "bg-gray-800/30 hover:bg-gray-800/50"
                          )}
                          onClick={() => onLocationEdit?.(location)}
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex items-start gap-2 flex-1">
                              <MapPin className={cn(
                                "w-3 h-3 mt-0.5",
                                isActive ? "text-green-400" : "text-purple-400"
                              )} />
                              <div className="flex-1 min-w-0">
                                <div className="text-xs font-medium text-white truncate">
                                  {location.name}
                                </div>
                                {location.location_type && (
                                  <div className="text-xs text-gray-500">
                                    {location.location_type}
                                  </div>
                                )}
                                {location.mention_count && location.mention_count > 0 && (
                                  <div className="text-xs text-gray-400 flex items-center gap-1">
                                    <MessageCircle className="w-3 h-3" />
                                    {location.mention_count} {t("editor.mentions")}
                                  </div>
                                )}
                              </div>
                            </div>
                            
                            <Button
                              variant="ghost"
                              size="sm"
                              className="opacity-0 group-hover:opacity-100 h-6 w-6 p-0"
                              onClick={(e) => {
                                e.stopPropagation();
                                onLocationEdit?.(location);
                              }}
                            >
                              <Edit3 className="w-3 h-3" />
                            </Button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </TabsContent>
              </Tabs>
            </CardContent>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}
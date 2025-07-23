import { useTranslation } from "react-i18next";
import { motion, AnimatePresence } from "framer-motion";
import { BookOpen, ChevronDown, Users, MapPin } from "lucide-react";
import { Card, CardHeader, CardContent } from "~/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs";
import { cn } from "~/lib/utils";

interface Character {
  id: string;
  name: string;
  role?: string;
  lastMention?: string;
  mentions?: number;
}

interface Location {
  id: string;
  name: string;
  type?: string;
  active?: boolean;
}

interface StoryCardProps {
  isExpanded: boolean;
  onToggle: () => void;
  characters?: Character[];
  locations?: Location[];
}

export function StoryCard({ 
  isExpanded, 
  onToggle,
  characters = [],
  locations = []
}: StoryCardProps) {
  const { t } = useTranslation();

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
              <Tabs defaultValue="characters" className="w-full">
                <TabsList className="grid w-full grid-cols-2 h-8 bg-gray-800/50">
                  <TabsTrigger 
                    value="characters"
                    className="text-xs data-[state=active]:bg-purple-500/20"
                  >
                    {t("editor.characters")}
                  </TabsTrigger>
                  <TabsTrigger 
                    value="locations"
                    className="text-xs data-[state=active]:bg-purple-500/20"
                  >
                    {t("editor.locations")}
                  </TabsTrigger>
                </TabsList>
                
                <TabsContent value="characters" className="mt-2 space-y-2">
                  {characters.length === 0 ? (
                    <div className="text-center py-4 text-xs text-gray-500">
                      No characters defined yet
                    </div>
                  ) : (
                    characters.map((character) => (
                    <div
                      key={character.id}
                      className="p-2 rounded bg-gray-800/30 hover:bg-gray-800/50 transition-colors cursor-pointer"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2">
                          <Users className="w-3 h-3 text-purple-400" />
                          <div>
                            <div className="text-xs font-medium text-white">
                              {character.name}
                            </div>
                            <div className="text-xs text-gray-500">
                              {character.role}
                            </div>
                          </div>
                        </div>
                        <div className="text-xs text-gray-400">
                          {character.lastMention}
                        </div>
                      </div>
                    </div>
                  ))
                  )}
                </TabsContent>
                
                <TabsContent value="locations" className="mt-2 space-y-2">
                  {locations.length === 0 ? (
                    <div className="text-center py-4 text-xs text-gray-500">
                      No locations defined yet
                    </div>
                  ) : (
                    locations.map((location) => (
                    <div
                      key={location.id}
                      className={cn(
                        "p-2 rounded transition-colors cursor-pointer",
                        location.active
                          ? "bg-purple-500/10 hover:bg-purple-500/20"
                          : "bg-gray-800/30 hover:bg-gray-800/50"
                      )}
                    >
                      <div className="flex items-center gap-2">
                        <MapPin className="w-3 h-3 text-purple-400" />
                        <div>
                          <div className="text-xs font-medium text-white">
                            {location.name}
                          </div>
                          <div className="text-xs text-gray-500">
                            {location.type}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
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
import { useTranslation } from "react-i18next";
import { motion, AnimatePresence } from "framer-motion";
import { PenTool, ChevronDown, Flame } from "lucide-react";
import { Card, CardHeader, CardContent } from "~/components/ui/card";
import { Progress } from "~/components/ui/progress";
import { cn } from "~/lib/utils";

interface WritingCardProps {
  isExpanded: boolean;
  onToggle: () => void;
  todayWords: number;
  targetWords?: number;
  writingTime: number;
  streak: number;
}

export function WritingCard({ 
  isExpanded, 
  onToggle,
  todayWords,
  targetWords = 4000,
  writingTime,
  streak
}: WritingCardProps) {
  const { t } = useTranslation();
  
  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  };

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
          <PenTool className="w-4 h-4 text-purple-400" />
          <span className="font-medium text-sm text-white">
            {t("editor.writing")}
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
              {/* Word count progress */}
              <div className="mb-3">
                <div className="flex justify-between text-xs text-gray-400 mb-1">
                  <span>{t("editor.todayProgress")}</span>
                  <span>
                    {todayWords.toLocaleString()} / {targetWords.toLocaleString()}
                  </span>
                </div>
                <Progress
                  value={(todayWords / targetWords) * 100}
                  className="h-2"
                />
              </div>
              
              {/* Stats grid */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-gray-800/50 rounded p-2">
                  <div className="text-gray-500">{t("editor.writingTime")}</div>
                  <div className="text-white font-medium">
                    {formatDuration(writingTime)}
                  </div>
                </div>
                <div className="bg-gray-800/50 rounded p-2">
                  <div className="text-gray-500">{t("editor.streak")}</div>
                  <div className="text-white font-medium flex items-center gap-1">
                    <Flame className="w-3 h-3 text-orange-400" />
                    {streak} {t("editor.days")}
                  </div>
                </div>
              </div>
            </CardContent>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}
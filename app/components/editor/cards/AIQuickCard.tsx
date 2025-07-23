import { useTranslation } from "react-i18next";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, ChevronDown, Wand2, Lightbulb, MessageSquare } from "lucide-react";
import { Card, CardHeader, CardContent } from "~/components/ui/card";
import { Button } from "~/components/ui/button";
import { cn } from "~/lib/utils";

interface AIQuickCardProps {
  isExpanded: boolean;
  onToggle: () => void;
  onContinue?: () => void;
  onImprove?: () => void;
  onBrainstorm?: () => void;
  onOpenChat?: () => void;
}

export function AIQuickCard({ 
  isExpanded, 
  onToggle,
  onContinue,
  onImprove,
  onBrainstorm,
  onOpenChat
}: AIQuickCardProps) {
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
          <Sparkles className="w-4 h-4 text-purple-400" />
          <span className="font-medium text-sm text-white">
            {t("editor.aiAssistant")}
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
            <CardContent className="p-3 pt-0 space-y-2">
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-start text-xs h-8 bg-gray-800/30 hover:bg-gray-800/50"
                onClick={onContinue}
              >
                <Wand2 className="w-3 h-3 mr-2 text-purple-400" />
                {t("editor.quickActions.continue")}
              </Button>
              
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-start text-xs h-8 bg-gray-800/30 hover:bg-gray-800/50"
                onClick={onImprove}
              >
                <Lightbulb className="w-3 h-3 mr-2 text-purple-400" />
                {t("editor.quickActions.improve")}
              </Button>
              
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-start text-xs h-8 bg-gray-800/30 hover:bg-gray-800/50"
                onClick={onBrainstorm}
              >
                <MessageSquare className="w-3 h-3 mr-2 text-purple-400" />
                {t("editor.quickActions.brainstorm")}
              </Button>
              
              <div className="pt-2 border-t border-white/[0.08]">
                <Button
                  variant="link"
                  size="sm"
                  className="w-full text-xs h-6 text-purple-400 hover:text-purple-300"
                  onClick={onOpenChat}
                >
                  {t("editor.openFullChat")} →
                </Button>
              </div>
            </CardContent>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}
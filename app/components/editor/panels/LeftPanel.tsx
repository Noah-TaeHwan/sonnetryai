import { useState } from "react";
import { useTranslation } from "react-i18next";
import { BookOpen, PenTool, Sparkles } from "lucide-react";
import { WritingCard } from "../cards/WritingCard";
import { StoryCard } from "../cards/StoryCard";
import { AIQuickCard } from "../cards/AIQuickCard";
import { ProjectExplorer } from "../ProjectExplorer";

interface LeftPanelProps {
  project: any;
  document: any;
  characters: any[];
  locations: any[];
  chapters: any[];
  wordCount: number;
  todayWords: number;
  writingTime: number;
  streak: number;
  onNavigate?: (chapterId: string) => void;
}

export function LeftPanel({ 
  project,
  document,
  characters,
  locations,
  chapters,
  wordCount,
  todayWords,
  writingTime,
  streak,
  onNavigate
}: LeftPanelProps) {
  const { t } = useTranslation();
  const [expandedCards, setExpandedCards] = useState<Set<string>>(
    new Set(["writing", "story"])
  );

  const toggleCard = (cardId: string) => {
    setExpandedCards((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(cardId)) {
        newSet.delete(cardId);
      } else {
        newSet.add(cardId);
      }
      return newSet;
    });
  };

  return (
    <div className="h-full flex flex-col">
      {/* Project Explorer */}
      <div className="flex-shrink-0 max-h-[40%] min-h-[200px] border-b border-white/[0.08]">
        <ProjectExplorer
          projectTitle={project.title}
          structure={{
            parts: [
              { id: "part-1", title: "The Beginning", order: 1 },
              { id: "part-2", title: "The Journey", order: 2 }
            ],
            chapters: new Map([
              ["part-1", [
                { id: "ch-1", title: "Awakening", partId: "part-1", order: 1, wordCount: 3245, status: "completed" },
                { id: "ch-2", title: "The Call", partId: "part-1", order: 2, wordCount: 2890, status: "completed" }
              ]],
              ["part-2", [
                { id: "ch-3", title: "The Journey Begins", partId: "part-2", order: 3, wordCount: 180, status: "current" },
                { id: "ch-4", title: "Trials", partId: "part-2", order: 4, wordCount: 0, status: "incomplete" }
              ]]
            ])
          }}
          currentChapterId={document.id}
          onNavigate={onNavigate || ((chapterId) => console.log("Navigate to:", chapterId))}
        />
      </div>

      {/* Scrollable Cards Container */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Writing Stats Card */}
        <WritingCard
          isExpanded={expandedCards.has("writing")}
          onToggle={() => toggleCard("writing")}
          todayWords={todayWords}
          targetWords={4000}
          writingTime={writingTime}
          streak={streak}
        />

        {/* Story Context Card */}
        <StoryCard
          isExpanded={expandedCards.has("story")}
          onToggle={() => toggleCard("story")}
          characters={characters}
          locations={locations}
        />

        {/* AI Quick Actions Card */}
        <AIQuickCard
          isExpanded={expandedCards.has("ai")}
          onToggle={() => toggleCard("ai")}
          onContinue={() => console.log("Continue writing")}
          onImprove={() => console.log("Improve selection")}
          onBrainstorm={() => console.log("Brainstorm ideas")}
        />
      </div>
    </div>
  );
}
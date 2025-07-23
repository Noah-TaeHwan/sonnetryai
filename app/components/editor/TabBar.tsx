import { useState, useRef, useEffect } from "react";
import { X, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "~/lib/utils";
import { Button } from "~/components/ui/button";

interface Tab {
  id: string;
  title: string;
  chapterId: string;
  isDirty?: boolean;
}

interface TabBarProps {
  tabs: Tab[];
  activeTabId: string;
  onTabChange: (tabId: string) => void;
  onTabClose: (tabId: string) => void;
  onTabAdd?: () => void;
}

export function TabBar({
  tabs,
  activeTabId,
  onTabChange,
  onTabClose,
  onTabAdd
}: TabBarProps) {
  const [showScrollButtons, setShowScrollButtons] = useState(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const tabsContainerRef = useRef<HTMLDivElement>(null);

  // Check if tabs overflow and update scroll button visibility
  useEffect(() => {
    const checkOverflow = () => {
      const container = tabsContainerRef.current;
      if (!container) return;

      const hasOverflow = container.scrollWidth > container.clientWidth;
      setShowScrollButtons(hasOverflow);
      
      if (hasOverflow) {
        setCanScrollLeft(container.scrollLeft > 0);
        setCanScrollRight(
          container.scrollLeft < container.scrollWidth - container.clientWidth
        );
      }
    };

    checkOverflow();
    window.addEventListener("resize", checkOverflow);
    
    return () => window.removeEventListener("resize", checkOverflow);
  }, [tabs]);

  const handleScroll = (direction: "left" | "right") => {
    const container = tabsContainerRef.current;
    if (!container) return;

    const scrollAmount = 200;
    const newScrollLeft =
      direction === "left"
        ? container.scrollLeft - scrollAmount
        : container.scrollLeft + scrollAmount;

    container.scrollTo({
      left: newScrollLeft,
      behavior: "smooth"
    });

    // Update scroll button states after scrolling
    setTimeout(() => {
      setCanScrollLeft(container.scrollLeft > 0);
      setCanScrollRight(
        container.scrollLeft < container.scrollWidth - container.clientWidth
      );
    }, 300);
  };

  const handleTabClose = (e: React.MouseEvent, tabId: string) => {
    e.stopPropagation();
    onTabClose(tabId);
  };

  return (
    <div className="flex items-center bg-gray-900 border-b border-white/[0.08] h-9">
      {showScrollButtons && (
        <Button
          variant="ghost"
          size="sm"
          className={cn(
            "h-7 w-7 p-0 flex-shrink-0",
            !canScrollLeft && "opacity-30 cursor-not-allowed"
          )}
          onClick={() => handleScroll("left")}
          disabled={!canScrollLeft}
        >
          <ChevronLeft className="w-3 h-3" />
        </Button>
      )}

      <div
        ref={tabsContainerRef}
        className="flex-1 flex items-center overflow-x-hidden scrollbar-hide"
        onScroll={(e) => {
          const target = e.target as HTMLDivElement;
          setCanScrollLeft(target.scrollLeft > 0);
          setCanScrollRight(
            target.scrollLeft < target.scrollWidth - target.clientWidth
          );
        }}
      >
        {tabs.map((tab) => (
          <div
            key={tab.id}
            className={cn(
              "flex items-center gap-2 px-3 h-9 border-r border-white/[0.08] cursor-pointer transition-colors group flex-shrink-0",
              activeTabId === tab.id
                ? "bg-gray-800 text-white"
                : "bg-gray-900 text-gray-400 hover:bg-gray-800/50 hover:text-gray-200"
            )}
            onClick={() => onTabChange(tab.id)}
          >
            <span className="text-sm truncate max-w-[150px]">
              {tab.title}
              {tab.isDirty && <span className="text-purple-400 ml-1">•</span>}
            </span>
            <button
              className={cn(
                "p-0.5 rounded hover:bg-gray-700 transition-colors",
                activeTabId === tab.id
                  ? "opacity-60 hover:opacity-100"
                  : "opacity-0 group-hover:opacity-60 hover:!opacity-100"
              )}
              onClick={(e) => handleTabClose(e, tab.id)}
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        ))}
      </div>

      {showScrollButtons && (
        <Button
          variant="ghost"
          size="sm"
          className={cn(
            "h-7 w-7 p-0 flex-shrink-0",
            !canScrollRight && "opacity-30 cursor-not-allowed"
          )}
          onClick={() => handleScroll("right")}
          disabled={!canScrollRight}
        >
          <ChevronRight className="w-3 h-3" />
        </Button>
      )}
    </div>
  );
}
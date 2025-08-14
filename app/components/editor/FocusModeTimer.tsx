import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Clock, Pause, Play, Square, Target, TrendingUp } from 'lucide-react';
import { focusModeManager, type FocusSession, type FocusSessionSummary } from '~/lib/focus-mode-manager';
import { Button } from '~/components/ui/button';
import { cn } from '~/lib/utils';

interface FocusModeTimerProps {
  isActive: boolean;
  onEnd: (summary: FocusSessionSummary | null) => void;
  userId: string;
  projectId: string;
  currentWordCount: number;
  className?: string;
}

export function FocusModeTimer({
  isActive,
  onEnd,
  userId,
  projectId,
  currentWordCount,
  className
}: FocusModeTimerProps) {
  const { t } = useTranslation();
  const [session, setSession] = useState<FocusSession | null>(null);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [isOnBreak, setIsOnBreak] = useState(false);
  const [showBreakDialog, setShowBreakDialog] = useState(false);

  // Start focus session when activated
  useEffect(() => {
    if (isActive && !session) {
      const startSession = async () => {
        const newSession = await focusModeManager.startFocusSession(
          userId,
          projectId,
          currentWordCount
        );
        setSession(newSession);
      };
      startSession();
    }
  }, [isActive, session, userId, projectId, currentWordCount]);

  // Update elapsed time
  useEffect(() => {
    if (!isActive || !session) return;

    const interval = setInterval(() => {
      const elapsed = focusModeManager.getElapsedTime();
      setElapsedTime(elapsed);
    }, 1000);

    return () => clearInterval(interval);
  }, [isActive, session]);

  // Handle focus mode end
  const handleEndFocus = async () => {
    if (session) {
      const summary = await focusModeManager.endFocusSession(currentWordCount);
      setSession(null);
      setElapsedTime(0);
      setIsOnBreak(false);
      onEnd(summary);
    }
  };

  // Handle break toggle
  const handleBreakToggle = () => {
    if (isOnBreak) {
      focusModeManager.endBreak();
      setIsOnBreak(false);
    } else {
      setShowBreakDialog(true);
    }
  };

  // Start break with reason
  const startBreak = (reason?: string) => {
    focusModeManager.startBreak(reason);
    setIsOnBreak(true);
    setShowBreakDialog(false);
  };

  // Format time display
  const formatTime = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  // Calculate words per minute
  const wordsWritten = session ? currentWordCount - session.initialWordCount : 0;
  const wpm = elapsedTime > 0 ? Math.round((wordsWritten / (elapsedTime / 60))) : 0;

  if (!isActive) return null;

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        className={cn(
          "fixed top-4 right-4 z-50 bg-gray-900/95 backdrop-blur-xl border border-white/10 rounded-lg p-4 shadow-2xl",
          "min-w-[280px]",
          className
        )}
      >
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className={cn(
              "w-2 h-2 rounded-full",
              isOnBreak ? "bg-yellow-400 animate-pulse" : "bg-green-400"
            )} />
            <span className="text-sm font-medium text-white">
              {isOnBreak ? t('focus.onBreak') : t('focus.active')}
            </span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleEndFocus}
            className="text-gray-400 hover:text-white p-1 h-auto"
          >
            <Square className="w-4 h-4" />
          </Button>
        </div>

        {/* Timer Display */}
        <div className="text-center mb-4">
          <div className="text-3xl font-mono font-bold text-purple-400 mb-1">
            {formatTime(elapsedTime)}
          </div>
          <div className="text-xs text-gray-400">
            {t('focus.elapsedTime')}
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="text-center">
            <div className="flex items-center justify-center gap-1 mb-1">
              <Target className="w-3 h-3 text-blue-400" />
              <span className="text-lg font-semibold text-white">{wordsWritten}</span>
            </div>
            <div className="text-xs text-gray-400">{t('focus.wordsWritten')}</div>
          </div>
          <div className="text-center">
            <div className="flex items-center justify-center gap-1 mb-1">
              <TrendingUp className="w-3 h-3 text-green-400" />
              <span className="text-lg font-semibold text-white">{wpm}</span>
            </div>
            <div className="text-xs text-gray-400">{t('focus.wpm')}</div>
          </div>
        </div>

        {/* Controls */}
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleBreakToggle}
            className="flex-1 text-xs"
            disabled={showBreakDialog}
          >
            {isOnBreak ? (
              <>
                <Play className="w-3 h-3 mr-1" />
                {t('focus.resumeWork')}
              </>
            ) : (
              <>
                <Pause className="w-3 h-3 mr-1" />
                {t('focus.takeBreak')}
              </>
            )}
          </Button>
        </div>

        {/* Exit hint */}
        <div className="text-center mt-3 pt-3 border-t border-white/10">
          <span className="text-xs text-gray-500">
            {t('focus.escToExit')}
          </span>
        </div>
      </motion.div>

      {/* Break Dialog */}
      <AnimatePresence>
        {showBreakDialog && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-60 bg-black/50 backdrop-blur-sm flex items-center justify-center"
            onClick={() => setShowBreakDialog(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-gray-900 border border-white/10 rounded-lg p-6 max-w-sm mx-4"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-lg font-semibold text-white mb-4">
                {t('focus.takeBreakTitle')}
              </h3>
              <p className="text-gray-400 text-sm mb-6">
                {t('focus.takeBreakDescription')}
              </p>
              
              <div className="space-y-2">
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => startBreak('short')}
                >
                  <Clock className="w-4 h-4 mr-2" />
                  {t('focus.shortBreak')} (5-10 {t('common.minutes')})
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => startBreak('long')}
                >
                  <Clock className="w-4 h-4 mr-2" />
                  {t('focus.longBreak')} (15-30 {t('common.minutes')})
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => startBreak('custom')}
                >
                  <Pause className="w-4 h-4 mr-2" />
                  {t('focus.customBreak')}
                </Button>
              </div>

              <div className="flex gap-2 mt-6">
                <Button
                  variant="ghost"
                  className="flex-1"
                  onClick={() => setShowBreakDialog(false)}
                >
                  {t('common.cancel')}
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
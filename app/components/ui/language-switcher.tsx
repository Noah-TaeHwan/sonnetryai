import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { useLanguageSwitcher } from '~/hooks/useLanguageSwitcher';
// SupportedLanguage type is used in the component logic
import { Button } from './button';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from './dropdown-menu';
import { Badge } from './badge';

interface LanguageSwitcherProps {
  variant?: 'dropdown' | 'toggle' | 'compact';
  showShortcut?: boolean;
  className?: string;
}

export function LanguageSwitcher({ 
  variant = 'dropdown', 
  showShortcut = false,
  className = '' 
}: LanguageSwitcherProps) {
  const { t } = useTranslation();
  const {
    currentLanguage,
    isTransitioning,
    availableLanguages,
    switchLanguage,
    toggleLanguage,
    getLanguageInfo,
    showNotification,
    hideNotification
  } = useLanguageSwitcher();

  const currentLangInfo = getLanguageInfo(currentLanguage);

  // Notification toast component
  const LanguageNotification = () => (
    <AnimatePresence>
      {showNotification && (
        <motion.div
          initial={{ opacity: 0, y: -50, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -50, scale: 0.9 }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
          className="fixed top-4 right-4 z-50 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg p-3 flex items-center gap-2"
          onClick={hideNotification}
        >
          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
          <span className="text-sm font-medium">
            {t('common.languageChanged', 'Language changed to')} {currentLangInfo?.nativeName}
          </span>
        </motion.div>
      )}
    </AnimatePresence>
  );

  // Toggle variant - simple button that cycles through languages
  if (variant === 'toggle') {
    return (
      <>
        <Button
          variant="ghost"
          size="sm"
          onClick={toggleLanguage}
          disabled={isTransitioning}
          className={`relative overflow-hidden ${className}`}
        >
          <motion.div
            key={currentLanguage}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
            className="flex items-center gap-2"
          >
            <span className="text-sm font-medium">
              {currentLangInfo?.nativeName}
            </span>
            {showShortcut && (
              <Badge variant="secondary" className="text-xs">
                Ctrl+Shift+L
              </Badge>
            )}
          </motion.div>
          {isTransitioning && (
            <motion.div
              className="absolute inset-0 bg-gray-100 dark:bg-gray-700"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.3 }}
              style={{ originX: 0 }}
            />
          )}
        </Button>
        <LanguageNotification />
      </>
    );
  }

  // Compact variant - just the language code
  if (variant === 'compact') {
    return (
      <>
        <button
          onClick={toggleLanguage}
          disabled={isTransitioning}
          className={`relative px-2 py-1 text-sm font-medium rounded transition-colors hover:bg-gray-100 dark:hover:bg-gray-800 ${className}`}
        >
          <motion.span
            key={currentLanguage}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.2 }}
          >
            {currentLanguage.toUpperCase()}
          </motion.span>
          {isTransitioning && (
            <motion.div
              className="absolute inset-0 bg-gray-200 dark:bg-gray-600 rounded"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              transition={{ duration: 0.3 }}
            />
          )}
        </button>
        <LanguageNotification />
      </>
    );
  }

  // Dropdown variant - full dropdown menu
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            disabled={isTransitioning}
            className={`relative overflow-hidden ${className}`}
          >
            <motion.div
              key={currentLanguage}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className="flex items-center gap-2"
            >
              <span className="text-sm">🌐</span>
              <span className="text-sm font-medium">
                {currentLangInfo?.nativeName}
              </span>
              {showShortcut && (
                <Badge variant="secondary" className="text-xs ml-2">
                  Ctrl+Shift+L
                </Badge>
              )}
            </motion.div>
            {isTransitioning && (
              <motion.div
                className="absolute inset-0 bg-gray-100 dark:bg-gray-700"
                initial={{ scaleY: 0 }}
                animate={{ scaleY: 1 }}
                transition={{ duration: 0.3 }}
                style={{ originY: 0 }}
              />
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          {availableLanguages.map((language) => (
            <DropdownMenuItem
              key={language.code}
              onClick={() => switchLanguage(language.code)}
              disabled={language.code === currentLanguage || isTransitioning}
              className="flex items-center justify-between"
            >
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">
                  {language.nativeName}
                </span>
                <span className="text-xs text-gray-500">
                  {language.name}
                </span>
              </div>
              {language.code === currentLanguage && (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="w-2 h-2 bg-green-500 rounded-full"
                />
              )}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <LanguageNotification />
    </>
  );
}

// Higher-order component to wrap content with language transition animations
export function withLanguageTransition<P extends object>(
  Component: React.ComponentType<P>
) {
  return function LanguageTransitionWrapper(props: P) {
    const { currentLanguage, isTransitioning } = useLanguageSwitcher();

    return (
      <motion.div
        key={currentLanguage}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={{ 
          duration: 0.3,
          ease: "easeInOut"
        }}
        className={isTransitioning ? 'pointer-events-none' : ''}
      >
        <Component {...props} />
      </motion.div>
    );
  };
}

// Hook to get formatted relative time based on current language
export function useLocalizedTime() {
  const { currentLanguage } = useLanguageSwitcher();
  const { t } = useTranslation();

  const formatRelativeTime = React.useCallback((date: Date | string) => {
    const now = new Date();
    const targetDate = typeof date === 'string' ? new Date(date) : date;
    const diffInSeconds = Math.floor((now.getTime() - targetDate.getTime()) / 1000);

    if (diffInSeconds < 60) {
      return t('common.justNow');
    } else if (diffInSeconds < 3600) {
      const minutes = Math.floor(diffInSeconds / 60);
      return currentLanguage === 'ko' 
        ? t('common.minutesAgo', { count: minutes })
        : t('common.minutesAgo', { count: minutes });
    } else if (diffInSeconds < 86400) {
      const hours = Math.floor(diffInSeconds / 3600);
      return currentLanguage === 'ko'
        ? t('common.hoursAgo', { count: hours })
        : t('common.hoursAgo', { count: hours });
    } else {
      const days = Math.floor(diffInSeconds / 86400);
      return currentLanguage === 'ko'
        ? t('common.daysAgo', { count: days })
        : t('common.daysAgo', { count: days });
    }
  }, [currentLanguage, t]);

  const formatDate = React.useCallback((date: Date | string) => {
    const targetDate = typeof date === 'string' ? new Date(date) : date;
    
    if (currentLanguage === 'ko') {
      return targetDate.toLocaleDateString('ko-KR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } else {
      return targetDate.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    }
  }, [currentLanguage]);

  const formatNumber = React.useCallback((num: number) => {
    if (currentLanguage === 'ko') {
      return num.toLocaleString('ko-KR');
    } else {
      return num.toLocaleString('en-US');
    }
  }, [currentLanguage]);

  return {
    formatRelativeTime,
    formatDate,
    formatNumber,
    currentLanguage
  };
}
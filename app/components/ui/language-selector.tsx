import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { Globe, Check } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { persistLanguage } from '~/lib/cookie-utils';

export function LanguageSelector() {
  const { i18n } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const languages = [
    { code: 'ko', label: '한국어', flag: '🇰🇷' },
    { code: 'en', label: 'English', flag: '🇺🇸' }
  ];

  const currentLang = languages.find(lang => lang.code === i18n.language) || languages[0];

  const changeLanguage = (langCode: string) => {
    console.log('🌍 Language change requested:', langCode);
    console.log('🌍 Current i18n language:', i18n.language);
    
    // Save to both localStorage and cookie FIRST for immediate availability
    persistLanguage(langCode);
    
    i18n.changeLanguage(langCode).then(() => {
      console.log('🌍 Language change completed:', i18n.language);
      // Double-check persistence after language change
      persistLanguage(langCode);
    });
    
    setIsOpen(false);
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div ref={dropdownRef} className="relative">
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-2 bg-white/[0.08] backdrop-blur-md rounded-lg border border-white/[0.12] hover:bg-white/[0.12] hover:border-white/[0.20] transition-all duration-200"
      >
        <Globe className="w-4 h-4 text-gray-300" />
        <span className="text-sm font-medium text-white" suppressHydrationWarning={true}>
          {currentLang.label}
        </span>
      </motion.button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 mt-2 w-40 bg-gray-900 backdrop-blur-xl rounded-lg border border-white/[0.12] overflow-hidden shadow-xl"
          >
            {languages.map((lang) => (
              <button
                key={lang.code}
                onClick={() => changeLanguage(lang.code)}
                className={`w-full px-4 py-3 flex items-center gap-3 hover:bg-white/[0.10] transition-colors ${
                  i18n.language === lang.code ? 'bg-white/[0.12]' : ''
                }`}
              >
                <span className="text-lg">{lang.flag}</span>
                <span className="text-sm font-medium text-white flex-1 text-left">{lang.label}</span>
                {i18n.language === lang.code && (
                  <Check className="w-4 h-4 text-purple-400" />
                )}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
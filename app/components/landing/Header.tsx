import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { PenTool, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { Button } from '~/components/ui/button';
import { LanguageSelector } from '~/components/ui/language-selector';

export function Header() {
  const { t } = useTranslation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <motion.header
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, delay: 0.2 }}
      className="relative z-50 w-full"
    >
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <div className="flex items-center justify-between py-6">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-2">
            <PenTool className="h-8 w-8 text-purple-400" />
            <span className="text-xl font-bold gradient-text-premium">
              SonnetryAI
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-6">
            <nav className="flex items-center gap-8">
              <a 
                href="#features" 
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="text-gray-400 hover:text-gray-100 transition-colors text-sm font-medium"
              >
                {t('common.features')}
              </a>
              <a 
                href="#pricing" 
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById('pricing')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="text-gray-400 hover:text-gray-100 transition-colors text-sm font-medium"
              >
                {t('common.pricing')}
              </a>
            </nav>

            <div className="flex items-center gap-3">
              <LanguageSelector />
              
              <Button 
                variant="ghost" 
                className="text-gray-300 hover:text-white hover:bg-white/[0.05] px-4 py-2"
              >
                {t('common.login')}
              </Button>
              
              <Button className="btn-premium text-white px-4 py-2">
                {t('common.signup')}
              </Button>
            </div>
          </div>

          {/* Mobile Menu Button */}
          <button
            className="md:hidden text-gray-300 hover:text-white"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
          >
            {isMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {/* Mobile Menu */}
        {isMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden border-t border-white/10 pt-4 pb-6"
          >
            <nav className="flex flex-col space-y-4 mb-6">
              <a 
                href="#features" 
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' });
                  setIsMenuOpen(false);
                }}
                className="text-gray-400 hover:text-gray-100 transition-colors"
              >
                {t('common.features')}
              </a>
              <a 
                href="#pricing" 
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById('pricing')?.scrollIntoView({ behavior: 'smooth' });
                  setIsMenuOpen(false);
                }}
                className="text-gray-400 hover:text-gray-100 transition-colors"
              >
                {t('common.pricing')}
              </a>
            </nav>
            
            <div className="flex flex-col gap-3">
              <LanguageSelector />
              
              <Button 
                variant="outline" 
                className="w-full border-gray-700 text-gray-300 hover:text-white hover:bg-white/[0.05]"
              >
                {t('common.login')}
              </Button>
              
              <Button className="w-full btn-premium text-white">
                {t('common.signup')}
              </Button>
            </div>
          </motion.div>
        )}
      </div>
    </motion.header>
  );
}
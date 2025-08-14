import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { PenTool, Menu, X, User, ChevronDown, Settings, LogOut } from 'lucide-react';
import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router';
import { Button } from '~/components/ui/button';
import { LanguageSelector } from '~/components/ui/language-selector';
import { useAuth } from '~/lib/auth-context';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";

export function Header() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { user, profile, signOut, loading } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Track hydration to handle SSR/CSR language mismatches
  useEffect(() => {
    setIsHydrated(true);
  }, []);


  return (
    <motion.header
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.8, delay: 0.2 }}
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isScrolled 
          ? 'bg-gray-950/90 backdrop-blur-xl shadow-header' 
          : 'bg-transparent'
      }`}
    >
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <div className={`flex items-center justify-between transition-all duration-300 ${
          isScrolled ? 'py-4' : 'py-6'
        }`}>
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-2">
            <motion.div
              animate={{ scale: isScrolled ? 0.9 : 1 }}
              transition={{ duration: 0.3 }}
              className="flex items-center space-x-2"
            >
              <PenTool className="h-8 w-8 text-purple-400" />
              <span className="text-xl font-bold gradient-text-premium">
                SonnetryAI
              </span>
            </motion.div>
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
              
              {!loading && user ? (
                // Logged in user
                <>
                  <Link to="/dashboard">
                    <Button 
                      variant="ghost" 
                      className="text-white hover:text-white hover:bg-white/[0.10] px-4 py-2"
                    >
                      {t('common.dashboard')}
                    </Button>
                  </Link>
                  
                  {/* Profile Dropdown */}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        className="flex items-center gap-2 text-white hover:text-white hover:bg-white/10"
                      >
                        <div className="h-8 w-8 rounded-full bg-gradient-to-br from-purple-500 to-indigo-500 flex items-center justify-center">
                          <User className="h-4 w-4 text-white" />
                        </div>
                        <ChevronDown className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="bg-gray-900/95 backdrop-blur-lg border-gray-700 w-48">
                      <DropdownMenuLabel className="text-white">
                        <div className="flex flex-col">
                          <span className="font-medium">{profile?.full_name || user?.email?.split('@')[0] || '사용자'}</span>
                          <span className="text-xs text-gray-400 font-normal">{user?.email}</span>
                        </div>
                      </DropdownMenuLabel>
                      <DropdownMenuSeparator className="bg-gray-700" />
                      <DropdownMenuItem 
                        onClick={() => navigate('/dashboard')}
                        className="text-white hover:text-white hover:bg-white/10 cursor-pointer"
                      >
                        <User className="mr-2 h-4 w-4" />
                        {t('common.dashboard')}
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        onClick={() => navigate('/settings')}
                        className="text-white hover:text-white hover:bg-white/10 cursor-pointer"
                      >
                        <Settings className="mr-2 h-4 w-4" />
                        {t('common.settings')}
                      </DropdownMenuItem>
                      <DropdownMenuSeparator className="bg-gray-700" />
                      <DropdownMenuItem 
                        onClick={async () => {
                          await signOut();
                          navigate('/');
                        }}
                        className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                      >
                        <LogOut className="mr-2 h-4 w-4" />
                        {t('common.logout')}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </>
              ) : (
                // Not logged in
                <>
                  <Link to="/login">
                    <Button 
                      variant="ghost" 
                      className="text-white hover:text-white hover:bg-white/[0.10] px-4 py-2"
                    >
                      {t('common.login')}
                    </Button>
                  </Link>
                  
                  <Link to="/signup">
                    <Button className="btn-premium text-white px-4 py-2">
                      {t('common.signup')}
                    </Button>
                  </Link>
                </>
              )}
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
              
              {!loading && user ? (
                // Logged in user - mobile
                <>
                  <Link to="/dashboard" className="w-full">
                    <Button 
                      variant="outline" 
                      className="w-full border-gray-700 text-gray-300 hover:text-white hover:bg-white/[0.05]"
                    >
                      {t('common.dashboard')}
                    </Button>
                  </Link>
                  
                  <Button 
                    variant="outline"
                    className="w-full border-red-700 text-red-400 hover:text-red-300 hover:bg-red-500/10"
                    onClick={async () => {
                      await signOut();
                      navigate('/');
                      setIsMenuOpen(false);
                    }}
                  >
                    {t('common.logout')}
                  </Button>
                </>
              ) : (
                // Not logged in - mobile
                <>
                  <Link to="/login" className="w-full">
                    <Button 
                      variant="outline" 
                      className="w-full border-gray-700 text-gray-300 hover:text-white hover:bg-white/[0.05]"
                    >
                      {t('common.login')}
                    </Button>
                  </Link>
                  
                  <Link to="/signup" className="w-full">
                    <Button className="w-full btn-premium text-white">
                      {t('common.signup')}
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </motion.div>
        )}
      </div>
    </motion.header>
  );
}
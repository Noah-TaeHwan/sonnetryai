import type { Route } from "./+types/help";
import { useState } from "react";
import { motion } from "framer-motion";
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { 
  ArrowLeft,
  Search,
  BookOpen,
  Upload,
  Sparkles,
  MessageSquare,
  Shield,
  Keyboard,
  Globe,
  CreditCard,
  HelpCircle,
  ChevronRight,
  FileText,
  Settings,
  User,
  LogOut,
  ChevronDown
} from "lucide-react";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "~/components/ui/accordion";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import { LanguageSelector } from "~/components/ui/language-selector";

export function meta({}: Route.MetaArgs): Route.Meta {
  return [
    { title: "Help Center - SonnetryAI" },
    { name: "description", content: "Get help with SonnetryAI features and writing tools" },
  ];
}

// Help Categories
const helpCategories = [
  {
    id: "getting-started",
    icon: <BookOpen className="w-5 h-5" />,
    titleKey: "help.categories.gettingStarted.title",
    descriptionKey: "help.categories.gettingStarted.description",
    articles: [
      {
        id: "create-account",
        titleKey: "help.articles.createAccount.title",
        contentKey: "help.articles.createAccount.content"
      },
      {
        id: "first-project",
        titleKey: "help.articles.firstProject.title",
        contentKey: "help.articles.firstProject.content"
      },
      {
        id: "navigation",
        titleKey: "help.articles.navigation.title",
        contentKey: "help.articles.navigation.content"
      }
    ]
  },
  {
    id: "smart-import",
    icon: <Upload className="w-5 h-5" />,
    titleKey: "help.categories.smartImport.title",
    descriptionKey: "help.categories.smartImport.description",
    articles: [
      {
        id: "how-import-works",
        titleKey: "help.articles.howImportWorks.title",
        contentKey: "help.articles.howImportWorks.content"
      },
      {
        id: "supported-formats",
        titleKey: "help.articles.supportedFormats.title",
        contentKey: "help.articles.supportedFormats.content"
      },
      {
        id: "import-troubleshooting",
        titleKey: "help.articles.importTroubleshooting.title",
        contentKey: "help.articles.importTroubleshooting.content"
      }
    ]
  },
  {
    id: "ghost-text",
    icon: <Sparkles className="w-5 h-5" />,
    titleKey: "help.categories.ghostText.title",
    descriptionKey: "help.categories.ghostText.description",
    articles: [
      {
        id: "using-ghost-text",
        titleKey: "help.articles.usingGhostText.title",
        contentKey: "help.articles.usingGhostText.content"
      },
      {
        id: "ghost-text-settings",
        titleKey: "help.articles.ghostTextSettings.title",
        contentKey: "help.articles.ghostTextSettings.content"
      },
      {
        id: "ghost-text-tips",
        titleKey: "help.articles.ghostTextTips.title",
        contentKey: "help.articles.ghostTextTips.content"
      }
    ]
  },
  {
    id: "ai-chat",
    icon: <MessageSquare className="w-5 h-5" />,
    titleKey: "help.categories.aiChat.title",
    descriptionKey: "help.categories.aiChat.description",
    articles: [
      {
        id: "chat-basics",
        titleKey: "help.articles.chatBasics.title",
        contentKey: "help.articles.chatBasics.content"
      },
      {
        id: "brainstorming",
        titleKey: "help.articles.brainstorming.title",
        contentKey: "help.articles.brainstorming.content"
      },
      {
        id: "research-help",
        titleKey: "help.articles.researchHelp.title",
        contentKey: "help.articles.researchHelp.content"
      }
    ]
  },
  {
    id: "authorship",
    icon: <Shield className="w-5 h-5" />,
    titleKey: "help.categories.authorship.title",
    descriptionKey: "help.categories.authorship.description",
    articles: [
      {
        id: "understanding-authorship",
        titleKey: "help.articles.understandingAuthorship.title",
        contentKey: "help.articles.understandingAuthorship.content"
      },
      {
        id: "authorship-report",
        titleKey: "help.articles.authorshipReport.title",
        contentKey: "help.articles.authorshipReport.content"
      },
      {
        id: "copyright-protection",
        titleKey: "help.articles.copyrightProtection.title",
        contentKey: "help.articles.copyrightProtection.content"
      }
    ]
  },
  {
    id: "shortcuts",
    icon: <Keyboard className="w-5 h-5" />,
    titleKey: "help.categories.shortcuts.title",
    descriptionKey: "help.categories.shortcuts.description",
    articles: [
      {
        id: "keyboard-shortcuts",
        titleKey: "help.articles.keyboardShortcuts.title",
        contentKey: "help.articles.keyboardShortcuts.content"
      },
      {
        id: "editor-commands",
        titleKey: "help.articles.editorCommands.title",
        contentKey: "help.articles.editorCommands.content"
      }
    ]
  },
  {
    id: "billing",
    icon: <CreditCard className="w-5 h-5" />,
    titleKey: "help.categories.billing.title",
    descriptionKey: "help.categories.billing.description",
    articles: [
      {
        id: "subscription-plans",
        titleKey: "help.articles.subscriptionPlans.title",
        contentKey: "help.articles.subscriptionPlans.content"
      },
      {
        id: "payment-methods",
        titleKey: "help.articles.paymentMethods.title",
        contentKey: "help.articles.paymentMethods.content"
      },
      {
        id: "cancel-subscription",
        titleKey: "help.articles.cancelSubscription.title",
        contentKey: "help.articles.cancelSubscription.content"
      }
    ]
  }
];

// Help Article Component
function HelpArticle({ article, categoryId }: { article: any; categoryId: string }) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="border-b border-white/[0.08] last:border-0"
    >
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full py-4 px-2 flex items-center justify-between text-left hover:bg-white/[0.02] transition-colors"
      >
        <span className="text-white font-medium">{t(article.titleKey)}</span>
        <ChevronRight 
          className={`w-4 h-4 text-gray-400 transition-transform ${isOpen ? 'rotate-90' : ''}`} 
        />
      </button>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          className="px-2 pb-4"
        >
          <div className="text-gray-300 prose prose-invert prose-sm max-w-none">
            {t(article.contentKey)}
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}

// Category Card Component
function CategoryCard({ category }: { category: any }) {
  const { t } = useTranslation();
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      className="bg-white/[0.05] backdrop-blur-xl rounded-xl border border-white/[0.12] overflow-hidden hover:border-purple-500/40 transition-all duration-300"
    >
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full p-6 flex items-start gap-4 text-left hover:bg-white/[0.02] transition-colors"
      >
        <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-purple-500/20 to-indigo-500/20 flex items-center justify-center text-purple-400">
          {category.icon}
        </div>
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-white mb-1">
            {t(category.titleKey)}
          </h3>
          <p className="text-sm text-gray-400">
            {t(category.descriptionKey)}
          </p>
        </div>
        <ChevronRight 
          className={`w-5 h-5 text-gray-400 transition-transform ${isExpanded ? 'rotate-90' : ''}`} 
        />
      </button>
      
      {isExpanded && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="border-t border-white/[0.08] px-6"
        >
          {category.articles.map((article: any) => (
            <HelpArticle 
              key={article.id} 
              article={article} 
              categoryId={category.id} 
            />
          ))}
        </motion.div>
      )}
    </motion.div>
  );
}

export default function HelpPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");

  // Filter categories based on search
  const filteredCategories = helpCategories.filter(category => {
    if (!searchQuery) return true;
    const searchLower = searchQuery.toLowerCase();
    
    // Check category title and description
    if (t(category.titleKey).toLowerCase().includes(searchLower) ||
        t(category.descriptionKey).toLowerCase().includes(searchLower)) {
      return true;
    }
    
    // Check articles
    return category.articles.some(article => 
      t(article.titleKey).toLowerCase().includes(searchLower) ||
      t(article.contentKey).toLowerCase().includes(searchLower)
    );
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-gray-950 to-slate-900">
      {/* Navigation Header */}
      <header className="border-b border-white/[0.08] bg-gray-950/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="flex items-center justify-between py-4">
            {/* Logo */}
            <div className="flex items-center gap-8">
              <Link to="/" className="flex items-center space-x-2">
                <motion.div
                  whileHover={{ rotate: 360 }}
                  transition={{ duration: 0.5 }}
                >
                  <FileText className="h-8 w-8 text-purple-400" />
                </motion.div>
                <span className="text-xl font-bold gradient-text-premium">
                  SonnetryAI
                </span>
              </Link>
              <nav className="hidden md:flex items-center gap-6">
                <Link to="/dashboard" className="text-gray-300 hover:text-white transition-colors">
                  {t('common.dashboard')}
                </Link>
              </nav>
            </div>

            {/* Right Actions */}
            <div className="flex items-center gap-4">
              <LanguageSelector />
              
              {/* Settings */}
              <Button
                variant="ghost"
                size="sm"
                className="text-white hover:text-white hover:bg-white/10"
                onClick={() => navigate('/settings')}
              >
                <Settings className="h-5 w-5" />
              </Button>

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
                    {t('common.myAccount')}
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator className="bg-gray-700" />
                  <DropdownMenuItem 
                    onClick={() => navigate('/profile')}
                    className="text-white hover:text-white hover:bg-white/10 cursor-pointer"
                  >
                    <User className="mr-2 h-4 w-4" />
                    {t('common.profile')}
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
                    onClick={() => navigate('/login')}
                    className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    {t('common.logout')}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-6 lg:px-8 py-8">
        {/* Back Button */}
        <Button
          onClick={() => navigate('/dashboard')}
          variant="ghost"
          className="mb-8 text-gray-300 hover:text-white hover:bg-white/10"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          {t('help.backToDashboard')}
        </Button>

        {/* Page Header */}
        <div className="text-center mb-12">
          <motion.div
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-br from-purple-500/20 to-indigo-500/20 mb-4"
          >
            <HelpCircle className="w-8 h-8 text-purple-400" />
          </motion.div>
          <h1 className="text-4xl font-bold text-white mb-4">
            {t('help.title')}
          </h1>
          <p className="text-xl text-gray-300 max-w-2xl mx-auto">
            {t('help.subtitle')}
          </p>
        </div>

        {/* Search Bar */}
        <div className="max-w-2xl mx-auto mb-12">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <Input
              type="text"
              placeholder={t('help.searchPlaceholder')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-white/[0.03] border-white/[0.08] text-white placeholder:text-gray-500 h-12"
            />
          </div>
        </div>

        {/* Help Categories */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredCategories.map((category) => (
            <CategoryCard key={category.id} category={category} />
          ))}
        </div>

        {/* Empty State */}
        {filteredCategories.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-16"
          >
            <Search className="w-12 h-12 text-gray-500 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-white mb-2">
              {t('help.noResults')}
            </h3>
            <p className="text-gray-400">
              {t('help.tryDifferentSearch')}
            </p>
          </motion.div>
        )}

        {/* Contact Support */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mt-16 text-center"
        >
          <div className="bg-gradient-to-br from-purple-500/10 to-indigo-500/10 rounded-xl border border-purple-500/20 p-8">
            <h2 className="text-2xl font-bold text-white mb-4">
              {t('help.stillNeedHelp')}
            </h2>
            <p className="text-gray-300 mb-6">
              {t('help.contactSupport')}
            </p>
            <Button className="btn-premium text-white">
              <MessageSquare className="mr-2 h-4 w-4" />
              {t('help.contactUs')}
            </Button>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
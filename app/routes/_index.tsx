import type { Route } from "./+types/_index";
import { useState, useRef, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { 
  Upload, 
  FileText, 
  Sparkles, 
  Zap, 
  Brain, 
  PenTool,
  CheckCircle,
  ArrowRight,
  Star,
  Users,
  Wand2,
  BookOpen,
  Shield,
  Menu,
  X
} from "lucide-react";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "~/components/ui/card";
import { Header } from "~/components/landing/Header";
import { PricingSection } from "~/components/landing/PricingSection";

export function meta({}: Route.MetaArgs): Route.Meta {
  return [
    { title: "SonnetryAI - AI Writing Platform" },
    { name: "description", content: "Transform your writing with AI" },
  ];
}

export async function loader({}: Route.LoaderArgs) {
  return {};
}

// Glow Component
interface GlowProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'top' | 'above' | 'bottom' | 'below' | 'center'
}

const Glow: React.FC<GlowProps> = ({ className, variant = 'top', ...props }) => {
  const variants = {
    top: "top-0",
    above: "-top-[128px]",
    bottom: "bottom-0",
    below: "-bottom-[128px]",
    center: "top-[50%]"
  };

  return (
    <div
      className={`absolute w-full ${variants[variant]} ${className}`}
      {...props}
    >
      <div className={`absolute left-1/2 h-[256px] w-[60%] -translate-x-1/2 scale-[2.5] rounded-[50%] bg-[radial-gradient(ellipse_at_center,_rgba(139,92,246,0.5)_10%,_rgba(139,92,246,0)_60%)] sm:h-[512px] ${variant === "center" ? "-translate-y-1/2" : ""}`} />
      <div className={`absolute left-1/2 h-[128px] w-[40%] -translate-x-1/2 scale-[2] rounded-[50%] bg-[radial-gradient(ellipse_at_center,_rgba(168,85,247,0.3)_10%,_rgba(168,85,247,0)_60%)] sm:h-[256px] ${variant === "center" ? "-translate-y-1/2" : ""}`} />
    </div>
  );
};

// Floating Shapes Component
function FloatingShapes() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      <motion.div
        initial={{ opacity: 0, y: -150, rotate: -15 }}
        animate={{ opacity: 1, y: 0, rotate: 12 }}
        transition={{ duration: 2.4, delay: 0.3, ease: [0.23, 0.86, 0.39, 0.96] }}
        className="absolute left-[-10%] top-[15%]"
      >
        <motion.div
          animate={{ y: [0, 15, 0] }}
          transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
          className="w-[600px] h-[140px] relative"
        >
          <div className="absolute inset-0 rounded-full bg-gradient-to-r from-purple-500/[0.15] to-transparent backdrop-blur-[2px] border-2 border-white/[0.15] shadow-[0_8px_32px_0_rgba(255,255,255,0.1)]" />
        </motion.div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: -150, rotate: 0 }}
        animate={{ opacity: 1, y: 0, rotate: -15 }}
        transition={{ duration: 2.4, delay: 0.5, ease: [0.23, 0.86, 0.39, 0.96] }}
        className="absolute right-[-5%] top-[70%]"
      >
        <motion.div
          animate={{ y: [0, 15, 0] }}
          transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
          className="w-[500px] h-[120px] relative"
        >
          <div className="absolute inset-0 rounded-full bg-gradient-to-r from-pink-500/[0.15] to-transparent backdrop-blur-[2px] border-2 border-white/[0.15] shadow-[0_8px_32px_0_rgba(255,255,255,0.1)]" />
        </motion.div>
      </motion.div>
    </div>
  );
}

// File Upload Component
interface FileUploadDemoProps {
  onFileSelect?: (files: File[]) => void;
  t: any;
  i18n: any;
}

const FileUploadDemo: React.FC<FileUploadDemoProps> = ({ onFileSelect, t, i18n }) => {
  const [files, setFiles] = useState<File[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showDemo, setShowDemo] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFiles = useCallback((fileList: FileList) => {
    const newFiles = Array.from(fileList);
    setFiles(prev => [...prev, ...newFiles]);
    onFileSelect?.(newFiles);
    
    setIsProcessing(true);
    setTimeout(() => {
      setIsProcessing(false);
      setShowDemo(true);
    }, 2000);
  }, [onFileSelect]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files) {
      handleFiles(e.dataTransfer.files);
    }
  }, [handleFiles]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      handleFiles(e.target.files);
    }
  }, [handleFiles]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, delay: 0.6 }}
      className="relative max-w-4xl mx-auto"
    >
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={() => fileInputRef.current?.click()}
        className={`relative border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer transition-all duration-300 ${
          isDragging 
            ? "border-purple-400 bg-purple-500/10 scale-[1.02]" 
            : "border-gray-700 hover:border-purple-600 bg-white/[0.02] hover:bg-white/[0.04]"
        } backdrop-blur-sm`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          onChange={handleFileSelect}
          className="hidden"
          accept=".txt,.doc,.docx,.pdf"
        />
        
        <motion.div
          animate={{ 
            scale: isDragging ? 1.1 : 1,
            rotate: isDragging ? [0, -5, 5, 0] : 0
          }}
          transition={{ duration: 0.3 }}
          className="flex flex-col items-center gap-4"
        >
          <div className="relative">
            <Upload className="w-16 h-16 text-purple-400" />
            {isProcessing && (
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                className="absolute -top-2 -right-2"
              >
                <Sparkles className="w-8 h-8 text-pink-400" />
              </motion.div>
            )}
          </div>
          
          <div>
            <h3 className="text-xl font-semibold text-white mb-2">
              {isDragging ? t('landing.demo.aiAnalyzing') : t('landing.demo.dragFile')}
            </h3>
            <p className="text-gray-400">
              {t('landing.demo.dragHere')}
            </p>
            <p className="text-sm text-gray-500 mt-2">
              {t('landing.demo.supportedFormats')}
            </p>
          </div>
        </motion.div>
      </div>

      <AnimatePresence>
        {files.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-6 space-y-3"
          >
            {files.map((file, index) => (
              <motion.div
                key={`${file.name}-${index}`}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                className="flex items-center gap-3 p-4 bg-white/[0.03] backdrop-blur-sm rounded-xl border border-white/[0.08] hover:bg-white/[0.05] transition-colors"
              >
                <FileText className="w-5 h-5 text-purple-400" />
                <span className="flex-1 text-sm font-medium text-gray-200 truncate">
                  {file.name}
                </span>
                <CheckCircle className="w-5 h-5 text-green-400" />
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* AI Analysis Demo */}
      {showDemo && files.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-8 space-y-6"
        >
          {/* Brief Analysis Summary */}
          <div className="p-6 bg-purple-900/10 rounded-2xl border border-purple-500/20">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-purple-500/20 rounded-lg">
                <Brain className="w-6 h-6 text-purple-400" />
              </div>
              <div className="flex-1">
                <h4 className="text-lg font-semibold text-white mb-2">{t('landing.demo.aiAnalysisResult')}</h4>
                <div className="space-y-2 text-sm text-gray-400">
                  <p>✓ {t('landing.demo.analysisComplete.style')}</p>
                  <p>✓ {t('landing.demo.analysisComplete.characters', { count: 5 })}</p>
                  <p className="text-gray-500 line-through">✓ {t('landing.demo.analysisComplete.worldbuilding')}</p>
                  <p className="text-gray-500 line-through">✓ {t('landing.demo.analysisComplete.expressions', { count: '...' })}</p>
                </div>
                <div className="mt-4 p-3 bg-white/[0.03] rounded-lg">
                  <p className="text-xs text-gray-500 mb-1">{t('landing.demo.exampleSentence')}</p>
                  <p className="text-sm text-gray-300 italic">
                    {t('landing.demo.exampleSentenceContent', {
                      highlight: (chunks: string) => <span className="text-purple-400">{chunks}</span>
                    })}
                  </p>
                  <p className="text-xs text-gray-500 mt-2">→ {t('landing.demo.aiLearned')}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Sign Up Call-to-Action */}
          <div className="p-6 bg-gradient-to-r from-purple-900/20 via-purple-800/20 to-pink-900/20 rounded-2xl border border-white/[0.08] text-center">
            <div className="mb-4">
              <Sparkles className="w-10 h-10 text-purple-400 mx-auto mb-3" />
              <h3 className="text-xl font-semibold text-white mb-2">{t('landing.demo.viewDetailedAnalysis')}</h3>
              <p className="text-gray-400 text-sm max-w-md mx-auto leading-relaxed">
                {t('landing.demo.summaryLine1')}<br />
                {t('landing.demo.summaryLine2')}
              </p>
            </div>
            <Link to="/signup" className="inline-block">
              <Button 
                className="btn-premium text-white px-8 py-3"
              >
                <span>{t('landing.demo.viewDetailedAnalysis')}</span>
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
};

// Feature Card Component
interface FeatureCardProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  delay?: number;
}

const FeatureCard: React.FC<FeatureCardProps> = ({ icon, title, description, delay = 0 }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, delay }}
      viewport={{ once: true }}
      className="relative group"
    >
      <div className="relative p-8 rounded-2xl bg-white/[0.03] border border-white/[0.08] backdrop-blur-sm hover:bg-white/[0.05] transition-all duration-300">
        <div className="text-purple-400 mb-4">
          {icon}
        </div>
        <h3 className="text-xl font-semibold text-white mb-3">
          {title}
        </h3>
        <p className="text-white/60 leading-relaxed">
          {description}
        </p>
      </div>
      <div className="absolute -inset-1 bg-gradient-to-r from-purple-600/20 to-pink-600/20 rounded-2xl blur opacity-0 group-hover:opacity-100 transition-opacity duration-300 -z-10" />
    </motion.div>
  );
};

export default function Component({ loaderData, actionData }: Route.ComponentProps) {
  const { t, i18n } = useTranslation();
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [renderKey, setRenderKey] = useState(0);

  // 🔧 언어 변경 강제 리렌더링 보장
  useEffect(() => {
    const handleLanguageChange = () => {
      console.log('🔧 [LANDING] Language change detected, forcing re-render');
      setRenderKey(prev => prev + 1);
    };
    
    i18n.on('languageChanged', handleLanguageChange);
    return () => i18n.off('languageChanged', handleLanguageChange);
  }, [i18n]);

  // 🔍 실시간 번역 디버깅 - 주요 번역 키들의 실제 반환값 확인
  useEffect(() => {
    const timestamp = new Date().toISOString();
    console.log(`🔍 [${timestamp}] [LANDING] ===== 번역 디버깅 =====`);
    console.log(`🔍 [${timestamp}] [LANDING] i18n.language:`, i18n.language);
    console.log(`🔍 [${timestamp}] [LANDING] i18n.languages:`, i18n.languages);
    console.log(`🔍 [${timestamp}] [LANDING] i18n.resolvedLanguage:`, i18n.resolvedLanguage);
    
    // 주요 번역 키들 테스트
    const testKeys = [
      'landing.heroTitle1',
      'landing.heroTitle2', 
      'landing.heroSubtitle',
      'landing.demo.exampleSentenceContent',
      'common.features',
      'common.pricing'
    ];
    
    testKeys.forEach(key => {
      const translated = t(key);
      console.log(`🔍 [${timestamp}] [LANDING] t('${key}'):`, `"${translated}"`);
    });
    
    // i18n 리소스 로딩 상태 확인
    console.log(`🔍 [${timestamp}] [LANDING] i18n.hasResourceBundle('en'):`, i18n.hasResourceBundle('en'));
    console.log(`🔍 [${timestamp}] [LANDING] i18n.hasResourceBundle('ko'):`, i18n.hasResourceBundle('ko'));
    console.log(`🔍 [${timestamp}] [LANDING] i18n.getResourceBundle('en'):`, i18n.getResourceBundle('en'));
    console.log(`🔍 [${timestamp}] [LANDING] ===========================`);
  }, [t, i18n]);

  const features = [
    {
      icon: <BookOpen className="w-8 h-8" />,
      title: t('landing.valueProps.smartImport.title'),
      description: t('landing.valueProps.smartImport.description')
    },
    {
      icon: <Sparkles className="w-8 h-8" />,
      title: t('landing.valueProps.ghostText.title'),
      description: t('landing.valueProps.ghostText.description')
    },
    {
      icon: <Shield className="w-8 h-8" />,
      title: t('landing.valueProps.authorship.title'),
      description: t('landing.valueProps.authorship.description')
    }
  ];

  const fadeUpVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: (i: number) => ({
      opacity: 1,
      y: 0,
      transition: {
        duration: 1,
        delay: 0.5 + i * 0.2,
        ease: [0.25, 0.4, 0.25, 1],
      },
    }),
  };

  return (
    <div key={i18n.language} className="min-h-screen bg-gradient-to-br from-slate-950 via-gray-950 to-slate-900 text-white overflow-hidden relative noise-overlay">
      {/* Background gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-purple-500/[0.05] via-transparent to-pink-500/[0.05] blur-3xl" />
      
      {/* Glassmorphism grid pattern */}
      <div className="absolute inset-0 opacity-20">
        <div className="absolute inset-0" style={{
          backgroundImage: `
            linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)
          `,
          backgroundSize: '50px 50px'
        }} />
      </div>

      {/* Floating shapes */}
      <FloatingShapes />

      {/* Background glow */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <Glow variant="above" className="opacity-60" />
      </div>

      {/* Header Navigation */}
      <Header />

      {/* Hero Section */}
      <div className="relative min-h-screen flex items-center justify-center px-6 lg:px-8 pt-20">
        <div className="max-w-5xl mx-auto text-center">
          <motion.div
            custom={0}
            variants={fadeUpVariants}
            initial="hidden"
            animate="visible"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/[0.03] border border-white/[0.08] mb-8"
          >
            <Sparkles className="h-4 w-4 text-purple-400" />
            <span className="text-sm text-white/60 tracking-wide">
              {t('landing.badge')}
            </span>
          </motion.div>

          <motion.div
            custom={1}
            variants={fadeUpVariants}
            initial="hidden"
            animate="visible"
          >
            <h1 className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-bold mb-8 tracking-tight">
              <span className="block gradient-text-subtle mb-4">
                {t('landing.heroTitle1')}
              </span>
              <span className="block gradient-text-premium">
                {t('landing.heroTitle2')}
              </span>
            </h1>
          </motion.div>

          <motion.div
            custom={2}
            variants={fadeUpVariants}
            initial="hidden"
            animate="visible"
          >
            <p className="text-lg md:text-xl text-gray-400 mb-12 leading-relaxed font-light tracking-wide max-w-2xl mx-auto">
              {t('landing.heroSubtitle')}
            </p>
          </motion.div>

          <motion.div
            custom={3}
            variants={fadeUpVariants}
            initial="hidden"
            animate="visible"
            className="flex flex-col sm:flex-row gap-4 justify-center items-center"
          >
            <Link to="/signup" className="inline-block">
              <Button 
                size="lg" 
                className="btn-premium text-white px-8 py-6 text-lg rounded-xl"
              >
                {t('landing.getStarted')}
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
            <Link to="/login" className="inline-block">
              <Button 
                variant="outline" 
                size="lg" 
                className="btn-outline-premium px-8 py-6 text-lg rounded-xl text-gray-300 hover:text-white"
              >
                {t('common.login')}
              </Button>
            </Link>
          </motion.div>

          <motion.div
            custom={4}
            variants={fadeUpVariants}
            initial="hidden"
            animate="visible"
            className="mt-12 flex items-center justify-center gap-8 text-sm text-gray-500"
          >
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-green-400" />
              <span>{t('landing.demo.noCard')}</span>
            </div>
          </motion.div>
        </div>

        {/* Scroll Indicator */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1, duration: 0.8 }}
          className="absolute bottom-8 left-1/2 -translate-x-1/2"
        >
          <motion.div
            animate={{ y: [0, 10, 0] }}
            transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
            className="flex flex-col items-center gap-2 cursor-pointer"
            onClick={() => {
              document.getElementById('upload-section')?.scrollIntoView({ behavior: 'smooth' });
            }}
          >
            <span className="text-xs text-gray-400 uppercase tracking-widest">Scroll</span>
            <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
            </svg>
          </motion.div>
        </motion.div>
      </div>

      {/* Upload Section */}
      <section id="upload-section" className="relative z-10 px-6 py-24">
        <div className="max-w-5xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="text-center mb-12"
          >
            <h2 className="text-3xl md:text-4xl font-bold mb-4 gradient-text-subtle">
              {t('landing.uploadTitle')}
            </h2>
            <p className="text-lg text-gray-400">
              {t('landing.uploadSubtitle')}
            </p>
          </motion.div>
          
          <FileUploadDemo onFileSelect={setSelectedFiles} t={t} i18n={i18n} />
          
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="relative z-10 py-24 px-6 lg:px-8">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl md:text-5xl font-bold mb-6 gradient-text-subtle">
              {t('landing.valueProps.title')}
            </h2>
            <p className="text-xl text-gray-400 max-w-2xl mx-auto">
              {t('landing.innovationSubtitle')}
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <FeatureCard
                key={index}
                icon={feature.icon}
                title={feature.title}
                description={feature.description}
                delay={index * 0.2}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <PricingSection />

      {/* CTA Section */}
      <section className="relative z-10 px-6 py-24">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
            className="relative p-12 rounded-3xl bg-gradient-to-r from-purple-900/30 via-purple-800/30 to-pink-900/30 backdrop-blur-md border border-white/[0.12]"
          >
            <div className="absolute -inset-1 bg-gradient-to-r from-purple-600/30 to-pink-600/30 rounded-3xl blur-xl -z-10" />
            <h2 className="text-3xl md:text-4xl font-bold mb-4 gradient-text-premium">
              {t('landing.startNow')}
            </h2>
            <p className="text-xl mb-8 text-gray-300">
              {t('landing.getStartedDescription')}
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/signup" className="inline-block">
                <Button 
                  size="lg" 
                  className="bg-white text-purple-900 hover:bg-gray-100 px-8 py-3 text-lg font-semibold"
                >
                  <span>{t('landing.demo.freeTrial')}</span>
                </Button>
              </Link>
              <Button 
                variant="outline" 
                size="lg" 
                className="border-white/30 text-gray-200 bg-white/5 hover:bg-white/10 hover:text-white hover:border-white/50 px-8 py-3 text-lg transition-all duration-300"
                onClick={() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })}
              >
                <span>{t('landing.learnMore')}</span>
              </Button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 py-12 px-6 lg:px-8 border-t border-white/10">
        <div className="max-w-6xl mx-auto text-center">
          <div className="flex items-center justify-center space-x-2 mb-4">
            <PenTool className="h-6 w-6 text-purple-400" />
            <span className="text-lg font-semibold gradient-text-premium">
              SonnetryAI
            </span>
          </div>
          <p className="text-gray-500 text-sm">
            © {new Date().getFullYear()} SonnetryAI. {t('landing.subtitle')}
          </p>
        </div>
      </footer>
    </div>
  );
}
import { useTranslation } from 'react-i18next';
import { useEffect, useState, useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { Sparkles } from 'lucide-react';

// BlurFade animation component
function BlurFade({
  children,
  className,
  duration = 0.4,
  delay = 0,
  yOffset = 6,
  blur = "6px",
}: {
  children: React.ReactNode;
  className?: string;
  duration?: number;
  delay?: number;
  yOffset?: number;
  blur?: string;
}) {
  const ref = useRef(null);
  const inViewResult = useInView(ref, { once: true, margin: "-50px" });
  
  const variants = {
    hidden: { y: yOffset, opacity: 0, filter: `blur(${blur})` },
    visible: { y: 0, opacity: 1, filter: `blur(0px)` },
  };

  return (
    <motion.div
      ref={ref}
      initial="hidden"
      animate={inViewResult ? "visible" : "hidden"}
      variants={variants}
      transition={{
        delay: 0.04 + delay,
        duration,
        ease: "easeOut",
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function HeroSection() {
  const { t, ready } = useTranslation();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Prevent hydration mismatch by showing static content until i18n is ready
  if (!ready || !mounted) {
    return (
      <section className="space-y-8">
        <div className="space-y-6">
          <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight">
            <span className="animate-pulse bg-gray-800 rounded h-16 w-3/4 block"></span>
          </h1>
          <p className="text-lg sm:text-xl lg:text-2xl">
            <span className="animate-pulse bg-gray-800 rounded h-8 w-2/3 block"></span>
          </p>
        </div>
      </section>
    );
  }

  const title = t('landing.title');
  const titleParts = title.includes('AI') 
    ? title.split('AI')
    : [title.substring(0, title.length/2), title.substring(title.length/2)];

  return (
    <section className="relative space-y-10">
      {/* Floating glassmorphic shapes */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <motion.div
          initial={{ opacity: 0, y: -50 }}
          animate={{ opacity: 0.5, y: 0 }}
          transition={{ duration: 1.5, delay: 0.2 }}
          className="absolute -top-20 -left-20 w-64 h-64 rounded-full bg-gradient-to-r from-indigo-500/10 to-purple-500/10 blur-3xl"
        />
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 0.5, y: 0 }}
          transition={{ duration: 1.5, delay: 0.4 }}
          className="absolute -bottom-20 -right-20 w-96 h-96 rounded-full bg-gradient-to-r from-purple-500/10 to-indigo-500/10 blur-3xl"
        />
      </div>

      <div className="relative space-y-8">
        {/* Premium badge with glassmorphism */}
        <BlurFade delay={0.1}>
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass-subtle border border-white/5 shadow-soft">
            <Sparkles className="w-4 h-4 text-indigo-400" />
            <span className="text-xs font-medium text-gray-300">
              AI-Powered Writing Platform
            </span>
          </div>
        </BlurFade>

        {/* Main heading with gradient */}
        <BlurFade delay={0.2}>
          <h1 className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-bold tracking-tight leading-none">
            <span className="block text-gray-100">{titleParts[0]}</span>
            <span className="block mt-2">
              {title.includes('AI') && (
                <span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-indigo-400 bg-clip-text text-transparent">
                  AI
                </span>
              )}
              <span className="text-gray-300"> {titleParts[1]}</span>
            </span>
          </h1>
        </BlurFade>
        
        {/* Subtitle */}
        <BlurFade delay={0.3}>
          <p className="text-xl sm:text-2xl lg:text-3xl text-gray-400 max-w-3xl font-light leading-relaxed">
            {t('landing.subtitle')}
          </p>
        </BlurFade>
      </div>
      
      {/* Feature pills with hover effects */}
      <BlurFade delay={0.4}>
        <div className="flex flex-wrap gap-4 pt-6">
          {[
            { icon: '✨', text: t('landing.features.realTimeAI'), delay: 0 },
            { icon: '⚡', text: t('landing.features.oneClickConvert'), delay: 0.1 },
            { icon: '♾️', text: t('landing.features.unlimitedSpace'), delay: 0.2 }
          ].map((feature, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.5 + feature.delay }}
              whileHover={{ scale: 1.05, y: -2 }}
              className="group"
            >
              <div className="flex items-center gap-3 px-5 py-3 rounded-full glass-subtle border border-white/5 hover:border-white/10 shadow-soft transition-all duration-300">
                <span className="text-lg opacity-70 group-hover:opacity-100 transition-opacity">
                  {feature.icon}
                </span>
                <span className="text-sm font-medium text-gray-300 group-hover:text-gray-100 transition-colors">
                  {feature.text}
                </span>
              </div>
            </motion.div>
          ))}
        </div>
      </BlurFade>
    </section>
  );
}
import { Card, CardContent } from "~/components/ui/card";
import { useTranslation } from 'react-i18next';
import { useEffect, useState, useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { BookOpen, Sparkles, Shield } from 'lucide-react';

export function ValuePropositions() {
  const { t, ready } = useTranslation();
  const [mounted, setMounted] = useState(false);
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-100px" });

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!ready || !mounted) {
    return (
      <section className="space-y-6">
        <h2 className="text-2xl sm:text-3xl font-bold">
          <span className="animate-pulse bg-gray-800 rounded h-8 w-64 block"></span>
        </h2>
        <div className="grid gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse bg-gray-800 rounded h-32"></div>
          ))}
        </div>
      </section>
    );
  }

  const propositions = [
    {
      icon: BookOpen,
      iconColor: "text-blue-400",
      bgGradient: "from-blue-500/10 to-transparent",
      title: t('landing.valueProps.smartImport.title'),
      description: t('landing.valueProps.smartImport.description')
    },
    {
      icon: Sparkles,
      iconColor: "text-purple-400",
      bgGradient: "from-purple-500/10 to-transparent",
      title: t('landing.valueProps.ghostText.title'),
      description: t('landing.valueProps.ghostText.description')
    },
    {
      icon: Shield,
      iconColor: "text-emerald-400",
      bgGradient: "from-emerald-500/10 to-transparent",
      title: t('landing.valueProps.authorship.title'),
      description: t('landing.valueProps.authorship.description')
    }
  ];

  return (
    <section ref={ref} className="space-y-10">
      <motion.h2 
        initial={{ opacity: 0, y: 20 }}
        animate={inView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
        transition={{ duration: 0.5 }}
        className="text-3xl sm:text-4xl font-bold bg-gradient-to-r from-gray-100 to-gray-400 bg-clip-text text-transparent"
      >
        {t('landing.valueProps.title')}
      </motion.h2>
      <div className="grid gap-6">
        {propositions.map((prop, index) => {
          const Icon = prop.icon;
          return (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 30 }}
              animate={inView ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              whileHover={{ scale: 1.02, y: -5 }}
              className="group"
            >
              <Card className="glass-subtle border-white/5 hover:border-white/10 transition-all duration-300 overflow-hidden hover:shadow-xl hover:shadow-indigo-500/10">
                <div className={`absolute inset-0 bg-gradient-to-r ${prop.bgGradient} opacity-0 group-hover:opacity-100 transition-opacity duration-300`} />
                <CardContent className="relative flex flex-col sm:flex-row items-start gap-6 p-6">
                  <motion.div 
                    whileHover={{ rotate: 5, scale: 1.1 }}
                    transition={{ type: "spring", stiffness: 400, damping: 10 }}
                    className="p-4 rounded-2xl bg-gradient-to-br from-white/5 to-white/10 backdrop-blur-sm border border-white/10 shadow-lg"
                  >
                    <Icon className={`w-6 h-6 ${prop.iconColor}`} />
                  </motion.div>
                  <div className="space-y-3 flex-1">
                    <h3 className="font-semibold text-lg sm:text-xl text-gray-100 group-hover:text-white transition-colors">
                      {prop.title}
                    </h3>
                    <p className="text-sm sm:text-base text-gray-400 leading-relaxed group-hover:text-gray-300 transition-colors">
                      {prop.description}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
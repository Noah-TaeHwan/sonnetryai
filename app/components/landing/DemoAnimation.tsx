import { useState, useEffect, useRef } from "react";
import { useTranslation } from 'react-i18next';
import { motion, useInView } from 'framer-motion';
import { FileText, Cpu, CheckCircle } from 'lucide-react';

export function DemoAnimation() {
  const [currentStep, setCurrentStep] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const { t, ready } = useTranslation();
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-100px" });

  useEffect(() => {
    setIsMounted(true);
    const interval = setInterval(() => {
      setCurrentStep((prev) => (prev + 1) % 3);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  if (!ready || !isMounted) {
    return (
      <section className="space-y-6">
        <div className="relative h-64 bg-gray-800 rounded-lg animate-pulse" />
      </section>
    );
  }

  const steps = [
    { 
      text: t('landing.demo.dragFile'), 
      icon: FileText,
      color: "text-blue-400",
      bgGradient: "from-blue-500/10 to-transparent"
    },
    { 
      text: t('landing.demo.aiAnalyzing'), 
      icon: Cpu,
      color: "text-purple-400",
      bgGradient: "from-purple-500/10 to-transparent"
    },
    { 
      text: t('landing.demo.ready'), 
      icon: CheckCircle,
      color: "text-emerald-400",
      bgGradient: "from-emerald-500/10 to-transparent"
    }
  ];

  const CurrentIcon = steps[currentStep].icon;

  return (
    <motion.section 
      ref={ref}
      initial={{ opacity: 0, y: 30 }}
      animate={inView ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
      transition={{ duration: 0.5 }}
      className="space-y-8"
    >
      <motion.div
        whileHover={{ scale: 1.01 }}
        className="relative"
      >
        <div 
          className={`relative h-80 glass-subtle rounded-3xl border ${isDragging ? 'border-indigo-500/50 scale-[1.02]' : 'border-white/5'} transition-all duration-300 overflow-hidden backdrop-blur-xl shadow-2xl`}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
          }}
        >
          {/* Dynamic gradient background */}
          <div className={`absolute inset-0 bg-gradient-to-br ${steps[currentStep].bgGradient} transition-all duration-1000`} />
          
          {/* Animated particles */}
          <div className="absolute inset-0 overflow-hidden">
            {[...Array(6)].map((_, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, scale: 0 }}
                animate={{ opacity: 0.3, scale: 1 }}
                transition={{ duration: 1, delay: i * 0.2 }}
                className="absolute w-32 h-32 rounded-full"
                style={{
                  left: `${20 + i * 15}%`,
                  top: `${10 + i * 10}%`,
                  background: `radial-gradient(circle, ${steps[currentStep].color.replace('text-', '')} 0%, transparent 70%)`,
                  filter: 'blur(40px)',
                }}
              />
            ))}
          </div>

          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center space-y-6">
              <motion.div
                key={currentStep}
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 200, damping: 10 }}
              >
                <CurrentIcon className={`w-20 h-20 ${steps[currentStep].color} mx-auto`} />
              </motion.div>
              <motion.p 
                key={`text-${currentStep}`}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="text-xl font-medium text-gray-100"
              >
                {steps[currentStep].text}
              </motion.p>
              {currentStep === 0 && (
                <motion.p 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.5, delay: 0.3 }}
                  className="text-sm text-gray-500"
                >
                  {t('landing.demo.dragHere')}
                </motion.p>
              )}
            </div>
          </div>
          
          {/* Step indicators */}
          <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 flex gap-3">
            {steps.map((_, index) => (
              <motion.div
                key={index}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.3, delay: index * 0.1 }}
                className={`h-2 rounded-full transition-all duration-500 ${
                  index === currentStep 
                    ? `w-8 ${steps[index].color.replace('text-', 'bg-')}` 
                    : 'w-2 bg-gray-600'
                }`}
              />
            ))}
          </div>
        </div>
      </motion.div>
      
      <div className="text-center space-y-4">
        <p className="text-sm text-gray-400">
          {t('landing.demo.transformTime')}
        </p>
        <div className="flex justify-center gap-8 text-xs">
          {[
            t('landing.demo.freeTrial'),
            t('landing.demo.noCard'),
            t('landing.demo.instantStart')
          ].map((text, index) => (
            <motion.span
              key={index}
              initial={{ opacity: 0, y: 10 }}
              animate={inView ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
              transition={{ duration: 0.3, delay: 0.5 + index * 0.1 }}
              className="flex items-center gap-2 text-gray-500"
            >
              <CheckCircle className="w-3 h-3 text-emerald-400" />
              {text}
            </motion.span>
          ))}
        </div>
      </div>
    </motion.section>
  );
}
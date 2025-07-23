import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Check } from 'lucide-react';

interface StepIndicatorProps {
  currentStep: number;
  totalSteps: number;
}

export function StepIndicator({ currentStep, totalSteps }: StepIndicatorProps) {
  const { t } = useTranslation();
  
  const steps = [
    { id: 1, label: t('import.steps.upload'), icon: '📄' },
    { id: 2, label: t('import.steps.analysis'), icon: '🤖' },
    { id: 3, label: t('import.steps.review'), icon: '✏️' },
    { id: 4, label: t('import.steps.complete'), icon: '🎉' },
  ];

  return (
    <div className="relative">
      {/* Step Title */}
      <motion.div 
        key={currentStep}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="text-center mb-8"
      >
        <p className="text-sm text-gray-400 mb-2">
          {t('import.stepProgress', { current: currentStep, total: totalSteps })}
        </p>
        <h2 className="text-2xl font-bold text-white flex items-center justify-center gap-3">
          <motion.span
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ 
              type: "spring",
              stiffness: 260,
              damping: 20,
              delay: 0.1 
            }}
            className="text-3xl"
          >
            {steps[currentStep - 1].icon}
          </motion.span>
          {steps[currentStep - 1].label}
        </h2>
      </motion.div>
      
      {/* Progress Steps */}
      <div className="flex items-center justify-center">
        <div className="flex items-center space-x-2">
          {steps.map((step, index) => (
            <div key={step.id} className="flex items-center">
              {/* Step Circle */}
              <motion.div
                initial={false}
                animate={{
                  scale: step.id === currentStep ? 1.1 : 1,
                }}
                transition={{ duration: 0.2 }}
                className="relative"
              >
                <div
                  className={`
                    w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium
                    transition-all duration-300 relative z-10
                    ${
                      step.id < currentStep
                        ? 'bg-gradient-to-br from-purple-500 to-indigo-500 text-white shadow-lg shadow-purple-500/25'
                        : step.id === currentStep
                        ? 'bg-gradient-to-br from-purple-500 to-indigo-500 text-white shadow-lg shadow-purple-500/40'
                        : 'bg-white/[0.05] text-gray-500 border border-white/[0.08]'
                    }
                  `}
                >
                  {step.id < currentStep ? (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ 
                        type: "spring",
                        stiffness: 500,
                        damping: 30 
                      }}
                    >
                      <Check className="w-5 h-5" />
                    </motion.div>
                  ) : (
                    step.id
                  )}
                </div>
                
                {/* Pulse animation for current step */}
                {step.id === currentStep && (
                  <motion.div
                    className="absolute inset-0 rounded-full bg-purple-500/20"
                    animate={{
                      scale: [1, 1.5, 1.5],
                      opacity: [0.5, 0, 0],
                    }}
                    transition={{
                      duration: 2,
                      repeat: Infinity,
                      ease: "easeOut",
                    }}
                  />
                )}
              </motion.div>
              
              {/* Connector Line */}
              {index < steps.length - 1 && (
                <div className="relative w-16 h-0.5 mx-2">
                  <div className="absolute inset-0 bg-white/[0.08]" />
                  <motion.div
                    className="absolute inset-0 bg-gradient-to-r from-purple-500 to-indigo-500"
                    initial={{ scaleX: 0 }}
                    animate={{ 
                      scaleX: step.id < currentStep ? 1 : 0 
                    }}
                    transition={{ 
                      duration: 0.5,
                      delay: step.id < currentStep ? 0.2 : 0 
                    }}
                    style={{ originX: 0 }}
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
      
      {/* Step Labels - Mobile */}
      <div className="flex items-center justify-center mt-4 md:hidden">
        <div className="grid grid-cols-4 gap-2 text-center">
          {steps.map((step) => (
            <div 
              key={step.id}
              className={`
                text-xs transition-all duration-300
                ${
                  step.id === currentStep 
                    ? 'text-white font-medium' 
                    : step.id < currentStep
                    ? 'text-gray-400'
                    : 'text-gray-500'
                }
              `}
            >
              {step.label.split(' ')[0]}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
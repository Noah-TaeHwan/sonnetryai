import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle, XCircle, AlertCircle, Info, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from './dialog';
import { Button } from './button';
import type { NotificationConfig, NotificationType } from '~/lib/notification-context';

interface NotificationModalProps {
  isOpen: boolean;
  config: NotificationConfig;
  onClose: () => void;
}

const typeConfig = {
  success: {
    icon: CheckCircle,
    iconColor: 'text-green-400',
    bgColor: 'bg-green-500/10',
    borderColor: 'border-green-500/20',
    buttonColor: 'bg-green-500 hover:bg-green-600',
  },
  error: {
    icon: XCircle,
    iconColor: 'text-red-400',
    bgColor: 'bg-red-500/10',
    borderColor: 'border-red-500/20',
    buttonColor: 'bg-red-500 hover:bg-red-600',
  },
  warning: {
    icon: AlertCircle,
    iconColor: 'text-yellow-400',
    bgColor: 'bg-yellow-500/10',
    borderColor: 'border-yellow-500/20',
    buttonColor: 'bg-yellow-500 hover:bg-yellow-600',
  },
  info: {
    icon: Info,
    iconColor: 'text-blue-400',
    bgColor: 'bg-blue-500/10',
    borderColor: 'border-blue-500/20',
    buttonColor: 'bg-blue-500 hover:bg-blue-600',
  },
};

export function NotificationModal({ isOpen, config, onClose }: NotificationModalProps) {
  const { t } = useTranslation();
  const [timeLeft, setTimeLeft] = useState(config.autoCloseDelay || 5000);
  
  const typeStyles = typeConfig[config.type];
  const Icon = typeStyles.icon;

  useEffect(() => {
    if (!isOpen || !config.autoClose) return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 100) {
          onClose();
          return 0;
        }
        return prev - 100;
      });
    }, 100);

    return () => clearInterval(interval);
  }, [isOpen, config.autoClose, onClose]);

  useEffect(() => {
    if (isOpen) {
      setTimeLeft(config.autoCloseDelay || 5000);
    }
  }, [isOpen, config.autoCloseDelay]);

  const handleClose = () => {
    onClose();
    config.onClose?.();
  };

  const progress = config.autoClose 
    ? ((config.autoCloseDelay || 5000) - timeLeft) / (config.autoCloseDelay || 5000) * 100
    : 0;

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent 
        className={`max-w-md ${typeStyles.bgColor} ${typeStyles.borderColor} border-2 bg-gray-900/95 backdrop-blur-md`}
        showCloseButton={false}
      >
        <DialogHeader className="text-center">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 300, damping: 20 }}
            className="flex justify-center mb-4"
          >
            <div className={`p-3 rounded-full ${typeStyles.bgColor} ${typeStyles.borderColor} border`}>
              <Icon className={`w-8 h-8 ${typeStyles.iconColor}`} />
            </div>
          </motion.div>

          <DialogTitle 
            className={config.title 
              ? "text-xl font-semibold text-white mb-2" 
              : "sr-only"
            }
          >
            {config.title || t(`common.notifications.${config.type}`) || config.type.charAt(0).toUpperCase() + config.type.slice(1)}
          </DialogTitle>

          <DialogDescription className="text-gray-300 text-base leading-relaxed">
            {config.message}
          </DialogDescription>
        </DialogHeader>

        <div className="flex justify-center mt-6">
          <Button
            onClick={handleClose}
            className={`px-6 py-2 text-white font-medium rounded-lg transition-all duration-200 ${typeStyles.buttonColor}`}
            suppressHydrationWarning={true}
          >
            {t('common.ok') || 'OK'}
          </Button>
        </div>

        {/* Auto-close progress bar */}
        {config.autoClose && (
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-gray-700/50">
            <motion.div
              className={`h-full ${typeStyles.buttonColor.split(' ')[0]}`}
              initial={{ width: '0%' }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.1, ease: 'linear' }}
            />
          </div>
        )}

        {/* Manual close button */}
        {config.showCloseButton !== false && (
          <button
            onClick={handleClose}
            className="absolute top-4 right-4 p-1 text-gray-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </DialogContent>
    </Dialog>
  );
}
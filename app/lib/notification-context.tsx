import { createContext, useContext, useState, useCallback } from 'react';
import * as React from 'react';
import { NotificationModal } from '~/components/ui/notification-modal';

export type NotificationType = 'success' | 'error' | 'warning' | 'info';

export interface NotificationConfig {
  type: NotificationType;
  title?: string;
  message: string;
  autoClose?: boolean;
  autoCloseDelay?: number;
  showCloseButton?: boolean;
  onClose?: () => void;
}

interface NotificationContextType {
  showNotification: (config: NotificationConfig) => void;
  showSuccess: (message: string, title?: string, options?: Partial<NotificationConfig>) => void;
  showError: (message: string, title?: string, options?: Partial<NotificationConfig>) => void;
  showWarning: (message: string, title?: string, options?: Partial<NotificationConfig>) => void;
  showInfo: (message: string, title?: string, options?: Partial<NotificationConfig>) => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export function useNotification() {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotification must be used within a NotificationProvider');
  }
  return context;
}

interface NotificationProviderProps {
  children: React.ReactNode;
}

export function NotificationProvider({ children }: NotificationProviderProps) {
  const [notification, setNotification] = useState<NotificationConfig | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const showNotification = useCallback((config: NotificationConfig) => {
    setNotification({
      autoClose: true,
      autoCloseDelay: 5000,
      showCloseButton: true,
      ...config,
    });
    setIsOpen(true);
  }, []);

  const hideNotification = useCallback(() => {
    setIsOpen(false);
    // Wait for animation to complete before clearing notification
    setTimeout(() => setNotification(null), 200);
  }, []);

  const showSuccess = useCallback((
    message: string, 
    title?: string, 
    options: Partial<NotificationConfig> = {}
  ) => {
    showNotification({
      type: 'success',
      title,
      message,
      ...options,
    });
  }, [showNotification]);

  const showError = useCallback((
    message: string, 
    title?: string, 
    options: Partial<NotificationConfig> = {}
  ) => {
    showNotification({
      type: 'error',
      title,
      message,
      autoClose: false, // Errors should be manually dismissed
      ...options,
    });
  }, [showNotification]);

  const showWarning = useCallback((
    message: string, 
    title?: string, 
    options: Partial<NotificationConfig> = {}
  ) => {
    showNotification({
      type: 'warning',
      title,
      message,
      ...options,
    });
  }, [showNotification]);

  const showInfo = useCallback((
    message: string, 
    title?: string, 
    options: Partial<NotificationConfig> = {}
  ) => {
    showNotification({
      type: 'info',
      title,
      message,
      ...options,
    });
  }, [showNotification]);

  const value = {
    showNotification,
    showSuccess,
    showError,
    showWarning,
    showInfo,
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
      {notification && (
        <NotificationModal
          isOpen={isOpen}
          config={notification}
          onClose={hideNotification}
        />
      )}
    </NotificationContext.Provider>
  );
}
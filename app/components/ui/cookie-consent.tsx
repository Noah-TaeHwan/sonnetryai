/**
 * Cookie Consent Banner Component
 * GDPR and PIPA compliant cookie consent management
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Button } from './button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from './card';
import { Checkbox } from './checkbox';
import { Label } from './label';
import { cookieConsentUtils, type CookieConsent, GDPRComplianceManager } from '../../lib/gdpr-compliance';
import { useAuth } from '../../lib/auth-context';

interface CookieConsentBannerProps {
  onConsentChange?: (consent: CookieConsent) => void;
}

export function CookieConsentBanner({ onConsentChange }: CookieConsentBannerProps) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [showBanner, setShowBanner] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [consent, setConsent] = useState<CookieConsent>({
    necessary: true, // Always required
    analytics: false,
    marketing: false,
    preferences: false,
    timestamp: new Date(),
    version: cookieConsentUtils.CONSENT_VERSION,
  });
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    // Check if consent is needed
    if (cookieConsentUtils.needsConsent()) {
      setShowBanner(true);
    }
  }, []);

  const handleAcceptAll = async () => {
    const newConsent: CookieConsent = {
      necessary: true,
      analytics: true,
      marketing: true,
      preferences: true,
      timestamp: new Date(),
      version: cookieConsentUtils.CONSENT_VERSION,
    };

    await saveConsent(newConsent);
  };

  const handleAcceptNecessary = async () => {
    const newConsent: CookieConsent = {
      necessary: true,
      analytics: false,
      marketing: false,
      preferences: false,
      timestamp: new Date(),
      version: cookieConsentUtils.CONSENT_VERSION,
    };

    await saveConsent(newConsent);
  };

  const handleSavePreferences = async () => {
    await saveConsent({
      ...consent,
      timestamp: new Date(),
      version: cookieConsentUtils.CONSENT_VERSION,
    });
  };

  const saveConsent = async (newConsent: CookieConsent) => {
    setIsLoading(true);
    
    try {
      // Save to cookie
      cookieConsentUtils.saveConsentToCookie(newConsent);
      
      // Save to database if user is logged in
      if (user) {
        const gdprManager = new GDPRComplianceManager();
        await gdprManager.saveCookieConsent(user.id, newConsent);
      }
      
      // Notify parent component
      onConsentChange?.(newConsent);
      
      // Hide banner
      setShowBanner(false);
      
      // Reload page to apply consent settings
      window.location.reload();
    } catch (error) {
      console.error('Failed to save cookie consent:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const updateConsent = (key: keyof Omit<CookieConsent, 'timestamp' | 'version'>, value: boolean) => {
    setConsent(prev => ({ ...prev, [key]: value }));
  };

  if (!showBanner) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 100, opacity: 0 }}
        className="fixed bottom-0 left-0 right-0 z-50 p-4 bg-background/95 backdrop-blur-sm border-t"
      >
        <div className="max-w-6xl mx-auto">
          {!showDetails ? (
            // Simple banner
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
              <div className="flex-1">
                <p className="text-sm text-muted-foreground">
                  {t('cookies.banner.message')}
                  <button
                    onClick={() => setShowDetails(true)}
                    className="ml-1 text-primary hover:underline"
                  >
                    {t('cookies.banner.learnMore')}
                  </button>
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleAcceptNecessary}
                  disabled={isLoading}
                >
                  {t('cookies.banner.acceptNecessary')}
                </Button>
                <Button
                  size="sm"
                  onClick={handleAcceptAll}
                  disabled={isLoading}
                >
                  {t('cookies.banner.acceptAll')}
                </Button>
              </div>
            </div>
          ) : (
            // Detailed preferences
            <Card className="w-full">
              <CardHeader>
                <CardTitle className="text-lg">
                  {t('cookies.preferences.title')}
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  {t('cookies.preferences.description')}
                </p>
              </CardHeader>
              
              <CardContent className="space-y-6">
                {/* Necessary Cookies */}
                <div className="space-y-2">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="necessary"
                      checked={consent.necessary}
                      disabled={true} // Always required
                    />
                    <Label htmlFor="necessary" className="font-medium">
                      {t('cookies.types.necessary.title')}
                      <span className="ml-2 text-xs bg-primary/10 text-primary px-2 py-1 rounded">
                        {t('cookies.required')}
                      </span>
                    </Label>
                  </div>
                  <p className="text-sm text-muted-foreground ml-6">
                    {t('cookies.types.necessary.description')}
                  </p>
                </div>

                {/* Analytics Cookies */}
                <div className="space-y-2">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="analytics"
                      checked={consent.analytics}
                      onCheckedChange={(checked) => updateConsent('analytics', checked as boolean)}
                    />
                    <Label htmlFor="analytics" className="font-medium">
                      {t('cookies.types.analytics.title')}
                    </Label>
                  </div>
                  <p className="text-sm text-muted-foreground ml-6">
                    {t('cookies.types.analytics.description')}
                  </p>
                </div>

                {/* Marketing Cookies */}
                <div className="space-y-2">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="marketing"
                      checked={consent.marketing}
                      onCheckedChange={(checked) => updateConsent('marketing', checked as boolean)}
                    />
                    <Label htmlFor="marketing" className="font-medium">
                      {t('cookies.types.marketing.title')}
                    </Label>
                  </div>
                  <p className="text-sm text-muted-foreground ml-6">
                    {t('cookies.types.marketing.description')}
                  </p>
                </div>

                {/* Preferences Cookies */}
                <div className="space-y-2">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="preferences"
                      checked={consent.preferences}
                      onCheckedChange={(checked) => updateConsent('preferences', checked as boolean)}
                    />
                    <Label htmlFor="preferences" className="font-medium">
                      {t('cookies.types.preferences.title')}
                    </Label>
                  </div>
                  <p className="text-sm text-muted-foreground ml-6">
                    {t('cookies.types.preferences.description')}
                  </p>
                </div>
              </CardContent>

              <CardFooter className="flex justify-between">
                <Button
                  variant="outline"
                  onClick={() => setShowDetails(false)}
                  disabled={isLoading}
                >
                  {t('common.back')}
                </Button>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={handleAcceptNecessary}
                    disabled={isLoading}
                  >
                    {t('cookies.banner.acceptNecessary')}
                  </Button>
                  <Button
                    onClick={handleSavePreferences}
                    disabled={isLoading}
                  >
                    {t('cookies.preferences.save')}
                  </Button>
                </div>
              </CardFooter>
            </Card>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

/**
 * Privacy Settings Component for user dashboard
 */
export function PrivacySettings() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [consent, setConsent] = useState<CookieConsent | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [exportRequested, setExportRequested] = useState(false);
  const [deletionRequested, setDeletionRequested] = useState(false);

  useEffect(() => {
    // Load current consent
    const currentConsent = cookieConsentUtils.getConsentFromCookie();
    setConsent(currentConsent);
  }, []);

  const handleUpdateConsent = async (newConsent: CookieConsent) => {
    setIsLoading(true);
    
    try {
      cookieConsentUtils.saveConsentToCookie(newConsent);
      
      if (user) {
        const gdprManager = new GDPRComplianceManager();
        await gdprManager.saveCookieConsent(user.id, newConsent);
      }
      
      setConsent(newConsent);
    } catch (error) {
      console.error('Failed to update consent:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDataExport = async () => {
    if (!user) return;
    
    setIsLoading(true);
    try {
      const gdprManager = new GDPRComplianceManager();
      await gdprManager.requestDataExport(user.id, user.email || '');
      setExportRequested(true);
    } catch (error) {
      console.error('Failed to request data export:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDataDeletion = async () => {
    if (!user) return;
    
    const confirmed = window.confirm(t('privacy.deletion.confirmMessage'));
    if (!confirmed) return;
    
    setIsLoading(true);
    try {
      const gdprManager = new GDPRComplianceManager();
      await gdprManager.requestDataDeletion(user.id, user.email || '');
      setDeletionRequested(true);
    } catch (error) {
      console.error('Failed to request data deletion:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (!consent) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('privacy.settings.title')}</CardTitle>
        <p className="text-sm text-muted-foreground">
          {t('privacy.settings.description')}
        </p>
      </CardHeader>
      
      <CardContent className="space-y-6">
        {/* Cookie Preferences */}
        <div>
          <h3 className="font-medium mb-4">{t('privacy.cookies.title')}</h3>
          <div className="space-y-4">
            {Object.entries(consent).map(([key, value]) => {
              if (key === 'timestamp' || key === 'version') return null;
              
              return (
                <div key={key} className="flex items-center justify-between">
                  <div>
                    <Label className="font-medium">
                      {t(`cookies.types.${key}.title`)}
                    </Label>
                    <p className="text-sm text-muted-foreground">
                      {t(`cookies.types.${key}.description`)}
                    </p>
                  </div>
                  <Checkbox
                    checked={value as boolean}
                    disabled={key === 'necessary' || isLoading}
                    onCheckedChange={(checked) => {
                      handleUpdateConsent({
                        ...consent,
                        [key]: checked,
                        timestamp: new Date(),
                      });
                    }}
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Data Rights */}
        <div>
          <h3 className="font-medium mb-4">{t('privacy.dataRights.title')}</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label className="font-medium">
                  {t('privacy.dataExport.title')}
                </Label>
                <p className="text-sm text-muted-foreground">
                  {t('privacy.dataExport.description')}
                </p>
              </div>
              <Button
                variant="outline"
                onClick={handleDataExport}
                disabled={isLoading || exportRequested}
              >
                {exportRequested ? t('privacy.dataExport.requested') : t('privacy.dataExport.request')}
              </Button>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <Label className="font-medium text-destructive">
                  {t('privacy.deletion.title')}
                </Label>
                <p className="text-sm text-muted-foreground">
                  {t('privacy.deletion.description')}
                </p>
              </div>
              <Button
                variant="destructive"
                onClick={handleDataDeletion}
                disabled={isLoading || deletionRequested}
              >
                {deletionRequested ? t('privacy.deletion.requested') : t('privacy.deletion.request')}
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
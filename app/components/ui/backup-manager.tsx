/**
 * Backup Manager Component
 * User interface for managing data backups and exports
 */

import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { Button } from './button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from './card';
import { Checkbox } from './checkbox';
import { Label } from './label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './select';
import { Progress } from './progress';
import { Badge } from './badge';
import { BackupSystem, type BackupConfig, type BackupMetadata } from '../../lib/backup-system';
import { useAuth } from '../../lib/auth-context';
import { Download, Trash2, RefreshCw, Archive, Shield, Clock } from 'lucide-react';

interface BackupManagerProps {
  onBackupComplete?: (backupId: string) => void;
}

export function BackupManager({ onBackupComplete }: BackupManagerProps) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [backups, setBackups] = useState<BackupMetadata[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isCreatingBackup, setIsCreatingBackup] = useState(false);
  const [backupProgress, setBackupProgress] = useState(0);
  const [config, setConfig] = useState<BackupConfig>({
    includeProjects: true,
    includeDocuments: true,
    includeCharacters: true,
    includeLocations: true,
    includeChatSessions: true,
    includeAuthorshipData: true,
    includeUserSettings: true,
    format: 'json',
    compression: true,
  });

  const backupSystem = new BackupSystem();

  useEffect(() => {
    if (user) {
      loadBackups();
    }
  }, [user]);

  const loadBackups = async () => {
    if (!user) return;

    setIsLoading(true);
    try {
      const backupList = await backupSystem.listBackups(user.id);
      setBackups(backupList);
    } catch (error) {
      console.error('Failed to load backups:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const createBackup = async () => {
    if (!user) return;

    setIsCreatingBackup(true);
    setBackupProgress(0);

    try {
      // Simulate progress updates
      const progressInterval = setInterval(() => {
        setBackupProgress(prev => Math.min(prev + 10, 90));
      }, 500);

      const backupId = await backupSystem.createBackup(user.id, config);
      
      clearInterval(progressInterval);
      setBackupProgress(100);

      // Reload backups list
      await loadBackups();
      
      onBackupComplete?.(backupId);
    } catch (error) {
      console.error('Failed to create backup:', error);
    } finally {
      setIsCreatingBackup(false);
      setBackupProgress(0);
    }
  };

  const downloadBackup = async (backupId: string) => {
    if (!user) return;

    try {
      const downloadUrl = await backupSystem.downloadBackup(backupId, user.id);
      
      // Create download link
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = `backup_${backupId}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error('Failed to download backup:', error);
    }
  };

  const deleteBackup = async (backupId: string) => {
    if (!confirm(t('backup.confirmDelete'))) return;

    try {
      // Implementation would delete the backup
      // await backupSystem.deleteBackup(backupId, user.id);
      await loadBackups();
    } catch (error) {
      console.error('Failed to delete backup:', error);
    }
  };

  const updateConfig = (key: keyof BackupConfig, value: any) => {
    setConfig(prev => ({ ...prev, [key]: value }));
  };

  const formatFileSize = (bytes: number): string => {
    const units = ['B', 'KB', 'MB', 'GB'];
    let size = bytes;
    let unitIndex = 0;

    while (size >= 1024 && unitIndex < units.length - 1) {
      size /= 1024;
      unitIndex++;
    }

    return `${size.toFixed(1)} ${units[unitIndex]}`;
  };

  const getStatusBadge = (status: BackupMetadata['status']) => {
    const variants = {
      creating: { variant: 'secondary' as const, icon: RefreshCw, text: t('backup.status.creating') },
      completed: { variant: 'default' as const, icon: Shield, text: t('backup.status.completed') },
      failed: { variant: 'destructive' as const, icon: Trash2, text: t('backup.status.failed') },
      expired: { variant: 'outline' as const, icon: Clock, text: t('backup.status.expired') },
    };

    const config = variants[status];
    const Icon = config.icon;

    return (
      <Badge variant={config.variant} className="flex items-center gap-1">
        <Icon className="w-3 h-3" />
        {config.text}
      </Badge>
    );
  };

  return (
    <div className="space-y-6">
      {/* Create Backup Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Archive className="w-5 h-5" />
            {t('backup.create.title')}
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            {t('backup.create.description')}
          </p>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Backup Configuration */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-4">
              <h4 className="font-medium">{t('backup.config.dataTypes')}</h4>
              
              <div className="space-y-3">
                {[
                  { key: 'includeProjects', label: t('backup.config.projects') },
                  { key: 'includeDocuments', label: t('backup.config.documents') },
                  { key: 'includeCharacters', label: t('backup.config.characters') },
                  { key: 'includeLocations', label: t('backup.config.locations') },
                  { key: 'includeChatSessions', label: t('backup.config.chatSessions') },
                  { key: 'includeAuthorshipData', label: t('backup.config.authorshipData') },
                  { key: 'includeUserSettings', label: t('backup.config.userSettings') },
                ].map(({ key, label }) => (
                  <div key={key} className="flex items-center space-x-2">
                    <Checkbox
                      id={key}
                      checked={config[key as keyof BackupConfig] as boolean}
                      onCheckedChange={(checked) => updateConfig(key as keyof BackupConfig, checked)}
                    />
                    <Label htmlFor={key}>{label}</Label>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <h4 className="font-medium">{t('backup.config.options')}</h4>
              
              <div className="space-y-3">
                <div>
                  <Label htmlFor="format">{t('backup.config.format')}</Label>
                  <Select
                    value={config.format}
                    onValueChange={(value) => updateConfig('format', value)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="json">JSON</SelectItem>
                      <SelectItem value="csv">CSV</SelectItem>
                      <SelectItem value="sql">SQL</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="compression"
                    checked={config.compression}
                    onCheckedChange={(checked) => updateConfig('compression', checked)}
                  />
                  <Label htmlFor="compression">{t('backup.config.compression')}</Label>
                </div>
              </div>
            </div>
          </div>

          {/* Progress Bar */}
          {isCreatingBackup && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>{t('backup.creating')}</span>
                <span>{backupProgress}%</span>
              </div>
              <Progress value={backupProgress} className="w-full" />
            </div>
          )}
        </CardContent>

        <CardFooter>
          <Button
            onClick={createBackup}
            disabled={isCreatingBackup}
            className="w-full"
          >
            {isCreatingBackup ? (
              <>
                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                {t('backup.creating')}
              </>
            ) : (
              <>
                <Archive className="w-4 h-4 mr-2" />
                {t('backup.create.button')}
              </>
            )}
          </Button>
        </CardFooter>
      </Card>

      {/* Existing Backups */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle>{t('backup.existing.title')}</CardTitle>
            <Button variant="outline" size="sm" onClick={loadBackups} disabled={isLoading}>
              <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
              {t('common.refresh')}
            </Button>
          </div>
        </CardHeader>

        <CardContent>
          {backups.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Archive className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>{t('backup.existing.empty')}</p>
            </div>
          ) : (
            <div className="space-y-4">
              {backups.map((backup) => (
                <motion.div
                  key={backup.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-center justify-between p-4 border rounded-lg"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h4 className="font-medium">
                        {t('backup.item.title', { date: backup.createdAt.toLocaleDateString() })}
                      </h4>
                      {getStatusBadge(backup.status)}
                    </div>
                    
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <span>{formatFileSize(backup.size)}</span>
                      <span>{backup.format.toUpperCase()}</span>
                      <span>{t('backup.item.created', { time: backup.createdAt.toLocaleTimeString() })}</span>
                      {backup.expiresAt && (
                        <span>{t('backup.item.expires', { date: backup.expiresAt.toLocaleDateString() })}</span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {backup.status === 'completed' && backup.downloadUrl && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => downloadBackup(backup.id)}
                      >
                        <Download className="w-4 h-4 mr-2" />
                        {t('backup.download')}
                      </Button>
                    )}
                    
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => deleteBackup(backup.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

/**
 * Quick Export Component for GDPR compliance
 */
export function QuickExport() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [isExporting, setIsExporting] = useState(false);

  const backupSystem = new BackupSystem();

  const exportData = async () => {
    if (!user) return;

    setIsExporting(true);
    try {
      const backupId = await backupSystem.exportUserData(user.id);
      
      // Show success message or redirect to download
      console.log('Export completed:', backupId);
    } catch (error) {
      console.error('Export failed:', error);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('privacy.dataExport.title')}</CardTitle>
        <p className="text-sm text-muted-foreground">
          {t('privacy.dataExport.description')}
        </p>
      </CardHeader>
      
      <CardFooter>
        <Button onClick={exportData} disabled={isExporting} className="w-full">
          {isExporting ? (
            <>
              <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
              {t('privacy.dataExport.exporting')}
            </>
          ) : (
            <>
              <Download className="w-4 h-4 mr-2" />
              {t('privacy.dataExport.request')}
            </>
          )}
        </Button>
      </CardFooter>
    </Card>
  );
}
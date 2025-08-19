import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '~/lib/utils';
import { documentExporter, type ExportOptions } from '~/lib/document-exporter';

interface ExportDialogProps {
  documentId: string;
  documentTitle: string;
  isOpen: boolean;
  onClose: () => void;
}

export function ExportDialog({
  documentId,
  documentTitle,
  isOpen,
  onClose
}: ExportDialogProps) {
  const { t } = useTranslation();
  const [isExporting, setIsExporting] = useState(false);
  const [exportOptions, setExportOptions] = useState<ExportOptions>({
    format: 'html',
    includeAuthorship: true,
    includeMetadata: true,
    authorshipDisplay: 'inline',
    publishingMode: false,
    includeReport: false
  });

  const handleExport = async () => {
    setIsExporting(true);
    
    try {
      const result = await documentExporter.exportDocument(documentId, exportOptions);
      documentExporter.downloadFile(result);
      onClose();
    } catch (error) {
      console.error('Export failed:', error);
      // TODO: Show error toast
    } finally {
      setIsExporting(false);
    }
  };

  const updateOption = <K extends keyof ExportOptions>(
    key: K,
    value: ExportOptions[K]
  ) => {
    setExportOptions(prev => ({ ...prev, [key]: value }));
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          className="bg-gray-900 border border-gray-700 rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-700">
            <div>
              <h2 className="text-xl font-semibold text-white">
                Export Document
              </h2>
              <p className="text-sm text-gray-400 mt-1">
                {documentTitle}
              </p>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-white transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Content */}
          <div className="p-6 space-y-6 max-h-[calc(90vh-180px)] overflow-y-auto">
            {/* Format Selection */}
            <div>
              <label className="block text-sm font-medium text-white mb-3">
                Export Format
              </label>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { value: 'html', label: 'HTML', description: 'Web page with styling' },
                  { value: 'markdown', label: 'Markdown', description: 'Plain text with formatting' },
                  { value: 'text', label: 'Plain Text', description: 'Simple text file' },
                  { value: 'json', label: 'JSON', description: 'Structured data format' }
                ].map((format) => (
                  <button
                    key={format.value}
                    onClick={() => updateOption('format', format.value as any)}
                    className={cn(
                      'p-4 rounded-lg border text-left transition-colors',
                      exportOptions.format === format.value
                        ? 'border-purple-500 bg-purple-500 bg-opacity-10 text-white'
                        : 'border-gray-600 bg-gray-800 text-gray-300 hover:border-gray-500'
                    )}
                  >
                    <div className="font-medium">{format.label}</div>
                    <div className="text-xs text-gray-400 mt-1">{format.description}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Authorship Options */}
            <div>
              <label className="block text-sm font-medium text-white mb-3">
                Authorship Tracking
              </label>
              <div className="space-y-3">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={exportOptions.includeAuthorship}
                    onChange={(e) => updateOption('includeAuthorship', e.target.checked)}
                    className="rounded border-gray-600 bg-gray-700 text-purple-600 focus:ring-purple-500 focus:ring-offset-gray-900"
                  />
                  <span className="ml-3 text-sm text-gray-300">
                    Include authorship information
                  </span>
                </label>

                {exportOptions.includeAuthorship && (
                  <div className="ml-6 space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-400 mb-2">
                        Display Style
                      </label>
                      <select
                        value={exportOptions.authorshipDisplay}
                        onChange={(e) => updateOption('authorshipDisplay', e.target.value as any)}
                        className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white text-sm focus:ring-purple-500 focus:border-purple-500"
                      >
                        <option value="inline">Inline indicators</option>
                        <option value="sidebar">Sidebar summary</option>
                        <option value="none">Metadata only</option>
                      </select>
                    </div>

                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={exportOptions.publishingMode}
                        onChange={(e) => updateOption('publishingMode', e.target.checked)}
                        className="rounded border-gray-600 bg-gray-700 text-purple-600 focus:ring-purple-500 focus:ring-offset-gray-900"
                      />
                      <span className="ml-3 text-sm text-gray-300">
                        Publishing mode (hide AI indicators)
                      </span>
                    </label>

                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={exportOptions.includeReport}
                        onChange={(e) => updateOption('includeReport', e.target.checked)}
                        className="rounded border-gray-600 bg-gray-700 text-purple-600 focus:ring-purple-500 focus:ring-offset-gray-900"
                      />
                      <span className="ml-3 text-sm text-gray-300">
                        Attach detailed authorship report
                      </span>
                    </label>
                  </div>
                )}
              </div>
            </div>

            {/* Metadata Options */}
            <div>
              <label className="block text-sm font-medium text-white mb-3">
                Document Information
              </label>
              <div className="space-y-3">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={exportOptions.includeMetadata}
                    onChange={(e) => updateOption('includeMetadata', e.target.checked)}
                    className="rounded border-gray-600 bg-gray-700 text-purple-600 focus:ring-purple-500 focus:ring-offset-gray-900"
                  />
                  <span className="ml-3 text-sm text-gray-300">
                    Include document metadata (title, date, word count)
                  </span>
                </label>
              </div>
            </div>

            {/* Custom CSS for HTML */}
            {exportOptions.format === 'html' && (
              <div>
                <label className="block text-sm font-medium text-white mb-3">
                  Custom Styling (Optional)
                </label>
                <textarea
                  value={exportOptions.customCSS || ''}
                  onChange={(e) => updateOption('customCSS', e.target.value)}
                  placeholder={t('editor.export.customCssPlaceholder')}
                  className="w-full h-24 px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white text-sm font-mono focus:ring-purple-500 focus:border-purple-500"
                />
                <p className="text-xs text-gray-400 mt-1">
                  Custom CSS will be added to the HTML export
                </p>
              </div>
            )}

            {/* Preview */}
            <div className="bg-gray-800 rounded-lg p-4">
              <h4 className="text-sm font-medium text-white mb-2">Export Preview</h4>
              <div className="text-xs text-gray-400 space-y-1">
                <div>Format: <span className="text-white">{exportOptions.format.toUpperCase()}</span></div>
                <div>Authorship: <span className="text-white">
                  {exportOptions.includeAuthorship 
                    ? exportOptions.publishingMode 
                      ? 'Metadata only (publishing mode)' 
                      : `Included (${exportOptions.authorshipDisplay})`
                    : 'Not included'
                  }
                </span></div>
                <div>Metadata: <span className="text-white">
                  {exportOptions.includeMetadata ? 'Included' : 'Not included'}
                </span></div>
                {exportOptions.includeReport && (
                  <div>Attachments: <span className="text-white">Authorship report + Legal declaration</span></div>
                )}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between p-6 border-t border-gray-700">
            <div className="text-xs text-gray-400">
              {exportOptions.includeAuthorship && !exportOptions.publishingMode && (
                <span>⚠️ AI indicators will be visible in the exported document</span>
              )}
            </div>
            <div className="flex gap-3">
              <button
                onClick={onClose}
                disabled={isExporting}
                className="px-4 py-2 text-gray-300 hover:text-white transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleExport}
                disabled={isExporting}
                className="px-6 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-md transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                {isExporting ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
                    Exporting...
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    Export Document
                  </>
                )}
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

// Quick export buttons component
export function QuickExportButtons({ 
  documentId, 
  documentTitle,
  className 
}: { 
  documentId: string;
  documentTitle: string;
  className?: string;
}) {
  const [isExporting, setIsExporting] = useState<string | null>(null);

  const quickExport = async (format: 'html' | 'markdown' | 'text', publishingMode = false) => {
    setIsExporting(format);
    
    try {
      const options: ExportOptions = {
        format,
        includeAuthorship: !publishingMode,
        includeMetadata: true,
        authorshipDisplay: 'inline',
        publishingMode,
        includeReport: false
      };
      
      const result = await documentExporter.exportDocument(documentId, options);
      documentExporter.downloadFile(result);
    } catch (error) {
      console.error('Quick export failed:', error);
    } finally {
      setIsExporting(null);
    }
  };

  return (
    <div className={cn('flex items-center gap-2', className)}>
      <button
        onClick={() => quickExport('html')}
        disabled={isExporting === 'html'}
        className="px-3 py-1.5 text-xs bg-gray-700 hover:bg-gray-600 text-gray-300 rounded transition-colors disabled:opacity-50 flex items-center gap-1"
      >
        {isExporting === 'html' ? (
          <div className="animate-spin rounded-full h-3 w-3 border-b border-gray-300" />
        ) : (
          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
          </svg>
        )}
        HTML
      </button>
      
      <button
        onClick={() => quickExport('markdown')}
        disabled={isExporting === 'markdown'}
        className="px-3 py-1.5 text-xs bg-gray-700 hover:bg-gray-600 text-gray-300 rounded transition-colors disabled:opacity-50 flex items-center gap-1"
      >
        {isExporting === 'markdown' ? (
          <div className="animate-spin rounded-full h-3 w-3 border-b border-gray-300" />
        ) : (
          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
          </svg>
        )}
        MD
      </button>
      
      <button
        onClick={() => quickExport('text', true)}
        disabled={isExporting === 'text'}
        className="px-3 py-1.5 text-xs bg-purple-600 hover:bg-purple-700 text-white rounded transition-colors disabled:opacity-50 flex items-center gap-1"
        title={t('editor.export.publishingModeTooltip')}
      >
        {isExporting === 'text' ? (
          <div className="animate-spin rounded-full h-3 w-3 border-b border-white" />
        ) : (
          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
          </svg>
        )}
        Publish
      </button>
    </div>
  );
}
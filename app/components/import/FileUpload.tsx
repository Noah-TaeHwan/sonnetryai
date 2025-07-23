import { useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { 
  Upload, 
  FileText, 
  AlertCircle,
  X
} from 'lucide-react';
import { Button } from '~/components/ui/button';

interface FileUploadProps {
  onFileSelect: (file: File) => void;
}

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_TYPES = {
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
  'text/plain': '.txt',
  'text/markdown': '.md',
};

export function FileUpload({ onFileSelect }: FileUploadProps) {
  const { t } = useTranslation();
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const formatFileSize = (bytes: number) => {
    const mb = bytes / (1024 * 1024);
    return `${mb.toFixed(1)} MB`;
  };

  const estimatePages = (file: File) => {
    // Rough estimation: ~250 words per page, ~5 characters per word
    const charactersPerPage = 250 * 5;
    const estimatedPages = Math.ceil(file.size / charactersPerPage);
    return estimatedPages;
  };

  const validateFile = (file: File): string | null => {
    if (file.size > MAX_FILE_SIZE) {
      return t('import.errors.fileTooLarge');
    }

    if (!Object.keys(ALLOWED_TYPES).includes(file.type)) {
      return t('import.errors.unsupportedFormat');
    }

    return null;
  };

  const handleFileSelect = useCallback((file: File) => {
    const validationError = validateFile(file);
    
    if (validationError) {
      setError(validationError);
      setSelectedFile(null);
      return;
    }

    setError(null);
    setSelectedFile(file);
  }, [t]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      handleFileSelect(files[0]);
    }
  }, [handleFileSelect]);

  const handleClick = () => {
    fileInputRef.current?.click();
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFileSelect(files[0]);
    }
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleStartAnalysis = () => {
    if (selectedFile) {
      onFileSelect(selectedFile);
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      <AnimatePresence mode="wait">
        {!selectedFile ? (
          <motion.div
            key="upload"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.3 }}
          >
            {/* Upload Zone */}
            <div
              onClick={handleClick}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`
                relative rounded-xl border-2 border-dashed transition-all duration-300 cursor-pointer
                ${isDragging 
                  ? 'border-purple-500 bg-purple-500/[0.05]' 
                  : 'border-white/[0.12] hover:border-white/[0.20] bg-white/[0.02] hover:bg-white/[0.05]'
                }
                ${error ? 'border-red-500/50' : ''}
              `}
            >
              <div className="p-12 text-center">
                <motion.div
                  animate={isDragging ? { scale: 1.1 } : { scale: 1 }}
                  transition={{ duration: 0.2 }}
                  className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-white/[0.05] mb-6"
                >
                  <FileText className="w-10 h-10 text-purple-400" />
                </motion.div>

                <h3 className="text-lg font-semibold text-white mb-2">
                  {t('import.upload.dragDropTitle')}
                </h3>
                <p className="text-gray-400 mb-4">
                  {t('import.upload.clickToSelect')}
                </p>

                <div className="flex items-center justify-center gap-4 text-sm text-gray-500">
                  <span>{t('import.upload.supportedFormats')}: {t('import.upload.supportedFormatsValue')}</span>
                  <span>•</span>
                  <span>{t('import.upload.maxSize')}: {t('import.upload.maxSizeValue')}</span>
                </div>

                {/* Hidden file input */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={Object.values(ALLOWED_TYPES).join(',')}
                  onChange={handleInputChange}
                  className="hidden"
                />
              </div>

              {/* Drag overlay */}
              {isDragging && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 rounded-xl bg-purple-500/10 backdrop-blur-sm flex items-center justify-center"
                >
                  <div className="text-center">
                    <Upload className="w-12 h-12 text-purple-400 mx-auto mb-2" />
                    <p className="text-white font-medium">{t('import.upload.dropHere')}</p>
                  </div>
                </motion.div>
              )}
            </div>

            {/* Error Message */}
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-4 p-4 rounded-lg bg-red-500/10 border border-red-500/20 flex items-start gap-3"
              >
                <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-red-400 font-medium">{error}</p>
                  <p className="text-red-400/70 text-sm mt-1">
                    {t('import.upload.tryAgain')}
                  </p>
                </div>
              </motion.div>
            )}

            {/* Tips */}
            <div className="mt-8 p-4 rounded-lg bg-white/[0.03] border border-white/[0.08]">
              <p className="text-sm text-gray-400">
                💡 {t('import.upload.tip')}
              </p>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="preview"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.3 }}
          >
            {/* File Preview */}
            <div className="rounded-xl border border-white/[0.12] bg-white/[0.03] p-6">
              <div className="flex items-start justify-between mb-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-lg bg-purple-500/10 flex items-center justify-center">
                    <FileText className="w-6 h-6 text-purple-400" />
                  </div>
                  <div>
                    <h4 className="text-lg font-semibold text-white">
                      {selectedFile.name}
                    </h4>
                    <p className="text-sm text-gray-400">
                      {formatFileSize(selectedFile.size)} • {t('import.upload.estimatedPages', { count: estimatePages(selectedFile) })}
                    </p>
                  </div>
                </div>
                
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleRemoveFile}
                  className="text-gray-400 hover:text-white hover:bg-white/10"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-400">{t('import.upload.fileType')}</span>
                  <span className="text-white">{ALLOWED_TYPES[selectedFile.type as keyof typeof ALLOWED_TYPES]}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-400">{t('import.upload.lastModified')}</span>
                  <span className="text-white">
                    {new Date(selectedFile.lastModified).toLocaleDateString()}
                  </span>
                </div>
              </div>

              <div className="mt-6 flex gap-3">
                <Button
                  variant="outline"
                  onClick={handleRemoveFile}
                  className="flex-1 border-gray-500 text-white hover:text-white bg-gray-900 hover:bg-white/10 hover:border-gray-400"
                >
                  {t('import.upload.changeFile')}
                </Button>
                <Button
                  onClick={handleStartAnalysis}
                  className="flex-1 btn-premium text-white"
                >
                  {t('import.upload.startAnalysis')} →
                </Button>
              </div>
            </div>

            {/* Ready Message */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="mt-6 text-center"
            >
              <p className="text-gray-400">
                ✨ {t('import.upload.readyToAnalyze')}
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
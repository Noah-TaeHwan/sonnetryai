import type { Route } from "./+types/import";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { 
  ArrowLeft,
  X,
  FileText
} from "lucide-react";
import { Button } from "~/components/ui/button";
import { LanguageSelector } from "~/components/ui/language-selector";
import { StepIndicator } from "~/components/import/StepIndicator";
import { FileUpload } from "~/components/import/FileUpload";
import { AnalysisProgress } from "~/components/import/AnalysisProgress";
import { ReviewTabs } from "~/components/import/ReviewTabs";
import { ImportSuccess } from "~/components/import/ImportSuccess";
import "~/lib/i18n";

export function meta({}: Route.MetaArgs): Route.Meta {
  return [
    { title: "Smart Import - SonnetryAI" },
    { name: "description", content: "Import your manuscript with AI-powered analysis" },
  ];
}

export default function ImportPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [importData, setImportData] = useState({
    file: null as File | null,
    uploadResult: null as any,
    analysisResult: null,
    editedData: null,
  });

  const totalSteps = 4;

  const handleStepChange = (newStep: number) => {
    if (newStep >= 1 && newStep <= totalSteps) {
      setCurrentStep(newStep);
    }
  };

  const handleFileSelect = (file: File) => {
    setImportData({ ...importData, file });
    // Don't auto-advance to step 2 until upload is complete
  };

  const handleUploadComplete = (result: any) => {
    if (result.success) {
      // Store upload result and advance to analysis step
      setImportData(prev => ({ ...prev, uploadResult: result }));
      handleStepChange(2);
    }
  };

  const handleAnalysisComplete = (result: any) => {
    setImportData({ ...importData, analysisResult: result });
    handleStepChange(3);
  };

  const handleReviewComplete = (editedData: any) => {
    setImportData({ ...importData, editedData });
    handleStepChange(4);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-gray-950 to-slate-900">
      {/* Header */}
      <header className="border-b border-white/[0.08] bg-gray-950/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="mx-auto max-w-5xl px-6 lg:px-8">
          <div className="grid grid-cols-3 items-center py-4">
            {/* Left: Back button */}
            <div className="flex justify-start">
              <Button
                variant="ghost"
                onClick={() => navigate('/dashboard')}
                className="text-gray-300 hover:text-white hover:bg-white/10"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                {t('import.backToDashboard')}
              </Button>
            </div>

            {/* Center: Title */}
            <div className="flex justify-center">
              <h1 className="text-lg font-semibold text-white">
                {t('import.title')}
              </h1>
            </div>

            {/* Right: Close button */}
            <div className="flex justify-end">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/dashboard')}
                className="text-gray-300 hover:text-white hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-5xl px-6 lg:px-8 py-8">
        {/* Step Indicator */}
        <div className="mb-12">
          <StepIndicator 
            currentStep={currentStep} 
            totalSteps={totalSteps}
          />
        </div>

        {/* Step Content */}
        <AnimatePresence mode="wait">
          {currentStep === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -50 }}
              transition={{ duration: 0.3 }}
            >
              <FileUploadStep 
                onFileSelect={handleFileSelect} 
                onUploadComplete={handleUploadComplete}
              />
            </motion.div>
          )}

          {currentStep === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -50 }}
              transition={{ duration: 0.3 }}
            >
              <AnalysisStep 
                file={importData.file!}
                uploadResult={importData.uploadResult}
                onComplete={handleAnalysisComplete}
              />
            </motion.div>
          )}

          {currentStep === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -50 }}
              transition={{ duration: 0.3 }}
            >
              <ReviewStep 
                analysisResult={importData.analysisResult}
                onComplete={handleReviewComplete}
                onBack={() => handleStepChange(2)}
              />
            </motion.div>
          )}

          {currentStep === 4 && (
            <motion.div
              key="step4"
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -50 }}
              transition={{ duration: 0.3 }}
            >
              <CompleteStep 
                importData={importData}
                onNavigateToProject={() => navigate('/dashboard')}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

// Step Components
function FileUploadStep({ onFileSelect, onUploadComplete }: { 
  onFileSelect: (file: File) => void;
  onUploadComplete?: (result: any) => void;
}) {
  const { t } = useTranslation();
  return (
    <div>
      <FileUpload 
        onFileSelect={onFileSelect} 
        onUploadComplete={onUploadComplete}
      />
    </div>
  );
}

function AnalysisStep({ file, uploadResult, onComplete }: { 
  file: File; 
  uploadResult: any;
  onComplete: (result: any) => void;
}) {
  const { t } = useTranslation();
  return (
    <div>
      <AnalysisProgress 
        file={file} 
        uploadResult={uploadResult}
        onComplete={onComplete} 
      />
    </div>
  );
}

function ReviewStep({ analysisResult, onComplete, onBack }: { 
  analysisResult: any; 
  onComplete: (editedData: any) => void;
  onBack: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div>
      <ReviewTabs 
        analysisResult={analysisResult}
        onComplete={onComplete}
        onBack={onBack}
      />
    </div>
  );
}

function CompleteStep({ importData, onNavigateToProject }: { 
  importData: any; 
  onNavigateToProject: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div>
      <ImportSuccess 
        importData={importData}
        onNavigateToProject={onNavigateToProject}
      />
    </div>
  );
}
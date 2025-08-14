import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '~/lib/utils';
import { authorshipAnalyzer, type AuthorshipAnalysis, type AuthorshipReport } from '~/lib/authorship-analyzer';

interface AuthorshipReportProps {
  documentId: string;
  documentTitle: string;
  isOpen: boolean;
  onClose: () => void;
}

export function AuthorshipReport({
  documentId,
  documentTitle,
  isOpen,
  onClose
}: AuthorshipReportProps) {
  const { t } = useTranslation();
  const [analysis, setAnalysis] = useState<AuthorshipAnalysis | null>(null);
  const [report, setReport] = useState<AuthorshipReport | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'summary' | 'breakdown' | 'timeline' | 'legal'>('summary');

  // Load analysis when modal opens
  useEffect(() => {
    if (isOpen && documentId) {
      loadAnalysis();
    }
  }, [isOpen, documentId]);

  const loadAnalysis = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const analysisResult = await authorshipAnalyzer.analyzeDocument(documentId);
      const reportResult = await authorshipAnalyzer.generateReport(documentId);
      
      setAnalysis(analysisResult);
      setReport(reportResult);
    } catch (err) {
      console.error('Failed to generate authorship report:', err);
      setError(err instanceof Error ? err.message : 'Failed to generate report');
    } finally {
      setIsLoading(false);
    }
  };

  const downloadReport = (format: 'json' | 'txt') => {
    if (!report) return;

    let content: string;
    let filename: string;
    let mimeType: string;

    if (format === 'json') {
      content = authorshipAnalyzer.exportToJSON(report);
      filename = `authorship-report-${documentId}.json`;
      mimeType = 'application/json';
    } else {
      content = authorshipAnalyzer.generateLegalDocumentation(analysis!);
      filename = `authorship-declaration-${documentId}.txt`;
      mimeType = 'text/plain';
    }

    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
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
          className="bg-gray-900 border border-gray-700 rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-700">
            <div>
              <h2 className="text-xl font-semibold text-white">
                {t('authorship.report.title', { documentTitle })}
              </h2>
              <p className="text-sm text-gray-400 mt-1">
                {analysis && t('authorship.report.generatedOn', { 
                  date: analysis.generatedAt.toLocaleDateString() 
                })}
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
          <div className="flex h-[calc(90vh-120px)]">
            {/* Sidebar */}
            <div className="w-48 bg-gray-800 border-r border-gray-700 p-4">
              <nav className="space-y-2">
                {[
                  { id: 'summary', label: t('authorship.report.summary'), icon: '📊' },
                  { id: 'breakdown', label: t('authorship.report.breakdown'), icon: '📈' },
                  { id: 'timeline', label: t('authorship.report.timeline'), icon: '⏱️' },
                  { id: 'legal', label: t('authorship.report.legal'), icon: '⚖️' }
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={cn(
                      'w-full text-left px-3 py-2 rounded-md text-sm transition-colors',
                      activeTab === tab.id
                        ? 'bg-purple-600 text-white'
                        : 'text-gray-300 hover:bg-gray-700'
                    )}
                  >
                    <span className="mr-2">{tab.icon}</span>
                    {tab.label}
                  </button>
                ))}
              </nav>

              {/* Download Actions */}
              <div className="mt-6 pt-4 border-t border-gray-700">
                <h4 className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-2">
                  {t('authorship.exportReport')}
                </h4>
                <div className="space-y-2">
                  <button
                    onClick={() => downloadReport('json')}
                    disabled={!report}
                    className="w-full px-3 py-2 text-xs bg-gray-700 hover:bg-gray-600 text-gray-300 rounded transition-colors disabled:opacity-50"
                  >
                    JSON Report
                  </button>
                  <button
                    onClick={() => downloadReport('txt')}
                    disabled={!analysis}
                    className="w-full px-3 py-2 text-xs bg-gray-700 hover:bg-gray-600 text-gray-300 rounded transition-colors disabled:opacity-50"
                  >
                    Legal Declaration
                  </button>
                </div>
              </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 overflow-y-auto">
              {isLoading ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500 mx-auto mb-4" />
                    <p className="text-gray-400">Generating authorship report...</p>
                  </div>
                </div>
              ) : error ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <div className="text-red-400 text-4xl mb-4">⚠️</div>
                    <p className="text-red-400 mb-4">{error}</p>
                    <button
                      onClick={loadAnalysis}
                      className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded transition-colors"
                    >
                      Retry
                    </button>
                  </div>
                </div>
              ) : analysis ? (
                <div className="p-6">
                  {activeTab === 'summary' && <SummaryTab analysis={analysis} />}
                  {activeTab === 'breakdown' && <BreakdownTab analysis={analysis} />}
                  {activeTab === 'timeline' && <TimelineTab analysis={analysis} />}
                  {activeTab === 'legal' && <LegalTab analysis={analysis} />}
                </div>
              ) : null}
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

// Summary Tab Component
function SummaryTab({ analysis }: { analysis: AuthorshipAnalysis }) {
  const { t } = useTranslation();
  const { authorshipBreakdown } = analysis;

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium text-white mb-4">Document Overview</h3>
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-gray-800 rounded-lg p-4">
            <div className="text-2xl font-bold text-white">
              {analysis.totalWords.toLocaleString()}
            </div>
            <div className="text-sm text-gray-400">Total Words</div>
          </div>
          <div className="bg-gray-800 rounded-lg p-4">
            <div className="text-2xl font-bold text-white">
              {analysis.totalCharacters.toLocaleString()}
            </div>
            <div className="text-sm text-gray-400">Total Characters</div>
          </div>
        </div>
      </div>

      <div>
        <h3 className="text-lg font-medium text-white mb-4">Authorship Breakdown</h3>
        <div className="space-y-4">
          {/* Progress Bar */}
          <div className="h-8 bg-gray-700 rounded-lg overflow-hidden">
            <div className="h-full flex">
              <div 
                className="bg-gray-500 flex items-center justify-center text-xs font-medium text-white"
                style={{ width: `${authorshipBreakdown.human.percentage}%` }}
              >
                {authorshipBreakdown.human.percentage > 10 && `${authorshipBreakdown.human.percentage}%`}
              </div>
              <div 
                className="bg-purple-400 flex items-center justify-center text-xs font-medium text-white"
                style={{ width: `${authorshipBreakdown.aiAssisted.percentage}%` }}
              >
                {authorshipBreakdown.aiAssisted.percentage > 10 && `${authorshipBreakdown.aiAssisted.percentage}%`}
              </div>
              <div 
                className="bg-purple-600 flex items-center justify-center text-xs font-medium text-white"
                style={{ width: `${authorshipBreakdown.aiGenerated.percentage}%` }}
              >
                {authorshipBreakdown.aiGenerated.percentage > 10 && `${authorshipBreakdown.aiGenerated.percentage}%`}
              </div>
            </div>
          </div>

          {/* Legend */}
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center">
              <div className="w-4 h-4 bg-gray-500 rounded mx-auto mb-2" />
              <div className="text-sm font-medium text-white">
                {authorshipBreakdown.human.percentage}%
              </div>
              <div className="text-xs text-gray-400">Human-authored</div>
            </div>
            <div className="text-center">
              <div className="w-4 h-4 bg-purple-400 rounded mx-auto mb-2" />
              <div className="text-sm font-medium text-white">
                {authorshipBreakdown.aiAssisted.percentage}%
              </div>
              <div className="text-xs text-gray-400">AI-assisted</div>
            </div>
            <div className="text-center">
              <div className="w-4 h-4 bg-purple-600 rounded mx-auto mb-2" />
              <div className="text-sm font-medium text-white">
                {authorshipBreakdown.aiGenerated.percentage}%
              </div>
              <div className="text-xs text-gray-400">AI-generated</div>
            </div>
          </div>
        </div>
      </div>

      {/* Confidence Analysis */}
      {analysis.confidenceAnalysis.averageConfidence > 0 && (
        <div>
          <h3 className="text-lg font-medium text-white mb-4">AI Confidence Analysis</h3>
          <div className="bg-gray-800 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-400">Average Confidence</span>
              <span className="text-lg font-medium text-white">
                {Math.round(analysis.confidenceAnalysis.averageConfidence * 100)}%
              </span>
            </div>
            <div className="grid grid-cols-3 gap-4 mt-4">
              <div className="text-center">
                <div className="text-lg font-bold text-green-400">
                  {analysis.confidenceAnalysis.confidenceDistribution.high}
                </div>
                <div className="text-xs text-gray-400">High (80%+)</div>
              </div>
              <div className="text-center">
                <div className="text-lg font-bold text-yellow-400">
                  {analysis.confidenceAnalysis.confidenceDistribution.medium}
                </div>
                <div className="text-xs text-gray-400">Medium (60-79%)</div>
              </div>
              <div className="text-center">
                <div className="text-lg font-bold text-red-400">
                  {analysis.confidenceAnalysis.confidenceDistribution.low}
                </div>
                <div className="text-xs text-gray-400">Low (0-59%)</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Breakdown Tab Component
function BreakdownTab({ analysis }: { analysis: AuthorshipAnalysis }) {
  const { authorshipBreakdown } = analysis;

  return (
    <div className="space-y-6">
      <h3 className="text-lg font-medium text-white">Detailed Breakdown</h3>
      
      <div className="grid gap-6">
        {/* Human-authored */}
        <div className="bg-gray-800 rounded-lg p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-4 h-4 bg-gray-500 rounded" />
            <h4 className="text-lg font-medium text-white">Human-authored Content</h4>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <div className="text-2xl font-bold text-white">
                {authorshipBreakdown.human.percentage}%
              </div>
              <div className="text-sm text-gray-400">Percentage</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-white">
                {authorshipBreakdown.human.words.toLocaleString()}
              </div>
              <div className="text-sm text-gray-400">Words</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-white">
                {authorshipBreakdown.human.segments}
              </div>
              <div className="text-sm text-gray-400">Segments</div>
            </div>
          </div>
        </div>

        {/* AI-assisted */}
        <div className="bg-gray-800 rounded-lg p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-4 h-4 bg-purple-400 rounded" />
            <h4 className="text-lg font-medium text-white">AI-assisted Content</h4>
          </div>
          <div className="grid grid-cols-3 gap-4 mb-4">
            <div>
              <div className="text-2xl font-bold text-white">
                {authorshipBreakdown.aiAssisted.percentage}%
              </div>
              <div className="text-sm text-gray-400">Percentage</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-white">
                {authorshipBreakdown.aiAssisted.words.toLocaleString()}
              </div>
              <div className="text-sm text-gray-400">Words</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-white">
                {authorshipBreakdown.aiAssisted.segments}
              </div>
              <div className="text-sm text-gray-400">Segments</div>
            </div>
          </div>
          {Object.keys(authorshipBreakdown.aiAssisted.models).length > 0 && (
            <div>
              <h5 className="text-sm font-medium text-gray-300 mb-2">AI Models Used:</h5>
              <div className="space-y-1">
                {Object.entries(authorshipBreakdown.aiAssisted.models).map(([model, chars]) => (
                  <div key={model} className="flex justify-between text-sm">
                    <span className="text-gray-400">{model}</span>
                    <span className="text-gray-300">{chars.toLocaleString()} chars</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* AI-generated */}
        <div className="bg-gray-800 rounded-lg p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-4 h-4 bg-purple-600 rounded" />
            <h4 className="text-lg font-medium text-white">AI-generated Content</h4>
          </div>
          <div className="grid grid-cols-3 gap-4 mb-4">
            <div>
              <div className="text-2xl font-bold text-white">
                {authorshipBreakdown.aiGenerated.percentage}%
              </div>
              <div className="text-sm text-gray-400">Percentage</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-white">
                {authorshipBreakdown.aiGenerated.words.toLocaleString()}
              </div>
              <div className="text-sm text-gray-400">Words</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-white">
                {authorshipBreakdown.aiGenerated.segments}
              </div>
              <div className="text-sm text-gray-400">Segments</div>
            </div>
          </div>
          {Object.keys(authorshipBreakdown.aiGenerated.models).length > 0 && (
            <div>
              <h5 className="text-sm font-medium text-gray-300 mb-2">AI Models Used:</h5>
              <div className="space-y-1">
                {Object.entries(authorshipBreakdown.aiGenerated.models).map(([model, chars]) => (
                  <div key={model} className="flex justify-between text-sm">
                    <span className="text-gray-400">{model}</span>
                    <span className="text-gray-300">{chars.toLocaleString()} chars</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// Timeline Tab Component
function TimelineTab({ analysis }: { analysis: AuthorshipAnalysis }) {
  return (
    <div className="space-y-6">
      <h3 className="text-lg font-medium text-white">Writing Timeline</h3>
      
      {analysis.timelineAnalysis.length > 0 ? (
        <div className="space-y-4">
          {analysis.timelineAnalysis.slice(-20).map((entry, index) => (
            <div key={index} className="flex items-center gap-4 p-4 bg-gray-800 rounded-lg">
              <div className={cn(
                'w-3 h-3 rounded-full',
                entry.authorshipType === 'human' && 'bg-gray-500',
                entry.authorshipType === 'ai_assisted' && 'bg-purple-400',
                entry.authorshipType === 'ai_generated' && 'bg-purple-600'
              )} />
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-white">
                    {entry.authorshipType === 'human' && 'Human-authored'}
                    {entry.authorshipType === 'ai_assisted' && 'AI-assisted'}
                    {entry.authorshipType === 'ai_generated' && 'AI-generated'}
                  </span>
                  <span className="text-xs text-gray-400">
                    {entry.timestamp.toLocaleString()}
                  </span>
                </div>
                <div className="text-xs text-gray-400 mt-1">
                  {entry.words} words • 
                  Human: {entry.cumulativePercentages.human}% • 
                  AI-assisted: {entry.cumulativePercentages.aiAssisted}% • 
                  AI-generated: {entry.cumulativePercentages.aiGenerated}%
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-8 text-gray-400">
          No timeline data available
        </div>
      )}
    </div>
  );
}

// Legal Tab Component
function LegalTab({ analysis }: { analysis: AuthorshipAnalysis }) {
  const legalDoc = authorshipAnalyzer.generateLegalDocumentation(analysis);

  return (
    <div className="space-y-6">
      <h3 className="text-lg font-medium text-white">Legal Documentation</h3>
      
      <div className="bg-gray-800 rounded-lg p-6">
        <pre className="text-sm text-gray-300 whitespace-pre-wrap font-mono leading-relaxed">
          {legalDoc}
        </pre>
      </div>

      <div className="bg-yellow-900 bg-opacity-30 border border-yellow-600 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <div className="text-yellow-400 text-xl">⚠️</div>
          <div>
            <h4 className="text-yellow-400 font-medium mb-2">Legal Disclaimer</h4>
            <p className="text-yellow-200 text-sm">
              {analysis.generatedAt && `This report provides transparency about AI assistance in the creation of this document. All creative content remains the intellectual property of the author. This analysis is provided for informational purposes and should not be considered as legal advice regarding copyright or intellectual property rights.`}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
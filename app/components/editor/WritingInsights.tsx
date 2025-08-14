import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import {
  TrendingUp,
  TrendingDown,
  Clock,
  Target,
  Flame,
  Lightbulb,
  X,
  ChevronRight,
  BarChart3,
  Calendar,
  Zap
} from 'lucide-react';
import { Button } from '~/components/ui/button';
import { Badge } from '~/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '~/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '~/components/ui/tabs';
import type { WritingPattern, WritingInsight, DailyWritingStats } from '~/lib/user-activity-analyzer';
import { cn } from '~/lib/utils';

interface WritingInsightsProps {
  pattern: WritingPattern | null;
  insights: WritingInsight[];
  dailyStats: DailyWritingStats[];
  onClose: () => void;
}

export function WritingInsights({
  pattern,
  insights,
  dailyStats,
  onClose
}: WritingInsightsProps) {
  const { t } = useTranslation();
  const [selectedInsight, setSelectedInsight] = useState<WritingInsight | null>(null);

  const formatTime = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  const getInsightIcon = (type: WritingInsight['type']) => {
    switch (type) {
      case 'productivity':
        return <TrendingUp className="w-4 h-4" />;
      case 'pattern':
        return <BarChart3 className="w-4 h-4" />;
      case 'improvement':
        return <Zap className="w-4 h-4" />;
      case 'streak':
        return <Flame className="w-4 h-4" />;
      case 'milestone':
        return <Target className="w-4 h-4" />;
      default:
        return <Lightbulb className="w-4 h-4" />;
    }
  };

  const getPriorityColor = (priority: WritingInsight['priority']) => {
    switch (priority) {
      case 'high':
        return 'text-red-400 bg-red-400/10 border-red-400/20';
      case 'medium':
        return 'text-yellow-400 bg-yellow-400/10 border-yellow-400/20';
      case 'low':
        return 'text-green-400 bg-green-400/10 border-green-400/20';
      default:
        return 'text-gray-400 bg-gray-400/10 border-gray-400/20';
    }
  };

  const getImprovementTrendIcon = (trend: WritingPattern['improvementTrend']) => {
    switch (trend) {
      case 'improving':
        return <TrendingUp className="w-4 h-4 text-green-400" />;
      case 'declining':
        return <TrendingDown className="w-4 h-4 text-red-400" />;
      default:
        return <TrendingUp className="w-4 h-4 text-gray-400" />;
    }
  };

  const getPreferredHoursText = (hours: number[]): string => {
    if (hours.length === 0) return 'No data yet';
    
    const sortedHours = [...hours].sort((a, b) => a - b);
    const ranges: string[] = [];
    let start = sortedHours[0];
    let end = sortedHours[0];
    
    for (let i = 1; i < sortedHours.length; i++) {
      if (sortedHours[i] === end + 1) {
        end = sortedHours[i];
      } else {
        ranges.push(start === end ? `${start}:00` : `${start}:00-${end + 1}:00`);
        start = sortedHours[i];
        end = sortedHours[i];
      }
    }
    ranges.push(start === end ? `${start}:00` : `${start}:00-${end + 1}:00`);
    
    return ranges.join(', ');
  };

  // Calculate weekly totals
  const weeklyTotals = dailyStats.reduce((acc, day) => ({
    totalTime: acc.totalTime + day.totalTime,
    wordsWritten: acc.wordsWritten + day.wordsWritten,
    sessions: acc.sessions + day.sessions
  }), { totalTime: 0, wordsWritten: 0, sessions: 0 });

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-gray-900 border border-white/10 rounded-xl w-full max-w-4xl max-h-[90vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-500/20 rounded-lg flex items-center justify-center">
              <BarChart3 className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-white">
                Writing Analytics
              </h2>
              <p className="text-sm text-gray-400">
                Insights into your writing patterns and productivity
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="text-gray-400 hover:text-white p-2"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>

        <div className="p-6 overflow-y-auto max-h-[calc(90vh-80px)]">
          <Tabs defaultValue="overview" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="insights">Insights</TabsTrigger>
              <TabsTrigger value="trends">Trends</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="mt-6">
              {pattern && (
                <div className="space-y-6">
                  {/* Key Metrics */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <Card className="bg-gray-800/50 border-gray-700">
                      <CardContent className="p-4 text-center">
                        <div className="flex items-center justify-center mb-2">
                          <Zap className="w-5 h-5 text-yellow-400" />
                        </div>
                        <div className="text-2xl font-bold text-white mb-1">
                          {Math.round(pattern.averageWPM)}
                        </div>
                        <div className="text-xs text-gray-400">Average WPM</div>
                      </CardContent>
                    </Card>

                    <Card className="bg-gray-800/50 border-gray-700">
                      <CardContent className="p-4 text-center">
                        <div className="flex items-center justify-center mb-2">
                          <Clock className="w-5 h-5 text-blue-400" />
                        </div>
                        <div className="text-2xl font-bold text-white mb-1">
                          {formatTime(pattern.averageSessionDuration)}
                        </div>
                        <div className="text-xs text-gray-400">Avg Session</div>
                      </CardContent>
                    </Card>

                    <Card className="bg-gray-800/50 border-gray-700">
                      <CardContent className="p-4 text-center">
                        <div className="flex items-center justify-center mb-2">
                          <Flame className="w-5 h-5 text-orange-400" />
                        </div>
                        <div className="text-2xl font-bold text-white mb-1">
                          {pattern.writingStreak}
                        </div>
                        <div className="text-xs text-gray-400">Day Streak</div>
                      </CardContent>
                    </Card>

                    <Card className="bg-gray-800/50 border-gray-700">
                      <CardContent className="p-4 text-center">
                        <div className="flex items-center justify-center mb-2">
                          <Target className="w-5 h-5 text-green-400" />
                        </div>
                        <div className="text-2xl font-bold text-white mb-1">
                          {Math.round(pattern.consistencyScore)}%
                        </div>
                        <div className="text-xs text-gray-400">Consistency</div>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Writing Pattern Details */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <Card className="bg-gray-800/30 border-gray-700">
                      <CardHeader>
                        <CardTitle className="text-white flex items-center gap-2">
                          <Clock className="w-4 h-4" />
                          Writing Schedule
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div>
                          <div className="text-sm text-gray-400 mb-1">Peak Productivity Hour</div>
                          <div className="text-lg font-semibold text-white">
                            {pattern.peakProductivityHour}:00 - {pattern.peakProductivityHour + 1}:00
                          </div>
                        </div>
                        <div>
                          <div className="text-sm text-gray-400 mb-1">Preferred Writing Hours</div>
                          <div className="text-sm text-white">
                            {getPreferredHoursText(pattern.preferredWritingHours)}
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="bg-gray-800/30 border-gray-700">
                      <CardHeader>
                        <CardTitle className="text-white flex items-center gap-2">
                          <TrendingUp className="w-4 h-4" />
                          Progress Tracking
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div>
                          <div className="text-sm text-gray-400 mb-1">Improvement Trend</div>
                          <div className="flex items-center gap-2">
                            {getImprovementTrendIcon(pattern.improvementTrend)}
                            <span className="text-white capitalize">
                              {pattern.improvementTrend}
                            </span>
                          </div>
                        </div>
                        <div>
                          <div className="text-sm text-gray-400 mb-1">Total Writing Days</div>
                          <div className="text-lg font-semibold text-white">
                            {pattern.totalWritingDays} days
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Weekly Summary */}
                  <Card className="bg-gray-800/30 border-gray-700">
                    <CardHeader>
                      <CardTitle className="text-white flex items-center gap-2">
                        <Calendar className="w-4 h-4" />
                        This Week's Summary
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-3 gap-4">
                        <div className="text-center">
                          <div className="text-2xl font-bold text-purple-400 mb-1">
                            {formatTime(weeklyTotals.totalTime)}
                          </div>
                          <div className="text-xs text-gray-400">Total Time</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-green-400 mb-1">
                            {weeklyTotals.wordsWritten.toLocaleString()}
                          </div>
                          <div className="text-xs text-gray-400">Words Written</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-blue-400 mb-1">
                            {weeklyTotals.sessions}
                          </div>
                          <div className="text-xs text-gray-400">Sessions</div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )}
            </TabsContent>

            <TabsContent value="insights" className="mt-6">
              <div className="space-y-4">
                {insights.length === 0 ? (
                  <div className="text-center py-8">
                    <Lightbulb className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                    <p className="text-gray-400">No insights available yet.</p>
                    <p className="text-sm text-gray-500 mt-2">
                      Keep writing to generate personalized insights!
                    </p>
                  </div>
                ) : (
                  insights.map((insight, index) => (
                    <Card
                      key={index}
                      className={cn(
                        "bg-gray-800/30 border cursor-pointer transition-all hover:bg-gray-800/50",
                        getPriorityColor(insight.priority)
                      )}
                      onClick={() => setSelectedInsight(insight)}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between">
                          <div className="flex items-start gap-3 flex-1">
                            <div className="mt-1">
                              {getInsightIcon(insight.type)}
                            </div>
                            <div className="flex-1">
                              <h3 className="font-medium text-white mb-1">
                                {insight.title}
                              </h3>
                              <p className="text-sm text-gray-300 mb-2">
                                {insight.description}
                              </p>
                              {insight.actionable && (
                                <Badge variant="secondary" className="text-xs">
                                  Actionable
                                </Badge>
                              )}
                            </div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-gray-400 mt-1" />
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </TabsContent>

            <TabsContent value="trends" className="mt-6">
              <div className="space-y-6">
                <Card className="bg-gray-800/30 border-gray-700">
                  <CardHeader>
                    <CardTitle className="text-white">Daily Writing Activity</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {dailyStats.length === 0 ? (
                      <div className="text-center py-8">
                        <BarChart3 className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                        <p className="text-gray-400">No data available yet.</p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {/* Simple chart placeholder */}
                        <div className="h-32 bg-gray-800/50 rounded-lg flex items-center justify-center">
                          <div className="text-center">
                            <BarChart3 className="w-8 h-8 text-gray-600 mx-auto mb-2" />
                            <p className="text-sm text-gray-400">Chart visualization coming soon</p>
                          </div>
                        </div>
                        
                        {/* Recent days summary */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {dailyStats.slice(-7).map((day, index) => (
                            <div
                              key={day.date}
                              className="bg-gray-800/50 rounded-lg p-3"
                            >
                              <div className="flex justify-between items-center mb-2">
                                <span className="text-sm font-medium text-white">
                                  {new Date(day.date).toLocaleDateString()}
                                </span>
                                <span className="text-xs text-gray-400">
                                  {day.sessions} sessions
                                </span>
                              </div>
                              <div className="grid grid-cols-2 gap-2 text-xs">
                                <div>
                                  <span className="text-gray-400">Words: </span>
                                  <span className="text-white">{day.wordsWritten}</span>
                                </div>
                                <div>
                                  <span className="text-gray-400">Time: </span>
                                  <span className="text-white">{formatTime(day.totalTime)}</span>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </motion.div>

      {/* Insight Detail Modal */}
      <AnimatePresence>
        {selectedInsight && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-60 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setSelectedInsight(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-gray-900 border border-white/10 rounded-lg p-6 max-w-md mx-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start gap-3 mb-4">
                <div className="mt-1">
                  {getInsightIcon(selectedInsight.type)}
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-white mb-2">
                    {selectedInsight.title}
                  </h3>
                  <p className="text-gray-300 mb-4">
                    {selectedInsight.description}
                  </p>
                  
                  {selectedInsight.suggestion && (
                    <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-3 mb-4">
                      <h4 className="text-sm font-medium text-blue-400 mb-1">
                        Suggestion
                      </h4>
                      <p className="text-sm text-gray-300">
                        {selectedInsight.suggestion}
                      </p>
                    </div>
                  )}
                  
                  <div className="flex items-center justify-between">
                    <Badge
                      variant="secondary"
                      className={cn("text-xs", getPriorityColor(selectedInsight.priority))}
                    >
                      {selectedInsight.priority} priority
                    </Badge>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelectedInsight(null)}
                    >
                      Close
                    </Button>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
'use client';

import React, { useState, useEffect } from 'react';
import Card from '../ui/Card';
import Badge from '../ui/Badge';
import Loading from '../ui/Loading';
import Alert from '../ui/Alert';
import { api } from '../../lib/api';

interface PerformanceData {
  week: string;
  completions: number;
  avg_progress: number;
  time_spent_hours: number;
  completion_trend: 'improving' | 'declining' | 'stable' | 'new';
  progress_trend: 'improving' | 'declining' | 'stable' | 'new';
}

interface EngagementPattern {
  day: number;
  hour: number;
  activities: number;
  avg_duration_minutes: number;
}

interface Recommendation {
  type: string;
  priority: 'high' | 'medium' | 'low';
  title: string;
  description: string;
  action: string;
}

interface AnalyticsData {
  performance: {
    weeklyData: PerformanceData[];
    overallTrend: 'improving' | 'declining' | 'stable';
    insights: string[];
  };
  engagement: {
    peakDays: number[];
    peakHours: number[];
    dailyPatterns: EngagementPattern[];
    hourlyPatterns: EngagementPattern[];
    insights: string[];
  };
  recommendations: Recommendation[];
}

interface LearningAnalyticsProps {
  userId: string;
  timeframe?: string;
}

export const LearningAnalytics: React.FC<LearningAnalyticsProps> = ({ 
  userId, 
  timeframe = 'monthly' 
}) => {
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'performance' | 'engagement' | 'recommendations'>('performance');

  useEffect(() => {
    fetchAnalyticsData();
  }, [userId, timeframe]);

  const fetchAnalyticsData = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await api.get(`/progress/insights/${userId}?timeframe=${timeframe}`);
      if (response.data.success) {
        setAnalyticsData({
          performance: response.data.data.performance,
          engagement: response.data.data.engagement,
          recommendations: response.data.data.recommendations
        });
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load analytics data');
    } finally {
      setLoading(false);
    }
  };

  const getTrendColor = (trend: string): string => {
    switch (trend) {
      case 'improving': return 'text-green-600 bg-green-100';
      case 'declining': return 'text-red-600 bg-red-100';
      case 'stable': return 'text-blue-600 bg-blue-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getPriorityColor = (priority: string): string => {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'low': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getDayName = (dayIndex: number): string => {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return days[dayIndex] || 'Unknown';
  };

  const formatHour = (hour: number): string => {
    if (hour === 0) return '12 AM';
    if (hour < 12) return `${hour} AM`;
    if (hour === 12) return '12 PM';
    return `${hour - 12} PM`;
  };

  if (loading) {
    return (
      <Card className="p-6">
        <Loading />
        <div className="text-center text-gray-600 mt-4">Loading analytics...</div>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="p-6">
        <Alert type="error" title="Error Loading Analytics" message={error} />
      </Card>
    );
  }

  if (!analyticsData) {
    return (
      <Card className="p-6">
        <div className="text-center py-8 text-gray-500">
          <div className="text-4xl mb-2">📊</div>
          <p>No analytics data available</p>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Tab Navigation */}
      <Card className="p-4">
        <div className="flex space-x-4">
          {(['performance', 'engagement', 'recommendations'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                activeTab === tab
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>
      </Card>

      {/* Performance Analytics */}
      {activeTab === 'performance' && (
        <div className="space-y-6">
          <Card className="p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">Performance Trends</h3>
              <Badge 
                variant="secondary" 
                className={getTrendColor(analyticsData.performance.overallTrend)}
              >
                {analyticsData.performance.overallTrend}
              </Badge>
            </div>

            {/* Performance Insights */}
            {analyticsData.performance.insights.length > 0 && (
              <div className="mb-6 p-4 bg-blue-50 rounded-lg">
                <h4 className="font-medium text-blue-800 mb-2">Key Insights</h4>
                <ul className="space-y-1">
                  {analyticsData.performance.insights.map((insight, index) => (
                    <li key={index} className="text-sm text-blue-700">
                      • {insight}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Weekly Performance Data */}
            {analyticsData.performance.weeklyData.length > 0 && (
              <div className="space-y-4">
                <h4 className="font-medium">Weekly Performance</h4>
                <div className="space-y-3">
                  {analyticsData.performance.weeklyData.slice(-8).map((week, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex-1">
                        <p className="font-medium">
                          Week of {new Date(week.week).toLocaleDateString()}
                        </p>
                        <div className="flex items-center space-x-4 mt-1 text-sm text-gray-600">
                          <span>{week.completions} completions</span>
                          <span>{week.avg_progress}% avg progress</span>
                          <span>{week.time_spent_hours}h spent</span>
                        </div>
                      </div>
                      <div className="flex space-x-2">
                        <Badge 
                          variant="secondary" 
                          className={`text-xs ${getTrendColor(week.completion_trend)}`}
                        >
                          {week.completion_trend}
                        </Badge>
                        <Badge 
                          variant="secondary" 
                          className={`text-xs ${getTrendColor(week.progress_trend)}`}
                        >
                          Progress {week.progress_trend}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Engagement Analytics */}
      {activeTab === 'engagement' && (
        <div className="space-y-6">
          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4">Learning Patterns</h3>

            {/* Engagement Insights */}
            {analyticsData.engagement.insights.length > 0 && (
              <div className="mb-6 p-4 bg-green-50 rounded-lg">
                <h4 className="font-medium text-green-800 mb-2">Pattern Insights</h4>
                <ul className="space-y-1">
                  {analyticsData.engagement.insights.map((insight, index) => (
                    <li key={index} className="text-sm text-green-700">
                      • {insight}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Peak Learning Times */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-medium mb-3">Peak Learning Days</h4>
                <div className="space-y-2">
                  {analyticsData.engagement.peakDays.slice(0, 3).map((day, index) => (
                    <div key={index} className="flex items-center justify-between p-2 bg-blue-50 rounded">
                      <span className="font-medium">{getDayName(day)}</span>
                      <Badge variant="secondary" className="text-xs">
                        #{index + 1}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="font-medium mb-3">Peak Learning Hours</h4>
                <div className="space-y-2">
                  {analyticsData.engagement.peakHours.slice(0, 3).map((hour, index) => (
                    <div key={index} className="flex items-center justify-between p-2 bg-purple-50 rounded">
                      <span className="font-medium">{formatHour(hour)}</span>
                      <Badge variant="secondary" className="text-xs">
                        #{index + 1}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Daily Activity Patterns */}
            {analyticsData.engagement.dailyPatterns.length > 0 && (
              <div className="mt-6">
                <h4 className="font-medium mb-3">Daily Activity Breakdown</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {analyticsData.engagement.dailyPatterns.map((pattern, index) => (
                    <div key={index} className="p-3 bg-gray-50 rounded-lg">
                      <div className="flex justify-between items-center mb-1">
                        <span className="font-medium text-sm">{getDayName(pattern.day)}</span>
                        <span className="text-xs text-gray-600">{pattern.activities} activities</span>
                      </div>
                      <p className="text-xs text-gray-600">
                        Avg session: {pattern.avg_duration_minutes}min
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Recommendations */}
      {activeTab === 'recommendations' && (
        <div className="space-y-6">
          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4">Personalized Recommendations</h3>
            
            {analyticsData.recommendations.length > 0 ? (
              <div className="space-y-4">
                {analyticsData.recommendations.map((recommendation, index) => (
                  <div key={index} className="p-4 border border-gray-200 rounded-lg">
                    <div className="flex items-start justify-between mb-2">
                      <h4 className="font-medium">{recommendation.title}</h4>
                      <Badge 
                        variant="secondary" 
                        className={`text-xs ${getPriorityColor(recommendation.priority)}`}
                      >
                        {recommendation.priority} priority
                      </Badge>
                    </div>
                    <p className="text-sm text-gray-600 mb-3">
                      {recommendation.description}
                    </p>
                    <div className="flex items-center justify-between">
                      <Badge variant="secondary" className="text-xs">
                        {recommendation.type}
                      </Badge>
                      <button className="text-sm text-blue-600 hover:text-blue-800 font-medium">
                        {recommendation.action}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <div className="text-4xl mb-2">💡</div>
                <p>No recommendations available at this time</p>
                <p className="text-sm mt-1">Keep learning to get personalized suggestions!</p>
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
};
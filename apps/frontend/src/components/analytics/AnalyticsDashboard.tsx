'use client';

import React, { useState, useEffect } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  RadialLinearScale,
} from 'chart.js';
import { Line, Bar, Doughnut, Radar } from 'react-chartjs-2';
import Card from '../ui/Card';
import Badge from '../ui/Badge';
import Loading from '../ui/Loading';
import Alert from '../ui/Alert';
import Button from '../ui/Button';
import { api } from '../../lib/api';
import { format, parseISO, startOfWeek, endOfWeek } from 'date-fns';

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  RadialLinearScale
);

interface AnalyticsData {
  summary: {
    coursesEngaged: number;
    modulesCompleted: number;
    totalTimeSpent: number;
    activeDays: number;
    averageProgress: string;
    totalSkills: number;
    averageSkillLevel: string;
    advancedSkills: number;
    totalGoals: number;
    completedGoals: number;
    averageGoalProgress: string;
  };
  performance: {
    weeklyData: Array<{
      week: string;
      completions: number;
      avg_progress: number;
      time_spent_hours: number;
      completion_trend: string;
      progress_trend: string;
    }>;
    overallTrend: string;
    insights: string[];
  };
  engagement: {
    peakDays: number[];
    peakHours: number[];
    dailyPatterns: Array<{
      day: number;
      activities: number;
      avg_duration_minutes: number;
    }>;
    hourlyPatterns: Array<{
      hour: number;
      activities: number;
      avg_duration_minutes: number;
    }>;
    insights: string[];
  };
  skills: {
    totalSkills: number;
    skillsByLevel: {
      beginner: any[];
      intermediate: any[];
      advanced: any[];
    };
    averageLevel: string;
    recentlyImproved: any[];
    topSkills: any[];
    skillsNeedingAttention: any[];
  };
  goals: {
    totalGoals: number;
    goalsByStatus: {
      completed: any[];
      inProgress: any[];
      notStarted: any[];
      overdue: any[];
    };
    averageProgress: string;
    completionRate: string;
    upcomingDeadlines: any[];
  };
}

interface AnalyticsDashboardProps {
  userId: string;
  timeframe?: string;
  isAdmin?: boolean;
}

export const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({
  userId,
  timeframe = 'monthly',
  isAdmin = false
}) => {
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedTimeframe, setSelectedTimeframe] = useState(timeframe);
  const [activeView, setActiveView] = useState<'overview' | 'performance' | 'engagement' | 'skills' | 'goals'>('overview');
  const [exportLoading, setExportLoading] = useState(false);

  useEffect(() => {
    fetchAnalyticsData();
  }, [userId, selectedTimeframe]);

  const fetchAnalyticsData = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await api.get(`/progress/insights/${userId}?timeframe=${selectedTimeframe}`);
      if (response.data.success) {
        setAnalyticsData(response.data.data);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load analytics data');
    } finally {
      setLoading(false);
    }
  };

  const exportReport = async (format: 'pdf' | 'csv' | 'json') => {
    try {
      setExportLoading(true);
      
      // Handle blob download directly with fetch
      const token = localStorage.getItem('authToken');
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/api/analytics/export`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { Authorization: `Bearer ${token}` })
        },
        body: JSON.stringify({
          userId,
          timeframe: selectedTimeframe,
          format,
          includeCharts: true
        })
      });

      if (!response.ok) {
        throw new Error('Export failed');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `analytics-report-${userId}-${selectedTimeframe}.${format}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      setError('Failed to export report');
    } finally {
      setExportLoading(false);
    }
  };

  // Chart configurations
  const getPerformanceChartData = () => {
    if (!analyticsData?.performance.weeklyData) return null;

    const data = analyticsData.performance.weeklyData.slice(-8); // Last 8 weeks
    
    return {
      labels: data.map(d => format(parseISO(d.week), 'MMM dd')),
      datasets: [
        {
          label: 'Completions',
          data: data.map(d => d.completions),
          borderColor: 'rgb(59, 130, 246)',
          backgroundColor: 'rgba(59, 130, 246, 0.1)',
          yAxisID: 'y',
        },
        {
          label: 'Avg Progress (%)',
          data: data.map(d => d.avg_progress),
          borderColor: 'rgb(16, 185, 129)',
          backgroundColor: 'rgba(16, 185, 129, 0.1)',
          yAxisID: 'y1',
        },
        {
          label: 'Time Spent (hours)',
          data: data.map(d => d.time_spent_hours),
          borderColor: 'rgb(139, 92, 246)',
          backgroundColor: 'rgba(139, 92, 246, 0.1)',
          yAxisID: 'y2',
        }
      ]
    };
  };

  const getEngagementChartData = () => {
    if (!analyticsData?.engagement.dailyPatterns) return null;

    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const data = Array(7).fill(0);
    
    analyticsData.engagement.dailyPatterns.forEach(pattern => {
      data[pattern.day] = pattern.activities;
    });

    return {
      labels: dayNames,
      datasets: [
        {
          label: 'Learning Activities',
          data: data,
          backgroundColor: [
            'rgba(239, 68, 68, 0.8)',
            'rgba(245, 158, 11, 0.8)',
            'rgba(34, 197, 94, 0.8)',
            'rgba(59, 130, 246, 0.8)',
            'rgba(139, 92, 246, 0.8)',
            'rgba(236, 72, 153, 0.8)',
            'rgba(14, 165, 233, 0.8)',
          ],
          borderColor: [
            'rgba(239, 68, 68, 1)',
            'rgba(245, 158, 11, 1)',
            'rgba(34, 197, 94, 1)',
            'rgba(59, 130, 246, 1)',
            'rgba(139, 92, 246, 1)',
            'rgba(236, 72, 153, 1)',
            'rgba(14, 165, 233, 1)',
          ],
          borderWidth: 2,
        }
      ]
    };
  };

  const getSkillsRadarData = () => {
    if (!analyticsData?.skills.skillsByLevel) return null;

    const { beginner, intermediate, advanced } = analyticsData.skills.skillsByLevel;
    
    return {
      labels: ['Beginner Skills', 'Intermediate Skills', 'Advanced Skills', 'Recently Improved', 'Top Skills', 'Need Attention'],
      datasets: [
        {
          label: 'Skill Distribution',
          data: [
            beginner.length,
            intermediate.length,
            advanced.length,
            analyticsData.skills.recentlyImproved.length,
            analyticsData.skills.topSkills.length,
            analyticsData.skills.skillsNeedingAttention.length
          ],
          backgroundColor: 'rgba(59, 130, 246, 0.2)',
          borderColor: 'rgba(59, 130, 246, 1)',
          borderWidth: 2,
        }
      ]
    };
  };

  const getGoalsProgressData = () => {
    if (!analyticsData?.goals.goalsByStatus) return null;

    const { completed, inProgress, notStarted, overdue } = analyticsData.goals.goalsByStatus;
    
    return {
      labels: ['Completed', 'In Progress', 'Not Started', 'Overdue'],
      datasets: [
        {
          data: [completed.length, inProgress.length, notStarted.length, overdue.length],
          backgroundColor: [
            'rgba(34, 197, 94, 0.8)',
            'rgba(59, 130, 246, 0.8)',
            'rgba(156, 163, 175, 0.8)',
            'rgba(239, 68, 68, 0.8)',
          ],
          borderColor: [
            'rgba(34, 197, 94, 1)',
            'rgba(59, 130, 246, 1)',
            'rgba(156, 163, 175, 1)',
            'rgba(239, 68, 68, 1)',
          ],
          borderWidth: 2,
        }
      ]
    };
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top' as const,
      },
      title: {
        display: false,
      },
    },
  };

  const performanceChartOptions = {
    ...chartOptions,
    scales: {
      y: {
        type: 'linear' as const,
        display: true,
        position: 'left' as const,
        title: {
          display: true,
          text: 'Completions'
        }
      },
      y1: {
        type: 'linear' as const,
        display: true,
        position: 'right' as const,
        title: {
          display: true,
          text: 'Progress (%)'
        },
        grid: {
          drawOnChartArea: false,
        },
      },
      y2: {
        type: 'linear' as const,
        display: false,
        position: 'right' as const,
      },
    },
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Loading />
        <div className="text-center text-gray-600">Loading analytics dashboard...</div>
      </div>
    );
  }

  if (error) {
    return (
      <Alert type="error" title="Error Loading Analytics" message={error} />
    );
  }

  if (!analyticsData) {
    return (
      <Card className="p-8 text-center">
        <div className="text-4xl mb-4">📊</div>
        <h3 className="text-lg font-semibold mb-2">No Analytics Data Available</h3>
        <p className="text-gray-600">Start learning to see your analytics dashboard!</p>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Analytics Dashboard</h1>
          <p className="text-gray-600">Track your learning progress and insights</p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-3">
          {/* Timeframe Selector */}
          <select
            value={selectedTimeframe}
            onChange={(e) => setSelectedTimeframe(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
            <option value="quarterly">Quarterly</option>
            <option value="yearly">Yearly</option>
          </select>

          {/* Export Options */}
          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => exportReport('pdf')}
              disabled={exportLoading}
            >
              Export PDF
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => exportReport('csv')}
              disabled={exportLoading}
            >
              Export CSV
            </Button>
          </div>
        </div>
      </div>

      {/* View Navigation */}
      <Card className="p-4">
        <div className="flex flex-wrap gap-2">
          {(['overview', 'performance', 'engagement', 'skills', 'goals'] as const).map((view) => (
            <button
              key={view}
              onClick={() => setActiveView(view)}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                activeView === view
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {view.charAt(0).toUpperCase() + view.slice(1)}
            </button>
          ))}
        </div>
      </Card>

      {/* Overview Dashboard */}
      {activeView === 'overview' && (
        <div className="space-y-6">
          {/* Key Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Courses Engaged</p>
                  <p className="text-2xl font-bold text-blue-600">
                    {analyticsData.summary.coursesEngaged}
                  </p>
                </div>
                <div className="text-3xl">📚</div>
              </div>
            </Card>

            <Card className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Modules Completed</p>
                  <p className="text-2xl font-bold text-green-600">
                    {analyticsData.summary.modulesCompleted}
                  </p>
                </div>
                <div className="text-3xl">✅</div>
              </div>
            </Card>

            <Card className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Time Spent</p>
                  <p className="text-2xl font-bold text-purple-600">
                    {Math.round(analyticsData.summary.totalTimeSpent / 3600)}h
                  </p>
                </div>
                <div className="text-3xl">⏱️</div>
              </div>
            </Card>

            <Card className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Active Days</p>
                  <p className="text-2xl font-bold text-orange-600">
                    {analyticsData.summary.activeDays}
                  </p>
                </div>
                <div className="text-3xl">📅</div>
              </div>
            </Card>
          </div>

          {/* Quick Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="p-6">
              <h3 className="text-lg font-semibold mb-4">Performance Trend</h3>
              <div className="h-64">
                {getPerformanceChartData() && (
                  <Line data={getPerformanceChartData()!} options={performanceChartOptions} />
                )}
              </div>
            </Card>

            <Card className="p-6">
              <h3 className="text-lg font-semibold mb-4">Weekly Activity</h3>
              <div className="h-64">
                {getEngagementChartData() && (
                  <Bar data={getEngagementChartData()!} options={chartOptions} />
                )}
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* Performance View */}
      {activeView === 'performance' && (
        <div className="space-y-6">
          <Card className="p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">Performance Analytics</h3>
              <Badge variant={analyticsData.performance.overallTrend === 'improving' ? 'success' : 
                             analyticsData.performance.overallTrend === 'declining' ? 'danger' : 'secondary'}>
                {analyticsData.performance.overallTrend}
              </Badge>
            </div>
            
            <div className="h-80 mb-6">
              {getPerformanceChartData() && (
                <Line data={getPerformanceChartData()!} options={performanceChartOptions} />
              )}
            </div>

            {analyticsData.performance.insights.length > 0 && (
              <div className="p-4 bg-blue-50 rounded-lg">
                <h4 className="font-medium text-blue-800 mb-2">Performance Insights</h4>
                <ul className="space-y-1">
                  {analyticsData.performance.insights.map((insight, index) => (
                    <li key={index} className="text-sm text-blue-700">• {insight}</li>
                  ))}
                </ul>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Engagement View */}
      {activeView === 'engagement' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="p-6">
              <h3 className="text-lg font-semibold mb-4">Daily Activity Pattern</h3>
              <div className="h-64">
                {getEngagementChartData() && (
                  <Bar data={getEngagementChartData()!} options={chartOptions} />
                )}
              </div>
            </Card>

            <Card className="p-6">
              <h3 className="text-lg font-semibold mb-4">Peak Learning Times</h3>
              <div className="space-y-4">
                <div>
                  <h4 className="font-medium mb-2">Peak Days</h4>
                  <div className="flex flex-wrap gap-2">
                    {analyticsData.engagement.peakDays.slice(0, 3).map((day, index) => {
                      const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
                      return (
                        <Badge key={index} variant="primary">
                          {dayNames[day]}
                        </Badge>
                      );
                    })}
                  </div>
                </div>
                
                <div>
                  <h4 className="font-medium mb-2">Peak Hours</h4>
                  <div className="flex flex-wrap gap-2">
                    {analyticsData.engagement.peakHours.slice(0, 3).map((hour, index) => (
                      <Badge key={index} variant="secondary">
                        {hour === 0 ? '12 AM' : hour < 12 ? `${hour} AM` : hour === 12 ? '12 PM' : `${hour - 12} PM`}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* Skills View */}
      {activeView === 'skills' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="p-6">
              <h3 className="text-lg font-semibold mb-4">Skill Distribution</h3>
              <div className="h-64">
                {getSkillsRadarData() && (
                  <Radar data={getSkillsRadarData()!} options={chartOptions} />
                )}
              </div>
            </Card>

            <Card className="p-6">
              <h3 className="text-lg font-semibold mb-4">Skills Overview</h3>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Total Skills</span>
                  <Badge variant="primary">{analyticsData.skills.totalSkills}</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Average Level</span>
                  <Badge variant="secondary">{analyticsData.skills.averageLevel}/5</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Advanced Skills</span>
                  <Badge variant="success">{analyticsData.skills.skillsByLevel.advanced.length}</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Need Attention</span>
                  <Badge variant="warning">{analyticsData.skills.skillsNeedingAttention.length}</Badge>
                </div>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* Goals View */}
      {activeView === 'goals' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="p-6">
              <h3 className="text-lg font-semibold mb-4">Goals Progress</h3>
              <div className="h-64">
                {getGoalsProgressData() && (
                  <Doughnut data={getGoalsProgressData()!} options={chartOptions} />
                )}
              </div>
            </Card>

            <Card className="p-6">
              <h3 className="text-lg font-semibold mb-4">Goals Summary</h3>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Total Goals</span>
                  <Badge variant="primary">{analyticsData.goals.totalGoals}</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Completion Rate</span>
                  <Badge variant="success">{analyticsData.goals.completionRate}%</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Average Progress</span>
                  <Badge variant="secondary">{analyticsData.goals.averageProgress}%</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Overdue Goals</span>
                  <Badge variant="danger">{analyticsData.goals.goalsByStatus.overdue.length}</Badge>
                </div>
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
};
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
} from 'chart.js';
import { Line, Bar, Doughnut } from 'react-chartjs-2';
import Card from '../ui/Card';
import Badge from '../ui/Badge';
import Loading from '../ui/Loading';
import Alert from '../ui/Alert';
import Button from '../ui/Button';
import { api } from '../../lib/api';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

interface SystemMetrics {
  totalUsers: number;
  activeUsers: number;
  newUsersThisMonth: number;
  totalCourses: number;
  totalCompletions: number;
  averageCompletionRate: number;
  totalTimeSpent: number;
  systemUptime: number;
}

interface UserEngagement {
  dailyActiveUsers: Array<{
    date: string;
    count: number;
  }>;
  userRetention: {
    day1: number;
    day7: number;
    day30: number;
  };
  engagementByHour: Array<{
    hour: number;
    users: number;
  }>;
}

interface ContentAnalytics {
  popularCourses: Array<{
    id: string;
    title: string;
    enrollments: number;
    completionRate: number;
    averageRating: number;
  }>;
  contentUsage: Array<{
    type: string;
    count: number;
    totalTime: number;
  }>;
  skillDistribution: Array<{
    skill: string;
    userCount: number;
    averageLevel: number;
  }>;
}

interface PerformanceMetrics {
  systemPerformance: {
    averageResponseTime: number;
    errorRate: number;
    throughput: number;
  };
  userSatisfaction: {
    averageRating: number;
    npsScore: number;
    supportTickets: number;
  };
}

interface AdminAnalyticsData {
  systemMetrics: SystemMetrics;
  userEngagement: UserEngagement;
  contentAnalytics: ContentAnalytics;
  performanceMetrics: PerformanceMetrics;
}

interface AdminAnalyticsProps {
  timeframe?: string;
}

export const AdminAnalytics: React.FC<AdminAnalyticsProps> = ({
  timeframe = 'monthly'
}) => {
  const [analyticsData, setAnalyticsData] = useState<AdminAnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedTimeframe, setSelectedTimeframe] = useState(timeframe);
  const [activeView, setActiveView] = useState<'overview' | 'users' | 'content' | 'performance'>('overview');
  const [exportLoading, setExportLoading] = useState(false);

  useEffect(() => {
    fetchAdminAnalytics();
  }, [selectedTimeframe]);

  const fetchAdminAnalytics = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await api.get(`/analytics/admin?timeframe=${selectedTimeframe}`);
      if (response.data.success) {
        setAnalyticsData(response.data.data);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load admin analytics');
    } finally {
      setLoading(false);
    }
  };

  const exportSystemReport = async (format: 'pdf' | 'csv' | 'json') => {
    try {
      setExportLoading(true);
      
      // Handle blob download directly with fetch
      const token = localStorage.getItem('authToken');
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/api/analytics/admin/export`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { Authorization: `Bearer ${token}` })
        },
        body: JSON.stringify({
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
      link.setAttribute('download', `admin-analytics-${selectedTimeframe}.${format}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      setError('Failed to export system report');
    } finally {
      setExportLoading(false);
    }
  };

  // Chart configurations
  const getUserEngagementData = () => {
    if (!analyticsData?.userEngagement.dailyActiveUsers) return null;

    const data = analyticsData.userEngagement.dailyActiveUsers.slice(-30);
    
    return {
      labels: data.map(d => new Date(d.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })),
      datasets: [
        {
          label: 'Daily Active Users',
          data: data.map(d => d.count),
          borderColor: 'rgb(59, 130, 246)',
          backgroundColor: 'rgba(59, 130, 246, 0.1)',
          tension: 0.4,
        }
      ]
    };
  };

  const getContentUsageData = () => {
    if (!analyticsData?.contentAnalytics.contentUsage) return null;

    return {
      labels: analyticsData.contentAnalytics.contentUsage.map(c => c.type),
      datasets: [
        {
          label: 'Usage Count',
          data: analyticsData.contentAnalytics.contentUsage.map(c => c.count),
          backgroundColor: [
            'rgba(59, 130, 246, 0.8)',
            'rgba(16, 185, 129, 0.8)',
            'rgba(245, 158, 11, 0.8)',
            'rgba(239, 68, 68, 0.8)',
            'rgba(139, 92, 246, 0.8)',
          ],
          borderColor: [
            'rgba(59, 130, 246, 1)',
            'rgba(16, 185, 129, 1)',
            'rgba(245, 158, 11, 1)',
            'rgba(239, 68, 68, 1)',
            'rgba(139, 92, 246, 1)',
          ],
          borderWidth: 2,
        }
      ]
    };
  };

  const getHourlyEngagementData = () => {
    if (!analyticsData?.userEngagement.engagementByHour) return null;

    return {
      labels: analyticsData.userEngagement.engagementByHour.map(h => 
        h.hour === 0 ? '12 AM' : h.hour < 12 ? `${h.hour} AM` : h.hour === 12 ? '12 PM' : `${h.hour - 12} PM`
      ),
      datasets: [
        {
          label: 'Active Users',
          data: analyticsData.userEngagement.engagementByHour.map(h => h.users),
          backgroundColor: 'rgba(139, 92, 246, 0.8)',
          borderColor: 'rgba(139, 92, 246, 1)',
          borderWidth: 2,
        }
      ]
    };
  };

  const getSkillDistributionData = () => {
    if (!analyticsData?.contentAnalytics.skillDistribution) return null;

    const topSkills = analyticsData.contentAnalytics.skillDistribution.slice(0, 10);
    
    return {
      labels: topSkills.map(s => s.skill),
      datasets: [
        {
          data: topSkills.map(s => s.userCount),
          backgroundColor: [
            'rgba(59, 130, 246, 0.8)',
            'rgba(16, 185, 129, 0.8)',
            'rgba(245, 158, 11, 0.8)',
            'rgba(239, 68, 68, 0.8)',
            'rgba(139, 92, 246, 0.8)',
            'rgba(236, 72, 153, 0.8)',
            'rgba(14, 165, 233, 0.8)',
            'rgba(34, 197, 94, 0.8)',
            'rgba(251, 146, 60, 0.8)',
            'rgba(168, 85, 247, 0.8)',
          ],
          borderWidth: 2,
        }
      ]
    };
  };

  const formatNumber = (num: number): string => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  const formatTime = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    if (hours >= 24) {
      const days = Math.floor(hours / 24);
      return `${days}d ${hours % 24}h`;
    }
    return `${hours}h ${Math.floor((seconds % 3600) / 60)}m`;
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

  if (loading) {
    return (
      <div className="space-y-6">
        <Loading />
        <div className="text-center text-gray-600">Loading admin analytics...</div>
      </div>
    );
  }

  if (error) {
    return (
      <Alert type="error" title="Error Loading Admin Analytics" message={error} />
    );
  }

  if (!analyticsData) {
    return (
      <Card className="p-8 text-center">
        <div className="text-4xl mb-4">📊</div>
        <h3 className="text-lg font-semibold mb-2">No Analytics Data Available</h3>
        <p className="text-gray-600">System analytics will appear here once data is available.</p>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Admin Analytics Dashboard</h1>
          <p className="text-gray-600">System-wide analytics and insights</p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-3">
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

          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => exportSystemReport('pdf')}
              disabled={exportLoading}
            >
              Export PDF
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => exportSystemReport('csv')}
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
          {(['overview', 'users', 'content', 'performance'] as const).map((view) => (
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
          {/* System Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Users</p>
                  <p className="text-2xl font-bold text-blue-600">
                    {formatNumber(analyticsData.systemMetrics.totalUsers)}
                  </p>
                </div>
                <div className="text-3xl">👥</div>
              </div>
            </Card>

            <Card className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Active Users</p>
                  <p className="text-2xl font-bold text-green-600">
                    {formatNumber(analyticsData.systemMetrics.activeUsers)}
                  </p>
                </div>
                <div className="text-3xl">🟢</div>
              </div>
            </Card>

            <Card className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Courses</p>
                  <p className="text-2xl font-bold text-purple-600">
                    {formatNumber(analyticsData.systemMetrics.totalCourses)}
                  </p>
                </div>
                <div className="text-3xl">📚</div>
              </div>
            </Card>

            <Card className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Completion Rate</p>
                  <p className="text-2xl font-bold text-orange-600">
                    {analyticsData.systemMetrics.averageCompletionRate.toFixed(1)}%
                  </p>
                </div>
                <div className="text-3xl">✅</div>
              </div>
            </Card>
          </div>

          {/* Quick Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="p-6">
              <h3 className="text-lg font-semibold mb-4">Daily Active Users</h3>
              <div className="h-64">
                {getUserEngagementData() && (
                  <Line data={getUserEngagementData()!} options={chartOptions} />
                )}
              </div>
            </Card>

            <Card className="p-6">
              <h3 className="text-lg font-semibold mb-4">Content Usage</h3>
              <div className="h-64">
                {getContentUsageData() && (
                  <Bar data={getContentUsageData()!} options={chartOptions} />
                )}
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* Users View */}
      {activeView === 'users' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="p-6">
              <h3 className="text-lg font-semibold mb-4">User Engagement by Hour</h3>
              <div className="h-64">
                {getHourlyEngagementData() && (
                  <Bar data={getHourlyEngagementData()!} options={chartOptions} />
                )}
              </div>
            </Card>

            <Card className="p-6">
              <h3 className="text-lg font-semibold mb-4">User Retention</h3>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Day 1 Retention</span>
                  <Badge variant="success">
                    {analyticsData.userEngagement.userRetention.day1.toFixed(1)}%
                  </Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Day 7 Retention</span>
                  <Badge variant="warning">
                    {analyticsData.userEngagement.userRetention.day7.toFixed(1)}%
                  </Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Day 30 Retention</span>
                  <Badge variant="info">
                    {analyticsData.userEngagement.userRetention.day30.toFixed(1)}%
                  </Badge>
                </div>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* Content View */}
      {activeView === 'content' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="p-6">
              <h3 className="text-lg font-semibold mb-4">Popular Courses</h3>
              <div className="space-y-3">
                {analyticsData.contentAnalytics.popularCourses.slice(0, 5).map((course, index) => (
                  <div key={course.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex-1">
                      <h4 className="font-medium text-sm">{course.title}</h4>
                      <div className="flex items-center space-x-4 mt-1 text-xs text-gray-600">
                        <span>{course.enrollments} enrollments</span>
                        <span>{course.completionRate.toFixed(1)}% completion</span>
                        <span>⭐ {course.averageRating.toFixed(1)}</span>
                      </div>
                    </div>
                    <Badge variant="primary" size="sm">#{index + 1}</Badge>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-6">
              <h3 className="text-lg font-semibold mb-4">Skill Distribution</h3>
              <div className="h-64">
                {getSkillDistributionData() && (
                  <Doughnut data={getSkillDistributionData()!} options={chartOptions} />
                )}
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* Performance View */}
      {activeView === 'performance' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <Card className="p-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">
                  {analyticsData.performanceMetrics.systemPerformance.averageResponseTime}ms
                </div>
                <p className="text-sm text-gray-600">Avg Response Time</p>
              </div>
            </Card>

            <Card className="p-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-red-600">
                  {analyticsData.performanceMetrics.systemPerformance.errorRate.toFixed(2)}%
                </div>
                <p className="text-sm text-gray-600">Error Rate</p>
              </div>
            </Card>

            <Card className="p-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">
                  {analyticsData.performanceMetrics.userSatisfaction.npsScore}
                </div>
                <p className="text-sm text-gray-600">NPS Score</p>
              </div>
            </Card>
          </div>

          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4">System Health</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-medium mb-3">Performance Metrics</h4>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Uptime</span>
                    <Badge variant="success">{analyticsData.systemMetrics.systemUptime.toFixed(2)}%</Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Throughput</span>
                    <span className="text-sm font-medium">
                      {analyticsData.performanceMetrics.systemPerformance.throughput} req/min
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Total Time Spent</span>
                    <span className="text-sm font-medium">
                      {formatTime(analyticsData.systemMetrics.totalTimeSpent)}
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-medium mb-3">User Satisfaction</h4>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Average Rating</span>
                    <Badge variant="success">
                      ⭐ {analyticsData.performanceMetrics.userSatisfaction.averageRating.toFixed(1)}
                    </Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Support Tickets</span>
                    <span className="text-sm font-medium">
                      {analyticsData.performanceMetrics.userSatisfaction.supportTickets}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">New Users This Month</span>
                    <Badge variant="primary">
                      +{formatNumber(analyticsData.systemMetrics.newUsersThisMonth)}
                    </Badge>
                  </div>
                </div>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};
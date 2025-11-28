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
} from 'chart.js';
import { Line, Bar } from 'react-chartjs-2';
import Card from '../ui/Card';
import Badge from '../ui/Badge';
import Loading from '../ui/Loading';
import Alert from '../ui/Alert';
import { api } from '../../lib/api';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend
);

interface ComparisonData {
  user: {
    id: string;
    name: string;
    metrics: {
      coursesCompleted: number;
      skillsAcquired: number;
      timeSpent: number;
      averageProgress: number;
      goalsAchieved: number;
    };
    weeklyProgress: Array<{
      week: string;
      progress: number;
      timeSpent: number;
    }>;
  };
  peers: {
    averageMetrics: {
      coursesCompleted: number;
      skillsAcquired: number;
      timeSpent: number;
      averageProgress: number;
      goalsAchieved: number;
    };
    weeklyProgress: Array<{
      week: string;
      progress: number;
      timeSpent: number;
    }>;
    percentile: number;
  };
  cohort: {
    name: string;
    size: number;
    topPerformers: Array<{
      id: string;
      name: string;
      score: number;
    }>;
  };
  benchmarks: {
    industry: {
      coursesCompleted: number;
      skillsAcquired: number;
      timeSpent: number;
    };
    recommended: {
      coursesCompleted: number;
      skillsAcquired: number;
      timeSpent: number;
    };
  };
}

interface ComparativeAnalyticsProps {
  userId: string;
  timeframe?: string;
  cohortId?: string;
}

export const ComparativeAnalytics: React.FC<ComparativeAnalyticsProps> = ({
  userId,
  timeframe = 'monthly',
  cohortId
}) => {
  const [comparisonData, setComparisonData] = useState<ComparisonData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedMetric, setSelectedMetric] = useState<'progress' | 'timeSpent'>('progress');

  useEffect(() => {
    fetchComparisonData();
  }, [userId, timeframe, cohortId]);

  const fetchComparisonData = async () => {
    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams({
        timeframe,
        ...(cohortId && { cohortId })
      });

      const response = await api.get(`/analytics/comparative/${userId}?${params}`);
      if (response.data.success) {
        setComparisonData(response.data.data);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load comparative analytics');
    } finally {
      setLoading(false);
    }
  };

  const getPerformanceComparison = () => {
    if (!comparisonData) return null;

    const { user, peers } = comparisonData;
    
    return {
      labels: ['Courses Completed', 'Skills Acquired', 'Time Spent (hrs)', 'Avg Progress (%)', 'Goals Achieved'],
      datasets: [
        {
          label: 'You',
          data: [
            user.metrics.coursesCompleted,
            user.metrics.skillsAcquired,
            Math.round(user.metrics.timeSpent / 3600),
            user.metrics.averageProgress,
            user.metrics.goalsAchieved
          ],
          backgroundColor: 'rgba(59, 130, 246, 0.8)',
          borderColor: 'rgba(59, 130, 246, 1)',
          borderWidth: 2,
        },
        {
          label: 'Peer Average',
          data: [
            peers.averageMetrics.coursesCompleted,
            peers.averageMetrics.skillsAcquired,
            Math.round(peers.averageMetrics.timeSpent / 3600),
            peers.averageMetrics.averageProgress,
            peers.averageMetrics.goalsAchieved
          ],
          backgroundColor: 'rgba(156, 163, 175, 0.8)',
          borderColor: 'rgba(156, 163, 175, 1)',
          borderWidth: 2,
        }
      ]
    };
  };

  const getProgressTrendComparison = () => {
    if (!comparisonData) return null;

    const { user, peers } = comparisonData;
    const metric = selectedMetric === 'progress' ? 'progress' : 'timeSpent';
    
    return {
      labels: user.weeklyProgress.map(w => {
        const date = new Date(w.week);
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      }),
      datasets: [
        {
          label: 'Your Progress',
          data: user.weeklyProgress.map(w => 
            selectedMetric === 'progress' ? w.progress : Math.round(w.timeSpent / 3600)
          ),
          borderColor: 'rgba(59, 130, 246, 1)',
          backgroundColor: 'rgba(59, 130, 246, 0.1)',
          tension: 0.4,
        },
        {
          label: 'Peer Average',
          data: peers.weeklyProgress.map(w => 
            selectedMetric === 'progress' ? w.progress : Math.round(w.timeSpent / 3600)
          ),
          borderColor: 'rgba(156, 163, 175, 1)',
          backgroundColor: 'rgba(156, 163, 175, 0.1)',
          tension: 0.4,
        }
      ]
    };
  };

  const getBenchmarkComparison = () => {
    if (!comparisonData) return null;

    const { user, benchmarks } = comparisonData;
    
    return {
      labels: ['Courses Completed', 'Skills Acquired', 'Time Spent (hrs)'],
      datasets: [
        {
          label: 'You',
          data: [
            user.metrics.coursesCompleted,
            user.metrics.skillsAcquired,
            Math.round(user.metrics.timeSpent / 3600)
          ],
          backgroundColor: 'rgba(59, 130, 246, 0.8)',
        },
        {
          label: 'Industry Average',
          data: [
            benchmarks.industry.coursesCompleted,
            benchmarks.industry.skillsAcquired,
            Math.round(benchmarks.industry.timeSpent / 3600)
          ],
          backgroundColor: 'rgba(245, 158, 11, 0.8)',
        },
        {
          label: 'Recommended',
          data: [
            benchmarks.recommended.coursesCompleted,
            benchmarks.recommended.skillsAcquired,
            Math.round(benchmarks.recommended.timeSpent / 3600)
          ],
          backgroundColor: 'rgba(34, 197, 94, 0.8)',
        }
      ]
    };
  };

  const getPercentileColor = (percentile: number): string => {
    if (percentile >= 90) return 'text-green-600';
    if (percentile >= 75) return 'text-blue-600';
    if (percentile >= 50) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getPercentileLabel = (percentile: number): string => {
    if (percentile >= 90) return 'Top Performer';
    if (percentile >= 75) return 'Above Average';
    if (percentile >= 50) return 'Average';
    return 'Below Average';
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
    scales: {
      y: {
        beginAtZero: true,
      },
    },
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Loading />
        <div className="text-center text-gray-600">Loading comparative analytics...</div>
      </div>
    );
  }

  if (error) {
    return (
      <Alert type="error" title="Error Loading Comparative Analytics" message={error} />
    );
  }

  if (!comparisonData) {
    return (
      <Card className="p-8 text-center">
        <div className="text-4xl mb-4">📊</div>
        <h3 className="text-lg font-semibold mb-2">No Comparison Data Available</h3>
        <p className="text-gray-600">Complete more activities to see how you compare with peers!</p>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Performance Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-4">
          <div className="text-center">
            <div className={`text-3xl font-bold ${getPercentileColor(comparisonData.peers.percentile)}`}>
              {comparisonData.peers.percentile}th
            </div>
            <p className="text-sm text-gray-600">Percentile</p>
            <Badge 
              variant={comparisonData.peers.percentile >= 75 ? 'success' : 
                      comparisonData.peers.percentile >= 50 ? 'warning' : 'danger'}
              size="sm"
              className="mt-1"
            >
              {getPercentileLabel(comparisonData.peers.percentile)}
            </Badge>
          </div>
        </Card>

        <Card className="p-4">
          <div className="text-center">
            <div className="text-3xl font-bold text-blue-600">
              {comparisonData.cohort.size}
            </div>
            <p className="text-sm text-gray-600">Peers in Cohort</p>
            <p className="text-xs text-gray-500 mt-1">{comparisonData.cohort.name}</p>
          </div>
        </Card>

        <Card className="p-4">
          <div className="text-center">
            <div className="text-3xl font-bold text-purple-600">
              #{comparisonData.cohort.topPerformers.findIndex(p => p.id === userId) + 1 || 'N/A'}
            </div>
            <p className="text-sm text-gray-600">Rank in Cohort</p>
            <p className="text-xs text-gray-500 mt-1">
              {comparisonData.cohort.topPerformers.findIndex(p => p.id === userId) !== -1 ? 'Top Performer' : 'Keep Learning!'}
            </p>
          </div>
        </Card>
      </div>

      {/* Performance Comparison Chart */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4">Performance vs Peers</h3>
        <div className="h-80">
          {getPerformanceComparison() && (
            <Bar data={getPerformanceComparison()!} options={chartOptions} />
          )}
        </div>
      </Card>

      {/* Progress Trend Comparison */}
      <Card className="p-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">Progress Trend Comparison</h3>
          <div className="flex space-x-2">
            <button
              onClick={() => setSelectedMetric('progress')}
              className={`px-3 py-1 rounded text-sm ${
                selectedMetric === 'progress'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Progress
            </button>
            <button
              onClick={() => setSelectedMetric('timeSpent')}
              className={`px-3 py-1 rounded text-sm ${
                selectedMetric === 'timeSpent'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Time Spent
            </button>
          </div>
        </div>
        <div className="h-80">
          {getProgressTrendComparison() && (
            <Line data={getProgressTrendComparison()!} options={chartOptions} />
          )}
        </div>
      </Card>

      {/* Benchmark Comparison */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4">Industry Benchmarks</h3>
        <div className="h-80">
          {getBenchmarkComparison() && (
            <Bar data={getBenchmarkComparison()!} options={chartOptions} />
          )}
        </div>
      </Card>

      {/* Top Performers */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4">Top Performers in Your Cohort</h3>
        <div className="space-y-3">
          {comparisonData.cohort.topPerformers.slice(0, 5).map((performer, index) => (
            <div
              key={performer.id}
              className={`flex items-center justify-between p-3 rounded-lg ${
                performer.id === userId ? 'bg-blue-50 border border-blue-200' : 'bg-gray-50'
              }`}
            >
              <div className="flex items-center space-x-3">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                  index === 0 ? 'bg-yellow-100 text-yellow-800' :
                  index === 1 ? 'bg-gray-100 text-gray-800' :
                  index === 2 ? 'bg-orange-100 text-orange-800' :
                  'bg-blue-100 text-blue-800'
                }`}>
                  {index + 1}
                </div>
                <div>
                  <p className="font-medium">
                    {performer.id === userId ? 'You' : performer.name}
                  </p>
                  {performer.id === userId && (
                    <Badge variant="primary" size="sm">Your Position</Badge>
                  )}
                </div>
              </div>
              <div className="text-right">
                <p className="font-semibold">{performer.score}</p>
                <p className="text-xs text-gray-600">Score</p>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Insights and Recommendations */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4">Comparative Insights</h3>
        <div className="space-y-3">
          {comparisonData.peers.percentile >= 75 && (
            <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-sm text-green-800">
                🎉 Great job! You&apos;re performing better than {comparisonData.peers.percentile}% of your peers.
              </p>
            </div>
          )}
          
          {comparisonData.user.metrics.coursesCompleted < comparisonData.peers.averageMetrics.coursesCompleted && (
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm text-blue-800">
                📚 Consider completing more courses to catch up with your peers. 
                You&apos;ve completed {comparisonData.user.metrics.coursesCompleted} courses vs peer average of {comparisonData.peers.averageMetrics.coursesCompleted}.
              </p>
            </div>
          )}
          
          {comparisonData.user.metrics.timeSpent < comparisonData.peers.averageMetrics.timeSpent && (
            <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
              <p className="text-sm text-yellow-800">
                ⏰ Your peers are spending more time learning on average. 
                Try to increase your daily learning time to improve your progress.
              </p>
            </div>
          )}
          
          {comparisonData.user.metrics.skillsAcquired > comparisonData.peers.averageMetrics.skillsAcquired && (
            <div className="p-3 bg-purple-50 border border-purple-200 rounded-lg">
              <p className="text-sm text-purple-800">
                🚀 Excellent! You&apos;ve acquired more skills than the average peer. 
                You&apos;re on track to become a top performer in your cohort.
              </p>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
};
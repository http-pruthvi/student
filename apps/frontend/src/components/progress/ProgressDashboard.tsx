'use client';

import React, { useState, useEffect } from 'react';
import Card from '../ui/Card';
import ProgressBar from '../ui/ProgressBar';
import Badge from '../ui/Badge';
import Loading from '../ui/Loading';
import Alert from '../ui/Alert';
import { api } from '../../lib/api';

interface ProgressStats {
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
}

interface LearningStreak {
  current_streak: number;
  total_active_days: number;
  last_activity_date: string;
}

interface Achievement {
  id: string;
  title: string;
  description: string;
  badgeIcon: string;
  points: number;
  unlockedAt: string;
  achievementType: string;
}

interface ProgressDashboardProps {
  userId: string;
  timeframe?: string;
}

export const ProgressDashboard: React.FC<ProgressDashboardProps> = ({ 
  userId, 
  timeframe = 'monthly' 
}) => {
  const [progressStats, setProgressStats] = useState<ProgressStats | null>(null);
  const [learningStreak, setLearningStreak] = useState<LearningStreak | null>(null);
  const [recentAchievements, setRecentAchievements] = useState<Achievement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchProgressData();
  }, [userId, timeframe]);

  const fetchProgressData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch progress insights
      const insightsResponse = await api.get(`/progress/insights/${userId}?timeframe=${timeframe}`);
      if (insightsResponse.data.success) {
        setProgressStats(insightsResponse.data.data.summary);
      }

      // Fetch learning streak
      const streakResponse = await api.get(`/progress/streak/${userId}`);
      if (streakResponse.data.success) {
        setLearningStreak(streakResponse.data.data);
      }

      // Fetch recent achievements
      const achievementsResponse = await api.get(`/progress/achievements/${userId}?limit=5`);
      if (achievementsResponse.data.success) {
        setRecentAchievements(achievementsResponse.data.data);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load progress data');
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  const getStreakColor = (streak: number): string => {
    if (streak >= 30) return 'text-purple-600';
    if (streak >= 14) return 'text-blue-600';
    if (streak >= 7) return 'text-green-600';
    return 'text-gray-600';
  };

  const getBadgeIcon = (icon: string): string => {
    const iconMap: { [key: string]: string } = {
      'graduation-cap': '🎓',
      'star': '⭐',
      'fire': '🔥',
      'trophy': '🏆',
      'medal': '🏅'
    };
    return iconMap[icon] || '🏆';
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Loading />
        <div className="text-center text-gray-600">Loading your progress...</div>
      </div>
    );
  }

  if (error) {
    return (
      <Alert type="error" title="Error Loading Progress" message={error} />
    );
  }

  return (
    <div className="space-y-6">
      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Courses Engaged</p>
              <p className="text-2xl font-bold text-blue-600">
                {progressStats?.coursesEngaged || 0}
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
                {progressStats?.modulesCompleted || 0}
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
                {formatTime(progressStats?.totalTimeSpent || 0)}
              </p>
            </div>
            <div className="text-3xl">⏱️</div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Learning Streak</p>
              <p className={`text-2xl font-bold ${getStreakColor(learningStreak?.current_streak || 0)}`}>
                {learningStreak?.current_streak || 0} days
              </p>
            </div>
            <div className="text-3xl">🔥</div>
          </div>
        </Card>
      </div>

      {/* Progress Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Skills Progress */}
        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4">Skills Overview</h3>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Total Skills</span>
              <span className="font-semibold">{progressStats?.totalSkills || 0}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Average Level</span>
              <div className="flex items-center space-x-2">
                <ProgressBar 
                  value={parseFloat(progressStats?.averageSkillLevel || '0') * 20} 
                  className="w-20" 
                />
                <span className="font-semibold">{progressStats?.averageSkillLevel || '0'}/5</span>
              </div>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Advanced Skills</span>
              <Badge variant="success">
                {progressStats?.advancedSkills || 0}
              </Badge>
            </div>
          </div>
        </Card>

        {/* Goals Progress */}
        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4">Goals Overview</h3>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Total Goals</span>
              <span className="font-semibold">{progressStats?.totalGoals || 0}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Completed Goals</span>
              <Badge variant="success">
                {progressStats?.completedGoals || 0}
              </Badge>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Average Progress</span>
              <div className="flex items-center space-x-2">
                <ProgressBar 
                  value={parseFloat(progressStats?.averageGoalProgress || '0')} 
                  className="w-20" 
                />
                <span className="font-semibold">{progressStats?.averageGoalProgress || '0'}%</span>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Recent Achievements */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4">Recent Achievements</h3>
        {recentAchievements.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {recentAchievements.map((achievement) => (
              <div 
                key={achievement.id}
                className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg"
              >
                <div className="text-2xl">
                  {getBadgeIcon(achievement.badgeIcon)}
                </div>
                <div className="flex-1">
                  <h4 className="font-medium text-sm">{achievement.title}</h4>
                  <p className="text-xs text-gray-600 line-clamp-2">
                    {achievement.description}
                  </p>
                  <div className="flex items-center justify-between mt-1">
                    <Badge variant="secondary" className="text-xs">
                      {achievement.points} pts
                    </Badge>
                    <span className="text-xs text-gray-500">
                      {new Date(achievement.unlockedAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500">
            <div className="text-4xl mb-2">🏆</div>
            <p>No achievements yet. Keep learning to unlock your first achievement!</p>
          </div>
        )}
      </Card>

      {/* Learning Activity */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4">Learning Activity</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
          <div>
            <p className="text-2xl font-bold text-blue-600">
              {progressStats?.activeDays || 0}
            </p>
            <p className="text-sm text-gray-600">Active Days</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-green-600">
              {progressStats?.averageProgress || '0'}%
            </p>
            <p className="text-sm text-gray-600">Avg Progress</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-purple-600">
              {learningStreak?.total_active_days || 0}
            </p>
            <p className="text-sm text-gray-600">Total Active Days</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-orange-600">
              {Math.round((progressStats?.totalTimeSpent || 0) / 3600)}h
            </p>
            <p className="text-sm text-gray-600">Total Hours</p>
          </div>
        </div>
      </Card>
    </div>
  );
};
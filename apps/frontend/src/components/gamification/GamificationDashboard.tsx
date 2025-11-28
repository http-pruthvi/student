'use client';

import React, { useState, useEffect } from 'react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { BadgeDisplay, BadgeGrid } from './BadgeDisplay';
import { LeaderboardCard } from './LeaderboardCard';
import { AchievementList } from './AchievementCard';
import { PointsDisplay, PointsProgress } from './PointsDisplay';
import { NotificationCenter } from './NotificationCenter';

interface GamificationSummary {
  points: {
    total_points: number;
    total_lifetime_points: number;
    categories_count: number;
  };
  badges: Array<{
    category: string;
    earned_count: number;
    total_count: number;
    earned_points: number;
    total_points: number;
  }>;
  achievements: {
    total_achievements: number;
    total_points: number;
    courses_completed: number;
    skills_mastered: number;
    streak_achievements: number;
    longest_streak: number;
  };
  leaderboard: {
    rank_position: number;
    score: number;
    total_participants: number;
  } | null;
  notifications: Array<any>;
}

export const GamificationDashboard: React.FC = () => {
  const [summary, setSummary] = useState<GamificationSummary | null>(null);
  const [recentBadges, setRecentBadges] = useState<any[]>([]);
  const [recentAchievements, setRecentAchievements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'badges' | 'achievements' | 'leaderboard' | 'notifications'>('overview');

  useEffect(() => {
    fetchGamificationData();
  }, []);

  const fetchGamificationData = async () => {
    try {
      setLoading(true);
      
      // Fetch summary
      const summaryResponse = await fetch('/api/gamification/dashboard', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      if (summaryResponse.ok) {
        const summaryData = await summaryResponse.json();
        setSummary(summaryData.data);
      }

      // Fetch recent badges
      const badgesResponse = await fetch('/api/gamification/badges', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      if (badgesResponse.ok) {
        const badgesData = await badgesResponse.json();
        setRecentBadges(badgesData.data.badges.slice(0, 6));
      }

      // Fetch recent achievements
      const achievementsResponse = await fetch('/api/gamification/achievements?limit=5', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      if (achievementsResponse.ok) {
        const achievementsData = await achievementsResponse.json();
        setRecentAchievements(achievementsData.data.achievements);
      }

    } catch (error) {
      console.error('Error fetching gamification data:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateNextMilestone = (currentPoints: number) => {
    const milestones = [100, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000];
    return milestones.find(milestone => milestone > currentPoints) || currentPoints + 10000;
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded mb-6"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-32 bg-gray-200 rounded"></div>
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-64 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const renderOverview = () => (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="p-6 text-center">
          <div className="text-3xl font-bold text-blue-600">
            {summary?.points.total_points.toLocaleString() || 0}
          </div>
          <p className="text-sm text-gray-600 mt-1">Total Points</p>
        </Card>
        
        <Card className="p-6 text-center">
          <div className="text-3xl font-bold text-green-600">
            {summary?.achievements.total_achievements || 0}
          </div>
          <p className="text-sm text-gray-600 mt-1">Achievements</p>
        </Card>
        
        <Card className="p-6 text-center">
          <div className="text-3xl font-bold text-purple-600">
            {summary?.badges.reduce((sum, b) => sum + b.earned_count, 0) || 0}
          </div>
          <p className="text-sm text-gray-600 mt-1">Badges Earned</p>
        </Card>
        
        <Card className="p-6 text-center">
          <div className="text-3xl font-bold text-orange-600">
            {summary?.leaderboard?.rank_position ? `#${summary.leaderboard.rank_position}` : 'N/A'}
          </div>
          <p className="text-sm text-gray-600 mt-1">Leaderboard Rank</p>
        </Card>
      </div>

      {/* Progress and Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-6">
          {summary && (
            <PointsProgress
              currentPoints={summary.points.total_points}
              nextMilestone={calculateNextMilestone(summary.points.total_points)}
              milestoneReward="Exclusive Badge"
            />
          )}
          
          {recentBadges.length > 0 && (
            <Card className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Badges</h3>
              <BadgeGrid badges={recentBadges} size="sm" />
            </Card>
          )}
        </div>
        
        <div className="space-y-6">
          <LeaderboardCard limit={5} />
          
          {recentAchievements.length > 0 && (
            <Card className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Achievements</h3>
              <AchievementList achievements={recentAchievements} size="sm" />
            </Card>
          )}
        </div>
      </div>
    </div>
  );

  const renderBadges = () => (
    <div className="space-y-6">
      <PointsDisplay showCategories={true} showLifetime={false} />
      
      {summary?.badges && (
        <Card className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Badge Progress by Category</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {summary.badges.map((category) => (
              <div key={category.category} className="p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-medium text-gray-900 capitalize">{category.category}</h4>
                  <Badge variant="secondary">
                    {category.earned_count}/{category.total_count}
                  </Badge>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-blue-500 h-2 rounded-full"
                    style={{ width: `${(category.earned_count / category.total_count) * 100}%` }}
                  ></div>
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  {category.earned_points}/{category.total_points} points
                </p>
              </div>
            ))}
          </div>
        </Card>
      )}
      
      {recentBadges.length > 0 && (
        <Card className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Your Badges</h3>
          <BadgeGrid badges={recentBadges} showDetails={true} />
        </Card>
      )}
    </div>
  );

  const renderAchievements = () => (
    <div className="space-y-6">
      {summary?.achievements && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="p-4 text-center">
            <div className="text-2xl font-bold text-green-600">
              {summary.achievements.courses_completed}
            </div>
            <p className="text-xs text-gray-600">Courses Completed</p>
          </Card>
          <Card className="p-4 text-center">
            <div className="text-2xl font-bold text-blue-600">
              {summary.achievements.skills_mastered}
            </div>
            <p className="text-xs text-gray-600">Skills Mastered</p>
          </Card>
          <Card className="p-4 text-center">
            <div className="text-2xl font-bold text-orange-600">
              {summary.achievements.longest_streak || 0}
            </div>
            <p className="text-xs text-gray-600">Longest Streak</p>
          </Card>
          <Card className="p-4 text-center">
            <div className="text-2xl font-bold text-purple-600">
              {summary.achievements.total_points}
            </div>
            <p className="text-xs text-gray-600">Achievement Points</p>
          </Card>
        </div>
      )}
      
      {recentAchievements.length > 0 && (
        <AchievementList achievements={recentAchievements} showDetails={true} />
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Gamification Dashboard</h1>
        <Button onClick={fetchGamificationData} variant="secondary" size="sm">
          Refresh
        </Button>
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {[
            { key: 'overview', label: 'Overview', icon: '📊' },
            { key: 'badges', label: 'Badges', icon: '🏅' },
            { key: 'achievements', label: 'Achievements', icon: '🏆' },
            { key: 'leaderboard', label: 'Leaderboard', icon: '📈' },
            { key: 'notifications', label: 'Notifications', icon: '🔔' }
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className={`py-2 px-1 border-b-2 font-medium text-sm flex items-center space-x-2 ${
                activeTab === tab.key
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && renderOverview()}
      {activeTab === 'badges' && renderBadges()}
      {activeTab === 'achievements' && renderAchievements()}
      {activeTab === 'leaderboard' && <LeaderboardCard limit={20} />}
      {activeTab === 'notifications' && <NotificationCenter limit={50} />}
    </div>
  );
};
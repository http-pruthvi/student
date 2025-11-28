'use client';

import React, { useState, useEffect } from 'react';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

interface LeaderboardEntry {
  id: string;
  userId: string;
  userName: string;
  score: number;
  rankPosition: number;
  isCurrentUser?: boolean;
}

interface LeaderboardStats {
  totalParticipants: number;
  averageScore: number;
  highestScore: number;
  lowestScore: number;
  medianScore: number;
}

interface LeaderboardCardProps {
  type?: string;
  period?: 'daily' | 'weekly' | 'monthly' | 'all_time';
  showUserPosition?: boolean;
  limit?: number;
}

export const LeaderboardCard: React.FC<LeaderboardCardProps> = ({
  type = 'general',
  period = 'all_time',
  showUserPosition = true,
  limit = 10
}) => {
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [userPosition, setUserPosition] = useState<any>(null);
  const [stats, setStats] = useState<LeaderboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState(period);

  useEffect(() => {
    fetchLeaderboard();
    if (showUserPosition) {
      fetchUserPosition();
    }
  }, [type, selectedPeriod, limit]);

  const fetchLeaderboard = async () => {
    try {
      setLoading(true);
      const response = await fetch(
        `/api/gamification/leaderboard?type=${type}&period=${selectedPeriod}&limit=${limit}`,
        {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
        }
      );
      
      if (response.ok) {
        const data = await response.json();
        setLeaderboard(data.data.leaderboard);
        setStats(data.data.stats);
      }
    } catch (error) {
      console.error('Error fetching leaderboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchUserPosition = async () => {
    try {
      const response = await fetch(
        `/api/gamification/leaderboard/position?type=${type}&period=${selectedPeriod}`,
        {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
        }
      );
      
      if (response.ok) {
        const data = await response.json();
        setUserPosition(data.data.position);
      }
    } catch (error) {
      console.error('Error fetching user position:', error);
    }
  };

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1: return '🥇';
      case 2: return '🥈';
      case 3: return '🥉';
      default: return `#${rank}`;
    }
  };

  const getPeriodLabel = (period: string) => {
    const labels = {
      daily: 'Today',
      weekly: 'This Week',
      monthly: 'This Month',
      all_time: 'All Time'
    };
    return labels[period as keyof typeof labels] || period;
  };

  if (loading) {
    return (
      <Card className="p-6">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 rounded mb-4"></div>
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-gray-200 rounded-full"></div>
                <div className="flex-1 h-4 bg-gray-200 rounded"></div>
                <div className="w-16 h-4 bg-gray-200 rounded"></div>
              </div>
            ))}
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-900">Leaderboard</h3>
        <div className="flex space-x-2">
          {['daily', 'weekly', 'monthly', 'all_time'].map((p) => (
            <Button
              key={p}
              variant={selectedPeriod === p ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setSelectedPeriod(p as any)}
            >
              {getPeriodLabel(p)}
            </Button>
          ))}
        </div>
      </div>

      {/* User Position */}
      {showUserPosition && userPosition && (
        <div className="mb-6 p-3 bg-blue-50 rounded-lg border border-blue-200">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-blue-900">Your Position</span>
            <div className="flex items-center space-x-2">
              <span className="text-lg font-bold text-blue-600">
                {getRankIcon(userPosition.rank_position)}
              </span>
              <span className="text-sm text-blue-700">
                {userPosition.score} points
              </span>
            </div>
          </div>
          <p className="text-xs text-blue-600 mt-1">
            Out of {userPosition.total_participants} participants
          </p>
        </div>
      )}

      {/* Leaderboard List */}
      <div className="space-y-3">
        {leaderboard.map((entry, index) => (
          <div
            key={entry.id}
            className={`flex items-center space-x-3 p-3 rounded-lg ${
              entry.isCurrentUser 
                ? 'bg-blue-50 border border-blue-200' 
                : 'bg-gray-50'
            }`}
          >
            <div className="flex-shrink-0 w-8 text-center">
              <span className={`text-lg font-bold ${
                entry.rankPosition <= 3 ? 'text-yellow-600' : 'text-gray-600'
              }`}>
                {getRankIcon(entry.rankPosition)}
              </span>
            </div>
            
            <div className="flex-1 min-w-0">
              <p className={`text-sm font-medium truncate ${
                entry.isCurrentUser ? 'text-blue-900' : 'text-gray-900'
              }`}>
                {entry.userName}
                {entry.isCurrentUser && (
                  <Badge variant="primary" className="ml-2 text-xs">You</Badge>
                )}
              </p>
            </div>
            
            <div className="flex-shrink-0">
              <span className={`text-sm font-semibold ${
                entry.isCurrentUser ? 'text-blue-600' : 'text-gray-600'
              }`}>
                {entry.score.toLocaleString()} pts
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Stats */}
      {stats && (
        <div className="mt-6 pt-4 border-t border-gray-200">
          <div className="grid grid-cols-2 gap-4 text-center">
            <div>
              <p className="text-2xl font-bold text-gray-900">
                {stats.totalParticipants.toLocaleString()}
              </p>
              <p className="text-xs text-gray-500">Participants</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">
                {Math.round(stats.averageScore).toLocaleString()}
              </p>
              <p className="text-xs text-gray-500">Avg Score</p>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
};
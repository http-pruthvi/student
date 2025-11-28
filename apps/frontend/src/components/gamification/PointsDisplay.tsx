'use client';

import React, { useState, useEffect } from 'react';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';

interface UserPoints {
  category: string;
  points: number;
  lifetime_points: number;
  last_updated: string;
}

interface TotalPoints {
  total_points: number;
  total_lifetime_points: number;
  categories_count: number;
}

interface PointsDisplayProps {
  showCategories?: boolean;
  showLifetime?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export const PointsDisplay: React.FC<PointsDisplayProps> = ({
  showCategories = true,
  showLifetime = false,
  size = 'md'
}) => {
  const [points, setPoints] = useState<UserPoints[]>([]);
  const [totalPoints, setTotalPoints] = useState<TotalPoints | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPoints();
  }, []);

  const fetchPoints = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/gamification/points', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setPoints(Array.isArray(data.data.points) ? data.data.points : []);
        setTotalPoints(data.data.total);
      }
    } catch (error) {
      console.error('Error fetching points:', error);
    } finally {
      setLoading(false);
    }
  };

  const getCategoryIcon = (category: string) => {
    const icons: { [key: string]: string } = {
      general: '⭐',
      learning: '📚',
      achievement: '🏆',
      social: '👥',
      milestone: '🎯',
      special: '✨'
    };
    return icons[category] || '⭐';
  };

  const getCategoryColor = (category: string) => {
    const colors: { [key: string]: string } = {
      general: 'bg-blue-100 text-blue-800',
      learning: 'bg-green-100 text-green-800',
      achievement: 'bg-yellow-100 text-yellow-800',
      social: 'bg-purple-100 text-purple-800',
      milestone: 'bg-red-100 text-red-800',
      special: 'bg-pink-100 text-pink-800'
    };
    return colors[category] || 'bg-gray-100 text-gray-800';
  };

  if (loading) {
    return (
      <Card className="p-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded mb-4"></div>
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="flex justify-between">
                <div className="h-4 bg-gray-200 rounded w-1/3"></div>
                <div className="h-4 bg-gray-200 rounded w-1/4"></div>
              </div>
            ))}
          </div>
        </div>
      </Card>
    );
  }

  if (size === 'sm') {
    return (
      <div className="flex items-center space-x-2">
        <span className="text-2xl">⭐</span>
        <div>
          <p className="text-lg font-bold text-gray-900">
            {totalPoints?.total_points?.toLocaleString() || 0}
          </p>
          <p className="text-xs text-gray-500">Points</p>
        </div>
      </div>
    );
  }

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-900">Your Points</h3>
        {showLifetime && totalPoints && (
          <Badge variant="secondary" className="text-xs">
            Lifetime: {totalPoints.total_lifetime_points.toLocaleString()}
          </Badge>
        )}
      </div>

      {/* Total Points Display */}
      <div className="text-center mb-6 p-4 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg">
        <div className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600">
          {totalPoints?.total_points?.toLocaleString() || 0}
        </div>
        <p className="text-sm text-gray-600 mt-1">Total Points</p>
      </div>

      {/* Category Breakdown */}
      {showCategories && points.length > 0 && (
        <div className="space-y-3">
          <h4 className="text-sm font-medium text-gray-700 mb-3">Points by Category</h4>
          {points.map((categoryPoints) => (
            <div
              key={categoryPoints.category}
              className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
            >
              <div className="flex items-center space-x-3">
                <span className="text-lg">
                  {getCategoryIcon(categoryPoints.category)}
                </span>
                <div>
                  <p className="text-sm font-medium text-gray-900 capitalize">
                    {categoryPoints.category}
                  </p>
                  {showLifetime && (
                    <p className="text-xs text-gray-500">
                      Lifetime: {categoryPoints.lifetime_points.toLocaleString()}
                    </p>
                  )}
                </div>
              </div>
              <Badge className={`${getCategoryColor(categoryPoints.category)} font-semibold`}>
                {categoryPoints.points.toLocaleString()}
              </Badge>
            </div>
          ))}
        </div>
      )}

      {/* Points History or Recent Activity */}
      <div className="mt-6 pt-4 border-t border-gray-200">
        <div className="flex items-center justify-between text-sm text-gray-500">
          <span>Last updated</span>
          <span>
            {points.length > 0 && points[0].last_updated
              ? new Date(points[0].last_updated).toLocaleDateString()
              : 'Never'
            }
          </span>
        </div>
      </div>
    </Card>
  );
};

interface PointsProgressProps {
  currentPoints: number;
  nextMilestone?: number;
  milestoneReward?: string;
}

export const PointsProgress: React.FC<PointsProgressProps> = ({
  currentPoints,
  nextMilestone = 1000,
  milestoneReward = 'Special Badge'
}) => {
  const progress = Math.min((currentPoints / nextMilestone) * 100, 100);
  const pointsNeeded = Math.max(nextMilestone - currentPoints, 0);

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-medium text-gray-700">Progress to Next Milestone</span>
        <span className="text-sm text-gray-500">
          {currentPoints.toLocaleString()} / {nextMilestone.toLocaleString()}
        </span>
      </div>
      
      <div className="w-full bg-gray-200 rounded-full h-2 mb-3">
        <div
          className="bg-gradient-to-r from-blue-500 to-purple-500 h-2 rounded-full transition-all duration-300"
          style={{ width: `${progress}%` }}
        ></div>
      </div>
      
      <div className="flex items-center justify-between text-xs text-gray-500">
        <span>{pointsNeeded > 0 ? `${pointsNeeded.toLocaleString()} points to go` : 'Milestone reached!'}</span>
        <span>Reward: {milestoneReward}</span>
      </div>
    </Card>
  );
};
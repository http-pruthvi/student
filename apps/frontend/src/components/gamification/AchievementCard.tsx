'use client';

import React from 'react';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';

interface Achievement {
  id: string;
  achievementType: string;
  title: string;
  description: string;
  badgeIcon: string;
  points: number;
  unlockedAt: string;
  criteria?: any;
  metadata?: any;
}

interface AchievementCardProps {
  achievement: Achievement;
  size?: 'sm' | 'md' | 'lg';
  showDetails?: boolean;
}

const typeColors = {
  course_completion: 'bg-green-100 text-green-800 border-green-200',
  skill_mastery: 'bg-blue-100 text-blue-800 border-blue-200',
  streak: 'bg-orange-100 text-orange-800 border-orange-200',
  milestone: 'bg-purple-100 text-purple-800 border-purple-200',
  special: 'bg-yellow-100 text-yellow-800 border-yellow-200'
};

const iconMap: { [key: string]: string } = {
  'graduation-cap': '🎓',
  'trophy': '🏆',
  'star': '⭐',
  'fire': '🔥',
  'compass': '🧭',
  'book-open': '📖',
  'sunrise': '🌅',
  'moon': '🌙',
  'zap': '⚡',
  'users': '👥',
  'user-check': '✅',
  'heart': '❤️',
  'calendar': '📅',
  'target': '🎯',
  'flask': '🧪',
  'message-circle': '💬',
  'clock': '🕐'
};

export const AchievementCard: React.FC<AchievementCardProps> = ({
  achievement,
  size = 'md',
  showDetails = true
}) => {
  const typeColor = typeColors[achievement.achievementType as keyof typeof typeColors] || typeColors.special;
  const icon = iconMap[achievement.badgeIcon] || '🏅';

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getTypeLabel = (type: string) => {
    return type.split('_').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
  };

  if (size === 'sm') {
    return (
      <div className="flex items-center space-x-3 p-3 bg-white rounded-lg border border-gray-200">
        <div className="flex-shrink-0">
          <div className="w-10 h-10 bg-yellow-100 rounded-full flex items-center justify-center">
            <span className="text-lg">{icon}</span>
          </div>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-gray-900 truncate">
            {achievement.title}
          </p>
          <p className="text-xs text-gray-500">
            {achievement.points} points • {formatDate(achievement.unlockedAt)}
          </p>
        </div>
      </div>
    );
  }

  return (
    <Card className="p-6 hover:shadow-lg transition-shadow duration-200">
      <div className="flex items-start space-x-4">
        <div className="flex-shrink-0">
          <div className="w-16 h-16 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-full flex items-center justify-center shadow-lg">
            <span className="text-2xl">{icon}</span>
          </div>
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center space-x-2 mb-2">
            <h3 className="text-lg font-semibold text-gray-900 truncate">
              {achievement.title}
            </h3>
            <Badge className={`text-xs ${typeColor}`}>
              {getTypeLabel(achievement.achievementType)}
            </Badge>
          </div>
          
          {showDetails && (
            <p className="text-sm text-gray-600 mb-3">
              {achievement.description}
            </p>
          )}
          
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <span className="text-sm font-medium text-blue-600">
                +{achievement.points} points
              </span>
              <span className="text-xs text-gray-500">
                Unlocked {formatDate(achievement.unlockedAt)}
              </span>
            </div>
          </div>
          
          {/* Additional metadata */}
          {showDetails && achievement.metadata && Object.keys(achievement.metadata).length > 0 && (
            <div className="mt-3 pt-3 border-t border-gray-100">
              <div className="flex flex-wrap gap-2">
                {Object.entries(achievement.metadata).map(([key, value]) => (
                  <span
                    key={key}
                    className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-gray-100 text-gray-700"
                  >
                    {key}: {String(value)}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
};

interface AchievementListProps {
  achievements: Achievement[];
  showDetails?: boolean;
  size?: 'sm' | 'md' | 'lg';
  limit?: number;
}

export const AchievementList: React.FC<AchievementListProps> = ({
  achievements,
  showDetails = true,
  size = 'md',
  limit
}) => {
  const displayAchievements = limit ? achievements.slice(0, limit) : achievements;

  if (size === 'sm') {
    return (
      <div className="space-y-2">
        {displayAchievements.map((achievement) => (
          <AchievementCard
            key={achievement.id}
            achievement={achievement}
            size="sm"
            showDetails={false}
          />
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {displayAchievements.map((achievement) => (
        <AchievementCard
          key={achievement.id}
          achievement={achievement}
          size={size}
          showDetails={showDetails}
        />
      ))}
    </div>
  );
};
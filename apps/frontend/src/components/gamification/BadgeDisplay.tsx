'use client';

import React from 'react';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';

interface BadgeData {
  id: string;
  name: string;
  title: string;
  description: string;
  icon: string;
  category: string;
  rarity: string;
  points: number;
  earned_at?: string;
}

interface BadgeDisplayProps {
  badge: BadgeData;
  earned?: boolean;
  size?: 'sm' | 'md' | 'lg';
  showDetails?: boolean;
}

const rarityColors = {
  common: 'bg-gray-100 border-gray-300 text-gray-700',
  uncommon: 'bg-green-100 border-green-300 text-green-700',
  rare: 'bg-blue-100 border-blue-300 text-blue-700',
  epic: 'bg-purple-100 border-purple-300 text-purple-700',
  legendary: 'bg-yellow-100 border-yellow-300 text-yellow-700'
};

const sizeClasses = {
  sm: 'w-12 h-12 text-xs',
  md: 'w-16 h-16 text-sm',
  lg: 'w-20 h-20 text-base'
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

export const BadgeDisplay: React.FC<BadgeDisplayProps> = ({
  badge,
  earned = false,
  size = 'md',
  showDetails = false
}) => {
  const rarityClass = rarityColors[badge.rarity as keyof typeof rarityColors] || rarityColors.common;
  const sizeClass = sizeClasses[size];
  const icon = iconMap[badge.icon] || '🏅';

  if (showDetails) {
    return (
      <Card className={`p-4 ${earned ? '' : 'opacity-50 grayscale'}`}>
        <div className="flex items-center space-x-4">
          <div className={`${sizeClass} ${rarityClass} rounded-full flex items-center justify-center border-2 font-bold`}>
            <span className="text-2xl">{icon}</span>
          </div>
          <div className="flex-1">
            <div className="flex items-center space-x-2">
              <h3 className="font-semibold text-gray-900">{badge.title}</h3>
              <Badge variant="secondary" className={`text-xs ${rarityClass}`}>
                {badge.rarity}
              </Badge>
            </div>
            <p className="text-sm text-gray-600 mt-1">{badge.description}</p>
            <div className="flex items-center justify-between mt-2">
              <span className="text-xs text-gray-500 capitalize">{badge.category}</span>
              <span className="text-sm font-medium text-blue-600">{badge.points} pts</span>
            </div>
            {earned && badge.earned_at && (
              <p className="text-xs text-green-600 mt-1">
                Earned on {new Date(badge.earned_at).toLocaleDateString()}
              </p>
            )}
          </div>
        </div>
      </Card>
    );
  }

  return (
    <div 
      className={`${sizeClass} ${rarityClass} rounded-full flex items-center justify-center border-2 font-bold ${
        earned ? '' : 'opacity-50 grayscale'
      } transition-all duration-200 hover:scale-105`}
      title={`${badge.title} - ${badge.description} (${badge.points} points)`}
    >
      <span className={size === 'lg' ? 'text-3xl' : size === 'md' ? 'text-2xl' : 'text-lg'}>
        {icon}
      </span>
    </div>
  );
};

interface BadgeGridProps {
  badges: BadgeData[];
  earnedBadges?: string[];
  showDetails?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export const BadgeGrid: React.FC<BadgeGridProps> = ({
  badges,
  earnedBadges = [],
  showDetails = false,
  size = 'md'
}) => {
  return (
    <div className={`grid gap-4 ${
      showDetails 
        ? 'grid-cols-1' 
        : size === 'sm' 
          ? 'grid-cols-8 sm:grid-cols-12' 
          : 'grid-cols-4 sm:grid-cols-6 md:grid-cols-8'
    }`}>
      {badges.map((badge) => (
        <BadgeDisplay
          key={badge.id}
          badge={badge}
          earned={earnedBadges.includes(badge.id)}
          size={size}
          showDetails={showDetails}
        />
      ))}
    </div>
  );
};
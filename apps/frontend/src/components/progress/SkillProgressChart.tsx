'use client';

import React, { useState, useEffect } from 'react';
import Card from '../ui/Card';
import ProgressBar from '../ui/ProgressBar';
import Badge from '../ui/Badge';
import Loading from '../ui/Loading';
import Alert from '../ui/Alert';
import { api } from '../../lib/api';

interface Skill {
  skillName: string;
  level: number;
  verified: boolean;
  lastAssessed: string;
}

interface SkillInsights {
  totalSkills: number;
  skillsByLevel: {
    beginner: Skill[];
    intermediate: Skill[];
    advanced: Skill[];
  };
  averageLevel: string;
  recentlyImproved: Skill[];
  topSkills: Skill[];
  skillsNeedingAttention: Skill[];
}

interface SkillProgressChartProps {
  userId: string;
  timeframe?: string;
}

export const SkillProgressChart: React.FC<SkillProgressChartProps> = ({
  userId,
  timeframe = 'monthly'
}) => {
  const [skillInsights, setSkillInsights] = useState<SkillInsights | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'beginner' | 'intermediate' | 'advanced'>('all');

  useEffect(() => {
    fetchSkillData();
  }, [userId, timeframe]);

  const fetchSkillData = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await api.get(`/progress/insights/${userId}?timeframe=${timeframe}`);
      if (response.data.success) {
        setSkillInsights(response.data.data.skills);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load skill data');
    } finally {
      setLoading(false);
    }
  };

  const getSkillLevelColor = (level: number): string => {
    if (level >= 4) return 'text-green-600 bg-green-100';
    if (level === 3) return 'text-blue-600 bg-blue-100';
    if (level === 2) return 'text-yellow-600 bg-yellow-100';
    return 'text-red-600 bg-red-100';
  };

  const getSkillLevelText = (level: number): string => {
    const levels = {
      1: 'Beginner',
      2: 'Developing',
      3: 'Intermediate',
      4: 'Advanced',
      5: 'Expert'
    };
    return levels[level as keyof typeof levels] || 'Unknown';
  };

  const getDisplaySkills = (): Skill[] => {
    if (!skillInsights) return [];

    switch (selectedCategory) {
      case 'beginner':
        return skillInsights.skillsByLevel.beginner;
      case 'intermediate':
        return skillInsights.skillsByLevel.intermediate;
      case 'advanced':
        return skillInsights.skillsByLevel.advanced;
      default:
        return [
          ...skillInsights.skillsByLevel.advanced,
          ...skillInsights.skillsByLevel.intermediate,
          ...skillInsights.skillsByLevel.beginner
        ];
    }
  };

  if (loading) {
    return (
      <Card className="p-6">
        <Loading />
        <div className="text-center text-gray-600 mt-4">Loading skill progress...</div>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="p-6">
        <Alert type="error" title="Error Loading Skills" message={error} />
      </Card>
    );
  }

  if (!skillInsights) {
    return (
      <Card className="p-6">
        <div className="text-center py-8 text-gray-500">
          <div className="text-4xl mb-2">📊</div>
          <p>No skill data available</p>
        </div>
      </Card>
    );
  }

  const displaySkills = getDisplaySkills();

  return (
    <div className="space-y-6">
      {/* Skills Overview */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4">Skills Overview</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="text-center">
            <p className="text-2xl font-bold text-blue-600">{skillInsights.totalSkills}</p>
            <p className="text-sm text-gray-600">Total Skills</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-green-600">{skillInsights.averageLevel}</p>
            <p className="text-sm text-gray-600">Average Level</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-purple-600">{skillInsights.topSkills.length}</p>
            <p className="text-sm text-gray-600">Advanced Skills</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-orange-600">{skillInsights.recentlyImproved.length}</p>
            <p className="text-sm text-gray-600">Recently Improved</p>
          </div>
        </div>

        {/* Skill Level Distribution */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="text-center p-4 bg-red-50 rounded-lg">
            <p className="text-lg font-semibold text-red-600">
              {skillInsights.skillsByLevel.beginner.length}
            </p>
            <p className="text-sm text-gray-600">Beginner Skills</p>
          </div>
          <div className="text-center p-4 bg-blue-50 rounded-lg">
            <p className="text-lg font-semibold text-blue-600">
              {skillInsights.skillsByLevel.intermediate.length}
            </p>
            <p className="text-sm text-gray-600">Intermediate Skills</p>
          </div>
          <div className="text-center p-4 bg-green-50 rounded-lg">
            <p className="text-lg font-semibold text-green-600">
              {skillInsights.skillsByLevel.advanced.length}
            </p>
            <p className="text-sm text-gray-600">Advanced Skills</p>
          </div>
        </div>
      </Card>

      {/* Skills List */}
      <Card className="p-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">Skill Details</h3>
          <div className="flex space-x-2">
            {(['all', 'advanced', 'intermediate', 'beginner'] as const).map((category) => (
              <button
                key={category}
                onClick={() => setSelectedCategory(category)}
                className={`px-3 py-1 text-sm rounded-full transition-colors ${selectedCategory === category
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
              >
                {category.charAt(0).toUpperCase() + category.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {displaySkills.length > 0 ? (
          <div className="space-y-3">
            {displaySkills.map((skill, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-1">
                    <h4 className="font-medium">{skill.skillName}</h4>
                    {skill.verified && (
                      <Badge variant="success" className="text-xs">
                        Verified
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center space-x-2">
                    <ProgressBar
                      value={skill.level * 20}
                      className="flex-1 max-w-32"
                    />
                    <span className="text-sm text-gray-600">
                      Level {skill.level}/5
                    </span>
                  </div>
                </div>
                <div className="text-right ml-4">
                  <Badge
                    variant="secondary"
                    className={`text-xs ${getSkillLevelColor(skill.level)}`}
                  >
                    {getSkillLevelText(skill.level)}
                  </Badge>
                  {skill.lastAssessed && (
                    <p className="text-xs text-gray-500 mt-1">
                      Last assessed: {new Date(skill.lastAssessed).toLocaleDateString()}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500">
            <div className="text-4xl mb-2">🎯</div>
            <p>No skills in this category yet</p>
          </div>
        )}
      </Card>

      {/* Recently Improved Skills */}
      {skillInsights.recentlyImproved.length > 0 && (
        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4">Recently Improved Skills</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {skillInsights.recentlyImproved.map((skill, index) => (
              <div key={index} className="flex items-center space-x-3 p-3 bg-green-50 rounded-lg">
                <div className="text-2xl">📈</div>
                <div className="flex-1">
                  <h4 className="font-medium">{skill.skillName}</h4>
                  <div className="flex items-center space-x-2 mt-1">
                    <ProgressBar
                      value={skill.level * 20}
                      className="flex-1 max-w-24"
                    />
                    <span className="text-sm text-gray-600">Level {skill.level}</span>
                  </div>
                </div>
                <Badge variant="success" className="text-xs">
                  Improved
                </Badge>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Skills Needing Attention */}
      {skillInsights.skillsNeedingAttention.length > 0 && (
        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4">Skills Needing Attention</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {skillInsights.skillsNeedingAttention.map((skill, index) => (
              <div key={index} className="flex items-center space-x-3 p-3 bg-yellow-50 rounded-lg">
                <div className="text-2xl">⚠️</div>
                <div className="flex-1">
                  <h4 className="font-medium">{skill.skillName}</h4>
                  <div className="flex items-center space-x-2 mt-1">
                    <ProgressBar
                      value={skill.level * 20}
                      className="flex-1 max-w-24"
                    />
                    <span className="text-sm text-gray-600">Level {skill.level}</span>
                  </div>
                </div>
                <Badge variant="warning" className="text-xs">
                  Needs Focus
                </Badge>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
};
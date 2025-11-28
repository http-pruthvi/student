'use client';

import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { ProgressDashboard } from '../../components/progress/ProgressDashboard';
import { SkillProgressChart } from '../../components/progress/SkillProgressChart';
import { LearningAnalytics } from '../../components/progress/LearningAnalytics';
import { MilestoneTracker } from '../../components/progress/MilestoneTracker';
import Card from '../../components/ui/Card';
import Select from '../../components/ui/Select';

export default function ProgressPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'dashboard' | 'skills' | 'analytics' | 'milestones'>('dashboard');
  const [timeframe, setTimeframe] = useState('monthly');

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Access Denied</h2>
          <p className="text-gray-600">Please log in to view your progress.</p>
        </div>
      </div>
    );
  }

  const timeframeOptions = [
    { value: 'daily', label: 'Daily' },
    { value: 'weekly', label: 'Weekly' },
    { value: 'monthly', label: 'Monthly' },
    { value: 'quarterly', label: 'Quarterly' },
    { value: 'yearly', label: 'Yearly' }
  ];

  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: '📊' },
    { id: 'skills', label: 'Skills', icon: '🎯' },
    { id: 'analytics', label: 'Analytics', icon: '📈' },
    { id: 'milestones', label: 'Milestones', icon: '🏆' }
  ] as const;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Learning Progress</h1>
              <p className="text-gray-600 mt-1">
                Track your learning journey and achievements
              </p>
            </div>
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <label className="text-sm font-medium text-gray-700">Timeframe:</label>
                <Select
                  value={timeframe}
                  onChange={(e) => setTimeframe(e.target.value)}
                  options={timeframeOptions}
                  className="w-32"
                />
              </div>
            </div>
          </div>

          {/* Tab Navigation */}
          <Card className="p-4">
            <div className="flex space-x-1 overflow-x-auto">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  <span>{tab.icon}</span>
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>
          </Card>
        </div>

        {/* Tab Content */}
        <div className="space-y-6">
          {activeTab === 'dashboard' && (
            <ProgressDashboard userId={user.id} timeframe={timeframe} />
          )}

          {activeTab === 'skills' && (
            <SkillProgressChart userId={user.id} timeframe={timeframe} />
          )}

          {activeTab === 'analytics' && (
            <LearningAnalytics userId={user.id} timeframe={timeframe} />
          )}

          {activeTab === 'milestones' && (
            <MilestoneTracker userId={user.id} />
          )}
        </div>

        {/* Quick Actions */}
        <Card className="p-6 mt-8">
          <h3 className="text-lg font-semibold mb-4">Quick Actions</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button className="flex items-center space-x-3 p-4 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors">
              <div className="text-2xl">📚</div>
              <div className="text-left">
                <h4 className="font-medium text-blue-900">Continue Learning</h4>
                <p className="text-sm text-blue-700">Resume your current courses</p>
              </div>
            </button>
            
            <button className="flex items-center space-x-3 p-4 bg-green-50 rounded-lg hover:bg-green-100 transition-colors">
              <div className="text-2xl">🎯</div>
              <div className="text-left">
                <h4 className="font-medium text-green-900">Set New Goal</h4>
                <p className="text-sm text-green-700">Create a learning objective</p>
              </div>
            </button>
            
            <button className="flex items-center space-x-3 p-4 bg-purple-50 rounded-lg hover:bg-purple-100 transition-colors">
              <div className="text-2xl">📊</div>
              <div className="text-left">
                <h4 className="font-medium text-purple-900">View Reports</h4>
                <p className="text-sm text-purple-700">Download progress reports</p>
              </div>
            </button>
          </div>
        </Card>

        {/* Motivational Footer */}
        <div className="mt-8 text-center">
          <div className="inline-flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-full">
            <span>🚀</span>
            <span className="font-medium">Keep up the great work!</span>
          </div>
        </div>
      </div>
    </div>
  );
}
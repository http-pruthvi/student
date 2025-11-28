'use client';

import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { AnalyticsDashboard } from '../../components/analytics/AnalyticsDashboard';
import { RealTimeUpdates } from '../../components/analytics/RealTimeUpdates';
import { ComparativeAnalytics } from '../../components/analytics/ComparativeAnalytics';
import { AdminAnalytics } from '../../components/analytics/AdminAnalytics';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';

export default function AnalyticsPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'dashboard' | 'comparative' | 'realtime' | 'admin'>('dashboard');
  const [selectedTimeframe, setSelectedTimeframe] = useState('monthly');

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="p-8 text-center">
          <h2 className="text-xl font-semibold mb-4">Authentication Required</h2>
          <p className="text-gray-600 mb-4">Please log in to view your analytics dashboard.</p>
          <Button onClick={() => window.location.href = '/auth/login'}>
            Log In
          </Button>
        </Card>
      </div>
    );
  }

  const isAdmin = (user as any).role === 'admin';

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Analytics</h1>
              <p className="text-gray-600 mt-1">
                Track your learning progress and insights
              </p>
            </div>
            
            {isAdmin && (
              <Badge variant="primary" size="lg">
                Admin View
              </Badge>
            )}
          </div>
        </div>

        {/* Navigation Tabs */}
        <Card className="p-4 mb-6">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                activeTab === 'dashboard'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              📊 Dashboard
            </button>
            
            <button
              onClick={() => setActiveTab('comparative')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                activeTab === 'comparative'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              📈 Comparative
            </button>
            
            <button
              onClick={() => setActiveTab('realtime')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                activeTab === 'realtime'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              ⚡ Real-time
            </button>
            
            {isAdmin && (
              <button
                onClick={() => setActiveTab('admin')}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  activeTab === 'admin'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                🔧 Admin
              </button>
            )}
          </div>
        </Card>

        {/* Content */}
        <div className="space-y-6">
          {activeTab === 'dashboard' && (
            <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
              <div className="xl:col-span-3">
                <AnalyticsDashboard 
                  userId={user.id} 
                  timeframe={selectedTimeframe}
                />
              </div>
              <div className="xl:col-span-1">
                <RealTimeUpdates 
                  userId={user.id}
                  maxUpdates={8}
                />
              </div>
            </div>
          )}

          {activeTab === 'comparative' && (
            <ComparativeAnalytics 
              userId={user.id} 
              timeframe={selectedTimeframe}
            />
          )}

          {activeTab === 'realtime' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <RealTimeUpdates 
                userId={user.id}
                maxUpdates={15}
              />
              <Card className="p-6">
                <h3 className="text-lg font-semibold mb-4">Live Activity Feed</h3>
                <div className="space-y-3">
                  <div className="flex items-center space-x-3 p-3 bg-green-50 rounded-lg">
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                    <div className="flex-1">
                      <p className="text-sm font-medium">Course completion detected</p>
                      <p className="text-xs text-gray-600">JavaScript Fundamentals - Module 3</p>
                    </div>
                    <span className="text-xs text-gray-500">2m ago</span>
                  </div>
                  
                  <div className="flex items-center space-x-3 p-3 bg-blue-50 rounded-lg">
                    <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                    <div className="flex-1">
                      <p className="text-sm font-medium">Skill level increased</p>
                      <p className="text-xs text-gray-600">React Development: Level 2 → 3</p>
                    </div>
                    <span className="text-xs text-gray-500">5m ago</span>
                  </div>
                  
                  <div className="flex items-center space-x-3 p-3 bg-purple-50 rounded-lg">
                    <div className="w-2 h-2 bg-purple-500 rounded-full animate-pulse"></div>
                    <div className="flex-1">
                      <p className="text-sm font-medium">Goal milestone reached</p>
                      <p className="text-xs text-gray-600">Frontend Developer Path - 75% complete</p>
                    </div>
                    <span className="text-xs text-gray-500">12m ago</span>
                  </div>
                </div>
              </Card>
            </div>
          )}

          {activeTab === 'admin' && isAdmin && (
            <AdminAnalytics timeframe={selectedTimeframe} />
          )}
        </div>

        {/* Quick Actions */}
        <Card className="p-6 mt-8">
          <h3 className="text-lg font-semibold mb-4">Quick Actions</h3>
          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" size="sm">
              📊 Generate Report
            </Button>
            <Button variant="secondary" size="sm">
              📧 Email Summary
            </Button>
            <Button variant="secondary" size="sm">
              🎯 Set Goals
            </Button>
            <Button variant="secondary" size="sm">
              📅 Schedule Review
            </Button>
            {isAdmin && (
              <>
                <Button variant="secondary" size="sm">
                  👥 User Management
                </Button>
                <Button variant="secondary" size="sm">
                  📈 System Health
                </Button>
              </>
            )}
          </div>
        </Card>

        {/* Help Section */}
        <Card className="p-6 mt-6 bg-blue-50 border-blue-200">
          <div className="flex items-start space-x-3">
            <div className="text-2xl">💡</div>
            <div>
              <h4 className="font-semibold text-blue-900 mb-2">Understanding Your Analytics</h4>
              <div className="text-sm text-blue-800 space-y-1">
                <p>• <strong>Dashboard:</strong> Overview of your learning progress and key metrics</p>
                <p>• <strong>Comparative:</strong> See how you compare with peers and industry benchmarks</p>
                <p>• <strong>Real-time:</strong> Live updates on your learning activities and achievements</p>
                {isAdmin && (
                  <p>• <strong>Admin:</strong> System-wide analytics and user management insights</p>
                )}
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
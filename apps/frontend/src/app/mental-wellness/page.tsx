'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Card, { CardBody } from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import { useAuth } from '@/contexts/AuthContext';

interface MentalWellnessEntry {
  id: string;
  user_id: string;
  mood: number;
  mood_description: string;
  journal_entry: string;
  activities: string[];
  stress_level: number;
  sleep_hours: number;
  water_intake: number;
  exercise_minutes: number;
  created_at: string;
  updated_at: string;
}

interface MoodStats {
  avg_mood: number;
  avg_stress: number;
  avg_sleep: number;
  total_entries: number;
}

interface MoodTrend {
  date: string;
  avg_mood: number;
  avg_stress: number;
}

const moodDescriptions = [
  'Very Sad', 'Sad', 'Low', 'Neutral', 'Okay', 
  'Good', 'Happy', 'Very Happy', 'Ecstatic', 'Overjoyed'
];

const stressDescriptions = [
  'Very Low', 'Low', 'Slightly Low', 'Neutral', 'Moderate',
  'High', 'Very High', 'Extremely High', 'Overwhelming', 'Unbearable'
];

export default function MentalWellnessPage() {
  const [entries, setEntries] = useState<MentalWellnessEntry[]>([]);
  const [stats, setStats] = useState<MoodStats | null>(null);
  const [trends, setTrends] = useState<MoodTrend[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    mood: 5,
    mood_description: 'Okay',
    journal_entry: '',
    activities: [] as string[],
    stress_level: 5,
    sleep_hours: 0,
    water_intake: 0,
    exercise_minutes: 0
  });
  const { isAuthenticated } = useAuth();
  const router = useRouter();

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/auth/login?redirect=/mental-wellness');
    }
  }, [isAuthenticated, router]);

  // Fetch data
  useEffect(() => {
    if (isAuthenticated) {
      Promise.all([fetchEntries(), fetchStats(), fetchTrends()]);
    }
  }, [isAuthenticated]);

  const fetchEntries = async () => {
    try {
      const response = await fetch('/api/mental-wellness?limit=5');
      
      if (!response.ok) {
        throw new Error('Failed to fetch entries');
      }
      
      const data = await response.json();
      setEntries(data.data);
    } catch (err) {
      console.error('Error fetching entries:', err);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await fetch('/api/mental-wellness/stats');
      
      if (!response.ok) {
        throw new Error('Failed to fetch stats');
      }
      
      const data = await response.json();
      setStats(data.data);
    } catch (err) {
      console.error('Error fetching stats:', err);
    }
  };

  const fetchTrends = async () => {
    try {
      const response = await fetch('/api/mental-wellness/trends');
      
      if (!response.ok) {
        throw new Error('Failed to fetch trends');
      }
      
      const data = await response.json();
      setTrends(data.data);
    } catch (err) {
      console.error('Error fetching trends:', err);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      setLoading(true);
      const response = await fetch('/api/mental-wellness', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });
      
      if (!response.ok) {
        throw new Error('Failed to save entry');
      }
      
      // Reset form and refresh data
      setFormData({
        mood: 5,
        mood_description: 'Okay',
        journal_entry: '',
        activities: [],
        stress_level: 5,
        sleep_hours: 0,
        water_intake: 0,
        exercise_minutes: 0
      });
      setShowForm(false);
      
      // Refresh all data
      await Promise.all([fetchEntries(), fetchStats(), fetchTrends()]);
    } catch (err) {
      setError('Failed to save entry');
      console.error('Error saving entry:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleMoodChange = (value: number) => {
    setFormData({
      ...formData,
      mood: value,
      mood_description: moodDescriptions[value - 1] || 'Neutral'
    });
  };

  const handleStressChange = (value: number) => {
    setFormData({
      ...formData,
      stress_level: value
    });
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (!isAuthenticated) {
    return null; // Will redirect
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center mb-10">
          <h1 className="text-3xl font-bold text-gray-900 sm:text-4xl">
            Mental Wellness Space
          </h1>
          <p className="mt-3 text-xl text-gray-500">
            Track your mood, journal your thoughts, and monitor your wellness journey
          </p>
        </div>

        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-red-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-red-800">{error}</h3>
              </div>
            </div>
          </div>
        )}

        {/* Stats Overview */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <Card className="bg-gradient-to-r from-blue-500 to-blue-600 text-white">
              <CardBody className="p-6">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <svg className="h-8 w-8 text-blue-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-blue-100">Average Mood</p>
                    <p className="text-2xl font-semibold">{stats.avg_mood ? stats.avg_mood.toFixed(1) : '0.0'}/10</p>
                  </div>
                </div>
              </CardBody>
            </Card>
            
            <Card className="bg-gradient-to-r from-red-500 to-red-600 text-white">
              <CardBody className="p-6">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <svg className="h-8 w-8 text-red-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-red-100">Average Stress</p>
                    <p className="text-2xl font-semibold">{stats.avg_stress ? stats.avg_stress.toFixed(1) : '0.0'}/10</p>
                  </div>
                </div>
              </CardBody>
            </Card>
            
            <Card className="bg-gradient-to-r from-green-500 to-green-600 text-white">
              <CardBody className="p-6">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <svg className="h-8 w-8 text-green-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                    </svg>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-green-100">Avg Sleep</p>
                    <p className="text-2xl font-semibold">{stats.avg_sleep ? stats.avg_sleep.toFixed(1) : '0.0'} hrs</p>
                  </div>
                </div>
              </CardBody>
            </Card>
            
            <Card className="bg-gradient-to-r from-purple-500 to-purple-600 text-white">
              <CardBody className="p-6">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <svg className="h-8 w-8 text-purple-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                    </svg>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-purple-100">Entries</p>
                    <p className="text-2xl font-semibold">{stats.total_entries || 0}</p>
                  </div>
                </div>
              </CardBody>
            </Card>
          </div>
        )}

        {/* Mood Trends Chart */}
        {trends.length > 0 && (
          <Card className="mb-8">
            <CardBody className="p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Mood Trends (Last 7 Days)</h2>
              <div className="h-64 flex items-end space-x-2">
                {trends.map((trend, index) => (
                  <div key={index} className="flex flex-col items-center flex-1">
                    <div className="flex items-end justify-center h-40 w-full">
                      <div 
                        className="w-3/4 bg-blue-500 rounded-t hover:bg-blue-600 transition-colors"
                        style={{ height: `${(trend.avg_mood / 10) * 100}%` }}
                        title={`Mood: ${trend.avg_mood.toFixed(1)}`}
                      ></div>
                      <div 
                        className="w-3/4 bg-red-500 rounded-t hover:bg-red-600 transition-colors ml-1"
                        style={{ height: `${(trend.avg_stress / 10) * 100}%` }}
                        title={`Stress: ${trend.avg_stress.toFixed(1)}`}
                      ></div>
                    </div>
                    <div className="text-xs text-gray-500 mt-2">
                      {new Date(trend.date).toLocaleDateString('en-US', { weekday: 'short' })}
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex justify-center mt-4 space-x-4">
                <div className="flex items-center">
                  <div className="w-4 h-4 bg-blue-500 rounded"></div>
                  <span className="text-sm text-gray-600 ml-2">Mood</span>
                </div>
                <div className="flex items-center">
                  <div className="w-4 h-4 bg-red-500 rounded"></div>
                  <span className="text-sm text-gray-600 ml-2">Stress</span>
                </div>
              </div>
            </CardBody>
          </Card>
        )}

        {/* Quick Log Entry */}
        <Card className="mb-8">
          <CardBody className="p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold text-gray-900">Quick Log Entry</h2>
              <Button onClick={() => setShowForm(!showForm)}>
                {showForm ? 'Cancel' : 'Log Entry'}
              </Button>
            </div>
            
            {showForm && (
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Mood Slider */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    How are you feeling today? ({formData.mood}/10 - {formData.mood_description})
                  </label>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={formData.mood}
                    onChange={(e) => handleMoodChange(parseInt(e.target.value))}
                    className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                  />
                  <div className="flex justify-between text-xs text-gray-500 mt-1">
                    <span>Very Sad</span>
                    <span>Neutral</span>
                    <span>Overjoyed</span>
                  </div>
                </div>
                
                {/* Stress Level */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Stress Level ({formData.stress_level}/10 - {stressDescriptions[formData.stress_level - 1] || 'Neutral'})
                  </label>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={formData.stress_level}
                    onChange={(e) => handleStressChange(parseInt(e.target.value))}
                    className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                  />
                  <div className="flex justify-between text-xs text-gray-500 mt-1">
                    <span>Very Low</span>
                    <span>Neutral</span>
                    <span>Unbearable</span>
                  </div>
                </div>
                
                {/* Journal Entry */}
                <div>
                  <label htmlFor="journal_entry" className="block text-sm font-medium text-gray-700 mb-2">
                    Journal Entry (Optional)
                  </label>
                  <textarea
                    id="journal_entry"
                    rows={3}
                    value={formData.journal_entry}
                    onChange={(e) => setFormData({...formData, journal_entry: e.target.value})}
                    className="w-full rounded-lg border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                    placeholder="Write down your thoughts, feelings, or anything on your mind..."
                  ></textarea>
                </div>
                
                {/* Activities */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Activities (Optional)
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                    {['Meditation', 'Exercise', 'Reading', 'Walking', 'Listening to Music', 'Socializing'].map((activity) => (
                      <label key={activity} className="inline-flex items-center">
                        <input
                          type="checkbox"
                          checked={formData.activities.includes(activity)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setFormData({...formData, activities: [...formData.activities, activity]});
                            } else {
                              setFormData({...formData, activities: formData.activities.filter(a => a !== activity)});
                            }
                          }}
                          className="rounded border-gray-300 text-blue-600 shadow-sm focus:border-blue-300 focus:ring focus:ring-blue-200 focus:ring-opacity-50"
                        />
                        <span className="ml-2 text-sm text-gray-700">{activity}</span>
                      </label>
                    ))}
                  </div>
                </div>
                
                {/* Wellness Metrics */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label htmlFor="sleep_hours" className="block text-sm font-medium text-gray-700 mb-1">
                      Sleep Hours
                    </label>
                    <input
                      type="number"
                      id="sleep_hours"
                      min="0"
                      max="24"
                      step="0.5"
                      value={formData.sleep_hours}
                      onChange={(e) => setFormData({...formData, sleep_hours: parseFloat(e.target.value) || 0})}
                      className="w-full rounded-lg border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                    />
                  </div>
                  
                  <div>
                    <label htmlFor="water_intake" className="block text-sm font-medium text-gray-700 mb-1">
                      Water Intake (L)
                    </label>
                    <input
                      type="number"
                      id="water_intake"
                      min="0"
                      max="10"
                      step="0.1"
                      value={formData.water_intake}
                      onChange={(e) => setFormData({...formData, water_intake: parseFloat(e.target.value) || 0})}
                      className="w-full rounded-lg border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                    />
                  </div>
                  
                  <div>
                    <label htmlFor="exercise_minutes" className="block text-sm font-medium text-gray-700 mb-1">
                      Exercise (min)
                    </label>
                    <input
                      type="number"
                      id="exercise_minutes"
                      min="0"
                      max="300"
                      value={formData.exercise_minutes}
                      onChange={(e) => setFormData({...formData, exercise_minutes: parseInt(e.target.value) || 0})}
                      className="w-full rounded-lg border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                    />
                  </div>
                </div>
                
                <div className="flex justify-end">
                  <Button type="submit" disabled={loading}>
                    {loading ? 'Saving...' : 'Save Entry'}
                  </Button>
                </div>
              </form>
            )}
          </CardBody>
        </Card>

        {/* Recent Entries */}
        <Card>
          <CardBody className="p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Recent Entries</h2>
            
            {entries.length === 0 ? (
              <div className="text-center py-8">
                <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <h3 className="mt-2 text-sm font-medium text-gray-900">No entries yet</h3>
                <p className="mt-1 text-sm text-gray-500">
                  Get started by logging your first mental wellness entry.
                </p>
                <div className="mt-6">
                  <Button onClick={() => setShowForm(true)}>
                    Log Your First Entry
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {entries.map((entry) => (
                  <div key={entry.id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50">
                    <div className="flex justify-between">
                      <div>
                        <div className="flex items-center">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                            Mood: {entry.mood}/10
                          </span>
                          <span className="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                            Stress: {entry.stress_level}/10
                          </span>
                        </div>
                        <p className="mt-2 text-sm text-gray-600">
                          {entry.mood_description}
                        </p>
                      </div>
                      <div className="text-sm text-gray-500">
                        {formatDate(entry.created_at)}
                      </div>
                    </div>
                    
                    {entry.journal_entry && (
                      <p className="mt-3 text-gray-700 line-clamp-2">
                        {entry.journal_entry}
                      </p>
                    )}
                    
                    {entry.activities && entry.activities.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1">
                        {entry.activities.map((activity, index) => (
                          <span key={index} className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                            {activity}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
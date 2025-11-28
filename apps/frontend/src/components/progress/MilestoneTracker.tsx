'use client';

import React, { useState, useEffect } from 'react';
import Card from '../ui/Card';
import ProgressBar from '../ui/ProgressBar';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Loading from '../ui/Loading';
import Alert from '../ui/Alert';
import { api } from '../../lib/api';

interface Milestone {
  id: string;
  title: string;
  description: string;
  target_value: number;
  current_value: number;
  unit: string;
  completed_at: string | null;
  due_date: string | null;
  priority: 'low' | 'medium' | 'high';
  metadata: any;
  created_at: string;
  updated_at: string;
}

interface MilestoneTrackerProps {
  userId: string;
  goalId?: string;
}

export const MilestoneTracker: React.FC<MilestoneTrackerProps> = ({ 
  userId, 
  goalId 
}) => {
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');
  const [newMilestone, setNewMilestone] = useState({
    title: '',
    description: '',
    targetValue: '',
    unit: 'count',
    dueDate: '',
    priority: 'medium' as 'low' | 'medium' | 'high'
  });

  useEffect(() => {
    fetchMilestones();
  }, [userId, goalId, filter]);

  const fetchMilestones = async () => {
    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams();
      if (goalId) params.append('goalId', goalId);
      if (filter === 'completed') params.append('completed', 'true');
      if (filter === 'active') params.append('completed', 'false');

      const response = await api.get(`/progress/milestones/${userId}?${params.toString()}`);
      if (response.data.success) {
        setMilestones(response.data.data);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load milestones');
    } finally {
      setLoading(false);
    }
  };

  const createMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const response = await api.post('/progress/milestones', {
        goalId,
        title: newMilestone.title,
        description: newMilestone.description,
        targetValue: parseInt(newMilestone.targetValue),
        unit: newMilestone.unit,
        dueDate: newMilestone.dueDate || null,
        priority: newMilestone.priority
      });

      if (response.data.success) {
        setNewMilestone({
          title: '',
          description: '',
          targetValue: '',
          unit: 'count',
          dueDate: '',
          priority: 'medium'
        });
        setShowCreateForm(false);
        fetchMilestones();
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create milestone');
    }
  };

  const updateMilestoneProgress = async (milestoneId: string, currentValue: number) => {
    try {
      const response = await api.put(`/progress/milestones/${milestoneId}`, {
        currentValue
      });

      if (response.data.success) {
        fetchMilestones();
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to update milestone');
    }
  };

  const getPriorityColor = (priority: string): string => {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'low': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getProgressPercentage = (current: number, target: number): number => {
    return Math.min(100, Math.round((current / target) * 100));
  };

  const isOverdue = (dueDate: string | null, completed: boolean): boolean => {
    if (!dueDate || completed) return false;
    return new Date(dueDate) < new Date();
  };

  const filteredMilestones = milestones.filter(milestone => {
    switch (filter) {
      case 'completed':
        return milestone.completed_at !== null;
      case 'active':
        return milestone.completed_at === null;
      default:
        return true;
    }
  });

  if (loading) {
    return (
      <Card className="p-6">
        <Loading />
        <div className="text-center text-gray-600 mt-4">Loading milestones...</div>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card className="p-4">
        <div className="flex justify-between items-center">
          <h3 className="text-lg font-semibold">Milestones</h3>
          <div className="flex items-center space-x-4">
            {/* Filter Buttons */}
            <div className="flex space-x-2">
              {(['all', 'active', 'completed'] as const).map((filterOption) => (
                <button
                  key={filterOption}
                  onClick={() => setFilter(filterOption)}
                  className={`px-3 py-1 text-sm rounded-full transition-colors ${
                    filter === filterOption
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  {filterOption.charAt(0).toUpperCase() + filterOption.slice(1)}
                </button>
              ))}
            </div>
            <Button
              onClick={() => setShowCreateForm(!showCreateForm)}
              variant="primary"
              size="sm"
            >
              {showCreateForm ? 'Cancel' : 'Add Milestone'}
            </Button>
          </div>
        </div>
      </Card>

      {/* Error Alert */}
      {error && (
        <Alert type="error" title="Error" message={error} />
      )}

      {/* Create Milestone Form */}
      {showCreateForm && (
        <Card className="p-6">
          <h4 className="font-semibold mb-4">Create New Milestone</h4>
          <form onSubmit={createMilestone} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Title *
                </label>
                <Input
                  type="text"
                  value={newMilestone.title}
                  onChange={(e) => setNewMilestone({ ...newMilestone, title: e.target.value })}
                  placeholder="Enter milestone title"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Target Value *
                </label>
                <Input
                  type="number"
                  value={newMilestone.targetValue}
                  onChange={(e) => setNewMilestone({ ...newMilestone, targetValue: e.target.value })}
                  placeholder="Enter target value"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description
              </label>
              <textarea
                value={newMilestone.description}
                onChange={(e) => setNewMilestone({ ...newMilestone, description: e.target.value })}
                placeholder="Enter milestone description"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                rows={3}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Unit
                </label>
                <select
                  value={newMilestone.unit}
                  onChange={(e) => setNewMilestone({ ...newMilestone, unit: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="count">Count</option>
                  <option value="hours">Hours</option>
                  <option value="days">Days</option>
                  <option value="points">Points</option>
                  <option value="percentage">Percentage</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Priority
                </label>
                <select
                  value={newMilestone.priority}
                  onChange={(e) => setNewMilestone({ ...newMilestone, priority: e.target.value as 'low' | 'medium' | 'high' })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Due Date
                </label>
                <Input
                  type="date"
                  value={newMilestone.dueDate}
                  onChange={(e) => setNewMilestone({ ...newMilestone, dueDate: e.target.value })}
                />
              </div>
            </div>

            <div className="flex justify-end space-x-3">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setShowCreateForm(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                Create Milestone
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Milestones List */}
      {filteredMilestones.length > 0 ? (
        <div className="space-y-4">
          {filteredMilestones.map((milestone) => {
            const progressPercentage = getProgressPercentage(milestone.current_value, milestone.target_value);
            const isCompleted = milestone.completed_at !== null;
            const overdue = isOverdue(milestone.due_date, isCompleted);

            return (
              <Card key={milestone.id} className="p-6">
                <div className="flex justify-between items-start mb-4">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-1">
                      <h4 className="font-semibold">{milestone.title}</h4>
                      <Badge 
                        variant="secondary" 
                        className={`text-xs ${getPriorityColor(milestone.priority)}`}
                      >
                        {milestone.priority}
                      </Badge>
                      {isCompleted && (
                        <Badge variant="success" className="text-xs">
                          Completed
                        </Badge>
                      )}
                      {overdue && (
                        <Badge variant="danger" className="text-xs">
                          Overdue
                        </Badge>
                      )}
                    </div>
                    {milestone.description && (
                      <p className="text-sm text-gray-600 mb-2">{milestone.description}</p>
                    )}
                    <div className="flex items-center space-x-4 text-sm text-gray-600">
                      <span>
                        {milestone.current_value} / {milestone.target_value} {milestone.unit}
                      </span>
                      {milestone.due_date && (
                        <span>
                          Due: {new Date(milestone.due_date).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="mb-4">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-sm font-medium">Progress</span>
                    <span className="text-sm text-gray-600">{progressPercentage}%</span>
                  </div>
                  <ProgressBar value={progressPercentage} />
                </div>

                {/* Update Progress */}
                {!isCompleted && (
                  <div className="flex items-center space-x-3">
                    <Input
                      type="number"
                      placeholder="Update progress"
                      className="flex-1"
                      min="0"
                      max={milestone.target_value}
                      onKeyPress={(e) => {
                        if (e.key === 'Enter') {
                          const value = parseInt((e.target as HTMLInputElement).value);
                          if (value >= 0 && value <= milestone.target_value) {
                            updateMilestoneProgress(milestone.id, value);
                            (e.target as HTMLInputElement).value = '';
                          }
                        }
                      }}
                    />
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        const input = document.querySelector(`input[placeholder="Update progress"]`) as HTMLInputElement;
                        if (input && input.value) {
                          const value = parseInt(input.value);
                          if (value >= 0 && value <= milestone.target_value) {
                            updateMilestoneProgress(milestone.id, value);
                            input.value = '';
                          }
                        }
                      }}
                    >
                      Update
                    </Button>
                  </div>
                )}

                {/* Completion Info */}
                {isCompleted && milestone.completed_at && (
                  <div className="mt-3 p-3 bg-green-50 rounded-lg">
                    <p className="text-sm text-green-700">
                      ✅ Completed on {new Date(milestone.completed_at).toLocaleDateString()}
                    </p>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      ) : (
        <Card className="p-6">
          <div className="text-center py-8 text-gray-500">
            <div className="text-4xl mb-2">🎯</div>
            <p>No milestones found</p>
            <p className="text-sm mt-1">
              {filter === 'all' 
                ? 'Create your first milestone to track your progress!' 
                : `No ${filter} milestones at this time.`
              }
            </p>
          </div>
        </Card>
      )}
    </div>
  );
};
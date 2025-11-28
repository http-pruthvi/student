'use client';

import React, { useState, useEffect, useRef } from 'react';
import Card from '../ui/Card';
import Badge from '../ui/Badge';
import { api } from '../../lib/api';

interface ProgressUpdate {
  id: string;
  userId: string;
  type: 'course_completion' | 'skill_improvement' | 'goal_achievement' | 'milestone_reached';
  title: string;
  description: string;
  value: number;
  previousValue?: number;
  timestamp: string;
  metadata?: {
    courseId?: string;
    skillName?: string;
    goalId?: string;
    milestoneId?: string;
  };
}

interface RealTimeUpdatesProps {
  userId: string;
  onUpdate?: (update: ProgressUpdate) => void;
  maxUpdates?: number;
}

export const RealTimeUpdates: React.FC<RealTimeUpdatesProps> = ({
  userId,
  onUpdate,
  maxUpdates = 10
}) => {
  const [updates, setUpdates] = useState<ProgressUpdate[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<number | null>(null);
  const reconnectAttempts = useRef(0);
  const maxReconnectAttempts = 5;

  useEffect(() => {
    connectWebSocket();
    fetchRecentUpdates();

    return () => {
      disconnectWebSocket();
    };
  }, [userId]);

  const connectWebSocket = () => {
    try {
      // In a real implementation, this would be your WebSocket server URL
      const wsUrl = `${process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:3001'}/progress-updates/${userId}`;
      wsRef.current = new WebSocket(wsUrl);

      wsRef.current.onopen = () => {
        setIsConnected(true);
        setError(null);
        reconnectAttempts.current = 0;
        console.log('WebSocket connected for real-time updates');
      };

      wsRef.current.onmessage = (event) => {
        try {
          const update: ProgressUpdate = JSON.parse(event.data);
          handleNewUpdate(update);
        } catch (err) {
          console.error('Error parsing WebSocket message:', err);
        }
      };

      wsRef.current.onclose = () => {
        setIsConnected(false);
        handleReconnect();
      };

      wsRef.current.onerror = (error) => {
        console.error('WebSocket error:', error);
        setError('Connection error occurred');
      };
    } catch (err) {
      console.error('Failed to connect WebSocket:', err);
      setError('Failed to establish real-time connection');
    }
  };

  const disconnectWebSocket = () => {
    if (reconnectTimeoutRef.current) {
      window.clearTimeout(reconnectTimeoutRef.current);
    }
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setIsConnected(false);
  };

  const handleReconnect = () => {
    if (reconnectAttempts.current < maxReconnectAttempts) {
      const delay = Math.pow(2, reconnectAttempts.current) * 1000; // Exponential backoff
      reconnectTimeoutRef.current = window.setTimeout(() => {
        reconnectAttempts.current++;
        connectWebSocket();
      }, delay) as unknown as number;
    } else {
      setError('Unable to maintain real-time connection');
    }
  };

  const fetchRecentUpdates = async () => {
    try {
      const response = await api.get(`/progress/updates/${userId}?limit=${maxUpdates}`);
      if (response.data.success) {
        setUpdates(response.data.data);
      }
    } catch (err) {
      console.error('Failed to fetch recent updates:', err);
    }
  };

  const handleNewUpdate = (update: ProgressUpdate) => {
    setUpdates(prev => {
      const newUpdates = [update, ...prev].slice(0, maxUpdates);
      return newUpdates;
    });

    // Call the callback if provided
    if (onUpdate) {
      onUpdate(update);
    }

    // Show browser notification if permission granted
    if (Notification.permission === 'granted') {
      new Notification(update.title, {
        body: update.description,
        icon: '/favicon.ico',
        tag: update.id
      });
    }
  };

  const requestNotificationPermission = async () => {
    if ('Notification' in window && Notification.permission === 'default') {
      await Notification.requestPermission();
    }
  };

  const getUpdateIcon = (type: string): string => {
    switch (type) {
      case 'course_completion': return '🎓';
      case 'skill_improvement': return '📈';
      case 'goal_achievement': return '🎯';
      case 'milestone_reached': return '🏆';
      default: return '📊';
    }
  };

  const getUpdateColor = (type: string): 'success' | 'primary' | 'warning' | 'info' => {
    switch (type) {
      case 'course_completion': return 'success';
      case 'skill_improvement': return 'primary';
      case 'goal_achievement': return 'warning';
      case 'milestone_reached': return 'info';
      default: return 'primary';
    }
  };

  const formatTimestamp = (timestamp: string): string => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  const getProgressChange = (update: ProgressUpdate): string => {
    if (update.previousValue !== undefined) {
      const change = update.value - update.previousValue;
      if (change > 0) {
        return `+${change}`;
      }
    }
    return '';
  };

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold">Real-Time Updates</h3>
        <div className="flex items-center space-x-2">
          <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`}></div>
          <span className="text-sm text-gray-600">
            {isConnected ? 'Connected' : 'Disconnected'}
          </span>
          {!isConnected && (
            <button
              onClick={connectWebSocket}
              className="text-xs text-blue-600 hover:text-blue-800"
            >
              Reconnect
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      {/* Notification Permission */}
      {Notification.permission === 'default' && (
        <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
          <div className="flex items-center justify-between">
            <p className="text-sm text-blue-700">Enable notifications for real-time updates</p>
            <button
              onClick={requestNotificationPermission}
              className="text-xs text-blue-600 hover:text-blue-800 font-medium"
            >
              Enable
            </button>
          </div>
        </div>
      )}

      {/* Updates List */}
      <div className="space-y-3 max-h-96 overflow-y-auto">
        {updates.length > 0 ? (
          updates.map((update) => (
            <div
              key={update.id}
              className="flex items-start space-x-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <div className="text-2xl">{getUpdateIcon(update.type)}</div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1">
                  <h4 className="text-sm font-medium text-gray-900 truncate">
                    {update.title}
                  </h4>
                  <div className="flex items-center space-x-2">
                    {getProgressChange(update) && (
                      <Badge variant="success" size="sm">
                        {getProgressChange(update)}
                      </Badge>
                    )}
                    <Badge variant={getUpdateColor(update.type)} size="sm">
                      {update.value}
                    </Badge>
                  </div>
                </div>
                <p className="text-xs text-gray-600 mb-1">{update.description}</p>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-500">
                    {formatTimestamp(update.timestamp)}
                  </span>
                  {update.metadata && (
                    <div className="flex space-x-1">
                      {update.metadata.courseId && (
                        <Badge variant="secondary" size="sm">Course</Badge>
                      )}
                      {update.metadata.skillName && (
                        <Badge variant="secondary" size="sm">Skill</Badge>
                      )}
                      {update.metadata.goalId && (
                        <Badge variant="secondary" size="sm">Goal</Badge>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-8 text-gray-500">
            <div className="text-4xl mb-2">📊</div>
            <p className="text-sm">No recent updates</p>
            <p className="text-xs mt-1">Your progress updates will appear here in real-time</p>
          </div>
        )}
      </div>

      {/* Load More */}
      {updates.length >= maxUpdates && (
        <div className="mt-4 text-center">
          <button
            onClick={fetchRecentUpdates}
            className="text-sm text-blue-600 hover:text-blue-800 font-medium"
          >
            Load more updates
          </button>
        </div>
      )}
    </Card>
  );
};
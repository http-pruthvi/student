'use client';

import React, { useState, useEffect } from 'react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';

interface Notification {
  id: string;
  notification_type: string;
  title: string;
  message: string;
  data: any;
  is_read: boolean;
  created_at: string;
  read_at?: string;
}

interface NotificationCenterProps {
  showUnreadOnly?: boolean;
  limit?: number;
  autoRefresh?: boolean;
}

export const NotificationCenter: React.FC<NotificationCenterProps> = ({
  showUnreadOnly = false,
  limit = 20,
  autoRefresh = true
}) => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    fetchNotifications();
    
    if (autoRefresh) {
      const interval = setInterval(fetchNotifications, 30000); // Refresh every 30 seconds
      return () => clearInterval(interval);
    }
  }, [showUnreadOnly, limit]);

  const fetchNotifications = async () => {
    try {
      const response = await fetch(
        `/api/gamification/notifications?unreadOnly=${showUnreadOnly}&limit=${limit}`,
        {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
        }
      );
      
      if (response.ok) {
        const data = await response.json();
        setNotifications(data.data);
        setUnreadCount(data.data.filter((n: Notification) => !n.is_read).length);
      }
    } catch (error) {
      console.error('Error fetching notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (notificationId: string) => {
    try {
      const response = await fetch(
        `/api/gamification/notifications/${notificationId}/read`,
        {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
        }
      );
      
      if (response.ok) {
        setNotifications(prev => 
          prev.map(n => 
            n.id === notificationId 
              ? { ...n, is_read: true, read_at: new Date().toISOString() }
              : n
          )
        );
        setUnreadCount(prev => Math.max(0, prev - 1));
      }
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  const getNotificationIcon = (type: string) => {
    const icons: { [key: string]: string } = {
      badge_earned: '🏅',
      achievement_unlocked: '🏆',
      milestone_reached: '🎯',
      leaderboard_position: '📊',
      points_earned: '⭐',
      streak_milestone: '🔥',
      course_completion: '🎓',
      skill_mastery: '💪'
    };
    return icons[type] || '🔔';
  };

  const getNotificationColor = (type: string) => {
    const colors: { [key: string]: string } = {
      badge_earned: 'border-l-yellow-500 bg-yellow-50',
      achievement_unlocked: 'border-l-green-500 bg-green-50',
      milestone_reached: 'border-l-purple-500 bg-purple-50',
      leaderboard_position: 'border-l-blue-500 bg-blue-50',
      points_earned: 'border-l-indigo-500 bg-indigo-50',
      streak_milestone: 'border-l-orange-500 bg-orange-50',
      course_completion: 'border-l-teal-500 bg-teal-50',
      skill_mastery: 'border-l-red-500 bg-red-50'
    };
    return colors[type] || 'border-l-gray-500 bg-gray-50';
  };

  const formatTimeAgo = (dateString: string) => {
    const now = new Date();
    const date = new Date(dateString);
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffInSeconds < 60) return 'Just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;
    
    return date.toLocaleDateString();
  };

  if (loading) {
    return (
      <Card className="p-6">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 rounded mb-4"></div>
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex space-x-3">
                <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                </div>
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
        <div className="flex items-center space-x-2">
          <h3 className="text-lg font-semibold text-gray-900">Notifications</h3>
          {unreadCount > 0 && (
            <Badge variant="primary" className="text-xs">
              {unreadCount} new
            </Badge>
          )}
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={fetchNotifications}
          disabled={loading}
        >
          Refresh
        </Button>
      </div>

      {notifications.length === 0 ? (
        <div className="text-center py-8">
          <div className="text-4xl mb-2">🔔</div>
          <p className="text-gray-500">No notifications yet</p>
          <p className="text-sm text-gray-400 mt-1">
            Complete activities to earn achievements and badges!
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((notification) => (
            <div
              key={notification.id}
              className={`p-4 rounded-lg border-l-4 cursor-pointer transition-all duration-200 hover:shadow-md ${
                getNotificationColor(notification.notification_type)
              } ${notification.is_read ? 'opacity-75' : ''}`}
              onClick={() => !notification.is_read && markAsRead(notification.id)}
            >
              <div className="flex items-start space-x-3">
                <div className="flex-shrink-0 text-2xl">
                  {getNotificationIcon(notification.notification_type)}
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-semibold text-gray-900">
                      {notification.title}
                    </h4>
                    <div className="flex items-center space-x-2">
                      {!notification.is_read && (
                        <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                      )}
                      <span className="text-xs text-gray-500">
                        {formatTimeAgo(notification.created_at)}
                      </span>
                    </div>
                  </div>
                  
                  <p className="text-sm text-gray-600 mt-1">
                    {notification.message}
                  </p>
                  
                  {/* Additional data display */}
                  {notification.data && Object.keys(notification.data).length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {notification.data.points && (
                        <Badge variant="secondary" className="text-xs">
                          +{notification.data.points} points
                        </Badge>
                      )}
                      {notification.data.badgeId && (
                        <Badge variant="secondary" className="text-xs">
                          New Badge
                        </Badge>
                      )}
                      {notification.data.achievementId && (
                        <Badge variant="secondary" className="text-xs">
                          Achievement
                        </Badge>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
};

interface NotificationBellProps {
  onClick?: () => void;
}

export const NotificationBell: React.FC<NotificationBellProps> = ({ onClick }) => {
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 60000); // Check every minute
    return () => clearInterval(interval);
  }, []);

  const fetchUnreadCount = async () => {
    try {
      const response = await fetch('/api/gamification/notifications?unreadOnly=true&limit=100', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setUnreadCount(data.data.length);
      }
    } catch (error) {
      console.error('Error fetching unread count:', error);
    }
  };

  return (
    <button
      onClick={onClick}
      className="relative p-2 text-gray-600 hover:text-gray-900 transition-colors duration-200"
    >
      <span className="text-xl">🔔</span>
      {unreadCount > 0 && (
        <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
          {unreadCount > 9 ? '9+' : unreadCount}
        </span>
      )}
    </button>
  );
};
'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import Navigation from '@/components/layout/Navigation';
import ProtectedRoute from '@/components/auth/ProtectedRoute';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Card, { CardBody } from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';

const SettingsPage: React.FC = () => {
  const router = useRouter();
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('general');
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // General settings
  const [generalSettings, setGeneralSettings] = useState({
    name: user?.name || '',
    email: user?.email || '',
    notifications: true,
  });

  // Theme settings
  const [themeSettings, setThemeSettings] = useState({
    theme: 'light', // light, dark, system
    colorScheme: 'blue', // blue, purple, green, teal, orange
    minimalMode: false,
  });

  // Notification preferences
  const [notificationSettings, setNotificationSettings] = useState({
    emailNotifications: true,
    pushNotifications: true,
    inAppNotifications: true,
    newsletter: false,
    updates: true,
  });

  // Privacy settings
  const [privacySettings, setPrivacySettings] = useState({
    profileVisibility: 'public', // public, friends, private
    activityVisibility: 'friends', // public, friends, private
    dataCollection: true,
  });

  // Account settings
  const [accountSettings, setAccountSettings] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  // Load settings from localStorage or API on component mount
  useEffect(() => {
    const loadSettings = () => {
      try {
        // Load theme settings
        const savedThemeSettings = localStorage.getItem('themeSettings');
        if (savedThemeSettings) {
          setThemeSettings(JSON.parse(savedThemeSettings));
        }

        // Load notification settings
        const savedNotificationSettings = localStorage.getItem('notificationSettings');
        if (savedNotificationSettings) {
          setNotificationSettings(JSON.parse(savedNotificationSettings));
        }

        // Load privacy settings
        const savedPrivacySettings = localStorage.getItem('privacySettings');
        if (savedPrivacySettings) {
          setPrivacySettings(JSON.parse(savedPrivacySettings));
        }
      } catch (error) {
        console.error('Failed to load settings:', error);
      }
    };

    loadSettings();
  }, []);

  // Save settings to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem('themeSettings', JSON.stringify(themeSettings));
  }, [themeSettings]);

  useEffect(() => {
    localStorage.setItem('notificationSettings', JSON.stringify(notificationSettings));
  }, [notificationSettings]);

  useEffect(() => {
    localStorage.setItem('privacySettings', JSON.stringify(privacySettings));
  }, [privacySettings]);

  const handleGeneralSettingsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setMessage(null);

    // Simulate API call
    setTimeout(() => {
      setIsLoading(false);
      setMessage({ type: 'success', text: 'General settings updated successfully!' });
    }, 1000);
  };

  const handleThemeSettingsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setMessage(null);

    // Apply theme changes
    document.documentElement.classList.remove('light', 'dark');
    if (themeSettings.theme === 'system') {
      const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      document.documentElement.classList.add(systemTheme);
    } else {
      document.documentElement.classList.add(themeSettings.theme);
    }

    // Apply color scheme
    document.documentElement.style.setProperty('--primary-color', getColorValue(themeSettings.colorScheme));

    setTimeout(() => {
      setIsLoading(false);
      setMessage({ type: 'success', text: 'Theme settings updated successfully!' });
    }, 1000);
  };

  const handleNotificationSettingsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setMessage(null);

    setTimeout(() => {
      setIsLoading(false);
      setMessage({ type: 'success', text: 'Notification preferences updated successfully!' });
    }, 1000);
  };

  const handlePrivacySettingsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setMessage(null);

    setTimeout(() => {
      setIsLoading(false);
      setMessage({ type: 'success', text: 'Privacy settings updated successfully!' });
    }, 1000);
  };

  const handleAccountSettingsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setMessage(null);

    // Validate password change
    if (accountSettings.newPassword && accountSettings.newPassword !== accountSettings.confirmPassword) {
      setIsLoading(false);
      setMessage({ type: 'error', text: 'New passwords do not match!' });
      return;
    }

    // Simulate API call
    setTimeout(() => {
      setIsLoading(false);
      setMessage({ type: 'success', text: 'Account settings updated successfully!' });
      // Reset password fields
      setAccountSettings({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });
    }, 1000);
  };

  const handleDeleteAccount = () => {
    if (window.confirm('Are you sure you want to delete your account? This action cannot be undone.')) {
      // Simulate account deletion
      logout();
      router.push('/');
    }
  };

  const getColorValue = (color: string) => {
    const colors: Record<string, string> = {
      blue: '#3b82f6',
      purple: '#8b5cf6',
      green: '#10b981',
      teal: '#14b8a6',
      orange: '#f97316',
    };
    return colors[color] || colors.blue;
  };

  const tabs = [
    { id: 'general', label: 'General', icon: '⚙️' },
    { id: 'theme', label: 'Theme', icon: '🎨' },
    { id: 'notifications', label: 'Notifications', icon: '🔔' },
    { id: 'privacy', label: 'Privacy', icon: '🔒' },
    { id: 'account', label: 'Account', icon: '👤' },
  ];

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50">
        <Navigation />
        
        <div className="max-w-6xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900">Settings</h1>
            <p className="mt-2 text-gray-600">Manage your account settings and preferences</p>
          </div>

          <div className="flex flex-col lg:flex-row gap-8">
            {/* Sidebar Navigation */}
            <div className="lg:w-1/4">
              <Card className="shadow-sm">
                <CardBody className="p-0">
                  <nav className="space-y-1">
                    {tabs.map((tab) => (
                      <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`w-full flex items-center px-4 py-3 text-left text-sm font-medium transition-colors ${
                          activeTab === tab.id
                            ? 'bg-blue-50 text-blue-700 border-l-4 border-blue-600'
                            : 'text-gray-700 hover:bg-gray-50'
                        }`}
                      >
                        <span className="mr-3 text-lg">{tab.icon}</span>
                        {tab.label}
                      </button>
                    ))}
                  </nav>
                </CardBody>
              </Card>

              <Card className="mt-6 shadow-sm">
                <CardBody className="p-4">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <div className="bg-gray-200 border-2 border-dashed rounded-xl w-16 h-16" />
                    </div>
                    <div className="ml-4">
                      <h3 className="text-sm font-medium text-gray-900">{user?.name}</h3>
                      <p className="text-sm text-gray-500">{user?.email}</p>
                    </div>
                  </div>
                </CardBody>
              </Card>
            </div>

            {/* Main Content */}
            <div className="lg:w-3/4">
              <Card className="shadow-sm">
                <CardBody className="p-6">
                  {message && (
                    <div className={`mb-6 p-4 rounded-lg ${message.type === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>
                      {message.text}
                    </div>
                  )}

                  {/* General Settings */}
                  {activeTab === 'general' && (
                    <div>
                      <h2 className="text-xl font-semibold text-gray-900 mb-6">General Settings</h2>
                      <form onSubmit={handleGeneralSettingsSubmit} className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <Input
                            label="Full Name"
                            type="text"
                            value={generalSettings.name}
                            onChange={(e) => setGeneralSettings({ ...generalSettings, name: e.target.value })}
                            placeholder="Enter your full name"
                          />
                          <Input
                            label="Email Address"
                            type="email"
                            value={generalSettings.email}
                            onChange={(e) => setGeneralSettings({ ...generalSettings, email: e.target.value })}
                            placeholder="Enter your email"
                            disabled
                          />
                        </div>

                        <div className="flex items-center justify-between pt-4 border-t border-gray-200">
                          <div>
                            <h3 className="text-sm font-medium text-gray-900">Email Notifications</h3>
                            <p className="text-sm text-gray-500">Receive email notifications for important updates</p>
                          </div>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input
                              type="checkbox"
                              checked={generalSettings.notifications}
                              onChange={(e) => setGeneralSettings({ ...generalSettings, notifications: e.target.checked })}
                              className="sr-only peer"
                            />
                            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                          </label>
                        </div>

                        <div className="flex justify-end">
                          <Button type="submit" disabled={isLoading}>
                            {isLoading ? 'Saving...' : 'Save Changes'}
                          </Button>
                        </div>
                      </form>
                    </div>
                  )}

                  {/* Theme Settings */}
                  {activeTab === 'theme' && (
                    <div>
                      <h2 className="text-xl font-semibold text-gray-900 mb-6">Theme Settings</h2>
                      <form onSubmit={handleThemeSettingsSubmit} className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Theme</label>
                            <div className="space-y-3">
                              {[
                                { value: 'light', label: 'Light' },
                                { value: 'dark', label: 'Dark' },
                                { value: 'system', label: 'System Default' },
                              ].map((option) => (
                                <label key={option.value} className="flex items-center">
                                  <input
                                    type="radio"
                                    name="theme"
                                    checked={themeSettings.theme === option.value}
                                    onChange={() => setThemeSettings({ ...themeSettings, theme: option.value })}
                                    className="h-4 w-4 text-blue-600 focus:ring-blue-500"
                                  />
                                  <span className="ml-3 text-sm text-gray-700">{option.label}</span>
                                </label>
                              ))}
                            </div>
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Color Scheme</label>
                            <div className="grid grid-cols-3 gap-3">
                              {[
                                { value: 'blue', label: 'Blue', color: 'bg-blue-500' },
                                { value: 'purple', label: 'Purple', color: 'bg-purple-500' },
                                { value: 'green', label: 'Green', color: 'bg-green-500' },
                                { value: 'teal', label: 'Teal', color: 'bg-teal-500' },
                                { value: 'orange', label: 'Orange', color: 'bg-orange-500' },
                              ].map((option) => (
                                <button
                                  key={option.value}
                                  type="button"
                                  onClick={() => setThemeSettings({ ...themeSettings, colorScheme: option.value })}
                                  className={`flex flex-col items-center p-3 rounded-lg border ${
                                    themeSettings.colorScheme === option.value
                                      ? 'border-blue-500 ring-2 ring-blue-200'
                                      : 'border-gray-200 hover:border-gray-300'
                                  }`}
                                >
                                  <div className={`w-8 h-8 rounded-full ${option.color} mb-2`}></div>
                                  <span className="text-xs text-gray-700">{option.label}</span>
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-4 border-t border-gray-200">
                          <div>
                            <h3 className="text-sm font-medium text-gray-900">Minimal Mode</h3>
                            <p className="text-sm text-gray-500">Simplify the interface for focused work</p>
                          </div>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input
                              type="checkbox"
                              checked={themeSettings.minimalMode}
                              onChange={(e) => setThemeSettings({ ...themeSettings, minimalMode: e.target.checked })}
                              className="sr-only peer"
                            />
                            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                          </label>
                        </div>

                        <div className="flex justify-end">
                          <Button type="submit" disabled={isLoading}>
                            {isLoading ? 'Saving...' : 'Save Changes'}
                          </Button>
                        </div>
                      </form>
                    </div>
                  )}

                  {/* Notification Preferences */}
                  {activeTab === 'notifications' && (
                    <div>
                      <h2 className="text-xl font-semibold text-gray-900 mb-6">Notification Preferences</h2>
                      <form onSubmit={handleNotificationSettingsSubmit} className="space-y-6">
                        <div className="space-y-4">
                          {[
                            { id: 'emailNotifications', label: 'Email Notifications', description: 'Receive important notifications via email' },
                            { id: 'pushNotifications', label: 'Push Notifications', description: 'Receive push notifications on your devices' },
                            { id: 'inAppNotifications', label: 'In-App Notifications', description: 'Receive notifications within the application' },
                            { id: 'newsletter', label: 'Newsletter', description: 'Receive our monthly newsletter with updates and tips' },
                            { id: 'updates', label: 'Product Updates', description: 'Receive notifications about new features and improvements' },
                          ].map((notification) => (
                            <div key={notification.id} className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0">
                              <div>
                                <h3 className="text-sm font-medium text-gray-900">{notification.label}</h3>
                                <p className="text-sm text-gray-500">{notification.description}</p>
                              </div>
                              <label className="relative inline-flex items-center cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={notificationSettings[notification.id as keyof typeof notificationSettings] as boolean}
                                  onChange={(e) => setNotificationSettings({ 
                                    ...notificationSettings, 
                                    [notification.id]: e.target.checked 
                                  })}
                                  className="sr-only peer"
                                />
                                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                              </label>
                            </div>
                          ))}
                        </div>

                        <div className="flex justify-end">
                          <Button type="submit" disabled={isLoading}>
                            {isLoading ? 'Saving...' : 'Save Changes'}
                          </Button>
                        </div>
                      </form>
                    </div>
                  )}

                  {/* Privacy Settings */}
                  {activeTab === 'privacy' && (
                    <div>
                      <h2 className="text-xl font-semibold text-gray-900 mb-6">Privacy Settings</h2>
                      <form onSubmit={handlePrivacySettingsSubmit} className="space-y-6">
                        <div className="space-y-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Profile Visibility</label>
                            <select
                              value={privacySettings.profileVisibility}
                              onChange={(e) => setPrivacySettings({ ...privacySettings, profileVisibility: e.target.value })}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            >
                              <option value="public">Public - Anyone can see your profile</option>
                              <option value="friends">Friends - Only your connections can see your profile</option>
                              <option value="private">Private - Only you can see your profile</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Activity Visibility</label>
                            <select
                              value={privacySettings.activityVisibility}
                              onChange={(e) => setPrivacySettings({ ...privacySettings, activityVisibility: e.target.value })}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            >
                              <option value="public">Public - Everyone can see your activity</option>
                              <option value="friends">Friends - Only your connections can see your activity</option>
                              <option value="private">Private - Only you can see your activity</option>
                            </select>
                          </div>

                          <div className="flex items-center justify-between pt-4 border-t border-gray-200">
                            <div>
                              <h3 className="text-sm font-medium text-gray-900">Data Collection</h3>
                              <p className="text-sm text-gray-500">Allow us to collect usage data to improve our service</p>
                            </div>
                            <label className="relative inline-flex items-center cursor-pointer">
                              <input
                                type="checkbox"
                                checked={privacySettings.dataCollection}
                                onChange={(e) => setPrivacySettings({ ...privacySettings, dataCollection: e.target.checked })}
                                className="sr-only peer"
                              />
                              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                            </label>
                          </div>
                        </div>

                        <div className="flex justify-end">
                          <Button type="submit" disabled={isLoading}>
                            {isLoading ? 'Saving...' : 'Save Changes'}
                          </Button>
                        </div>
                      </form>
                    </div>
                  )}

                  {/* Account Settings */}
                  {activeTab === 'account' && (
                    <div>
                      <h2 className="text-xl font-semibold text-gray-900 mb-6">Account Settings</h2>
                      <form onSubmit={handleAccountSettingsSubmit} className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <Input
                            label="Current Password"
                            type="password"
                            value={accountSettings.currentPassword}
                            onChange={(e) => setAccountSettings({ ...accountSettings, currentPassword: e.target.value })}
                            placeholder="Enter your current password"
                          />
                          <div></div>
                          <Input
                            label="New Password"
                            type="password"
                            value={accountSettings.newPassword}
                            onChange={(e) => setAccountSettings({ ...accountSettings, newPassword: e.target.value })}
                            placeholder="Enter your new password"
                          />
                          <Input
                            label="Confirm New Password"
                            type="password"
                            value={accountSettings.confirmPassword}
                            onChange={(e) => setAccountSettings({ ...accountSettings, confirmPassword: e.target.value })}
                            placeholder="Confirm your new password"
                          />
                        </div>

                        <div className="flex justify-end">
                          <Button type="submit" disabled={isLoading}>
                            {isLoading ? 'Saving...' : 'Change Password'}
                          </Button>
                        </div>
                      </form>

                      <div className="mt-12 pt-6 border-t border-gray-200">
                        <h3 className="text-lg font-medium text-gray-900 mb-4">Danger Zone</h3>
                        <div className="bg-red-50 rounded-lg p-4">
                          <div className="flex justify-between items-start">
                            <div>
                              <h4 className="font-medium text-red-800">Delete Account</h4>
                              <p className="text-sm text-red-700 mt-1">
                                Permanently delete your account and all associated data. This action cannot be undone.
                              </p>
                            </div>
                            <Button 
                              variant="danger" 
                              onClick={handleDeleteAccount}
                            >
                              Delete Account
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </CardBody>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
};

export default SettingsPage;
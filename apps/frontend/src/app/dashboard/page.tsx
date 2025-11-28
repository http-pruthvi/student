'use client';

import React from 'react';
import Navigation from '@/components/layout/Navigation';
import ProtectedRoute from '@/components/auth/ProtectedRoute';
import Card, { CardBody } from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import { useAuth } from '@/contexts/AuthContext';

const DashboardPage: React.FC = () => {
  const { user } = useAuth();

  const dashboardCards = [
    {
      title: 'Career Recommendations',
      description: 'Get AI-powered career guidance based on your profile and interests.',
      icon: (
        <svg className="h-8 w-8 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
        </svg>
      ),
      action: 'View Recommendations',
      href: '/recommendations',
      badge: 'New',
      badgeVariant: 'success' as const,
      delay: '0s',
    },
    {
      title: 'Learning Progress',
      description: 'Track your learning journey and skill development with detailed analytics.',
      icon: (
        <svg className="h-8 w-8 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
      ),
      action: 'View Progress',
      href: '/progress',
      badge: '75%',
      badgeVariant: 'info' as const,
      delay: '0.1s',
    },
    {
      title: 'Free Resources Hub',
      description: 'Access curated library of free courses, coding platforms, design tools, and more.',
      icon: (
        <svg className="h-8 w-8 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
        </svg>
      ),
      action: 'Explore Resources',
      href: '/resources',
      badge: '120+ Resources',
      badgeVariant: 'primary' as const,
      delay: '0.2s',
    },
    {
      title: 'AI Study Assistant',
      description: 'Get personalized help with your studies, explanations, and more with our AI assistant.',
      icon: (
        <svg className="h-8 w-8 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
        </svg>
      ),
      action: 'Start Learning',
      href: '/ai-study-assistant',
      badge: '24/7 Support',
      badgeVariant: 'success' as const,
      delay: '0.3s',
    },
    {
      title: 'Opportunities Board',
      description: 'Discover internships, hackathons, competitions, scholarships, and events tailored to your interests.',
      icon: (
        <svg className="h-8 w-8 text-yellow-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
        </svg>
      ),
      action: 'Explore Opportunities',
      href: '/opportunities',
      badge: '50+ Available',
      badgeVariant: 'primary' as const,
      delay: '0.4s',
    },
    {
      title: 'Documents Vault',
      description: 'Securely store and manage your certificates, mark sheets, ID proofs, and resumes.',
      icon: (
        <svg className="h-8 w-8 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      ),
      action: 'Manage Documents',
      href: '/documents',
      badge: 'Secure Storage',
      badgeVariant: 'success' as const,
      delay: '0.5s',
    },
    {
      title: 'Developer Tools',
      description: 'Access roadmaps, cheat sheets, DSA patterns, compilers, and system design resources.',
      icon: (
        <svg className="h-8 w-8 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
        </svg>
      ),
      action: 'Explore Tools',
      href: '/developer-tools',
      badge: 'Essential Resources',
      badgeVariant: 'primary' as const,
      delay: '0.6s',
    },
    {
      title: 'Mental Wellness Space',
      description: 'Track your mood, journal your thoughts, and monitor your wellness journey with personalized insights.',
      icon: (
        <svg className="h-8 w-8 text-pink-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
        </svg>
      ),
      action: 'Track Wellness',
      href: '/mental-wellness',
      badge: 'Self Care',
      badgeVariant: 'success' as const,
      delay: '0.7s',
    },
    {
      title: 'Community',
      description: 'Connect with peers, mentors, and industry experts in your field.',
      icon: (
        <svg className="h-8 w-8 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
      ),
      action: 'Join Community',
      href: '/community',
      badge: 'Active',
      badgeVariant: 'success' as const,
      delay: '0.8s',
    },
    {
      title: 'Mentorship',
      description: 'Connect with experienced mentors or guide aspiring students in their career journey.',
      icon: (
        <svg className="h-8 w-8 text-teal-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
        </svg>
      ),
      action: 'Explore Mentorship',
      href: '/mentorship',
      badge: 'Connect & Grow',
      badgeVariant: 'success' as const,
      delay: '0.85s',
    },
    {
      title: 'Scholarship Finder',
      description: 'Discover scholarships, grants, and funding opportunities tailored to your profile.',
      icon: (
        <svg className="h-8 w-8 text-pink-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      action: 'Find Scholarships',
      href: '/scholarships',
      badge: '52 Available',
      badgeVariant: 'primary' as const,
      delay: '0.9s',
    },
    {
      title: 'Career Goals',
      description: 'Set and track your career goals with personalized milestones and deadlines.',
      icon: (
        <svg className="h-8 w-8 text-yellow-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
        </svg>
      ),
      action: 'Set Goals',
      href: '/goals',
      badge: '3 Active',
      badgeVariant: 'primary' as const,
      delay: '1.0s',
    },
  ];

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50">
        <Navigation />

        <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
          {/* Welcome Section */}
          <div className="mb-12 animate-fade-in-up">
            <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl p-8 text-white shadow-xl">
              <h1 className="text-4xl font-bold mb-2">
                Welcome back, {user?.name || 'Student'}! 👋
              </h1>
              <p className="text-blue-100 text-lg">
                Ready to continue your learning journey? Let&apos;s explore what&apos;s new for you today.
              </p>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-12">
            {[
              { label: 'Courses Completed', value: '12', icon: '📚', color: 'bg-green-500', gradient: 'from-green-500 to-emerald-500' },
              { label: 'Skills Learned', value: '8', icon: '🎯', color: 'bg-blue-500', gradient: 'from-blue-500 to-cyan-500' },
              { label: 'Certificates Earned', value: '3', icon: '🏆', color: 'bg-yellow-500', gradient: 'from-yellow-500 to-orange-500' },
              { label: 'Study Streak', value: '15 days', icon: '🔥', color: 'bg-red-500', gradient: 'from-red-500 to-pink-500' },
            ].map((stat, index) => (
              <Card
                key={index}
                className="animate-fade-in-up group"
                style={{ animationDelay: `${index * 0.1}s` }}
                hover
                interactive
              >
                <CardBody className="p-6 text-center relative overflow-hidden">
                  <div className={`w-16 h-16 bg-gradient-to-r ${stat.gradient} rounded-2xl flex items-center justify-center text-white text-2xl mx-auto mb-4 shadow-lg group-hover:shadow-xl transition-all duration-300 group-hover:scale-110`}>
                    {stat.icon}
                  </div>
                  <div className="text-3xl font-bold text-gray-900 mb-2 group-hover:text-blue-600 transition-colors">{stat.value}</div>
                  <div className="text-sm text-gray-600 group-hover:text-gray-700 transition-colors">{stat.label}</div>

                  {/* Background decoration */}
                  <div className="absolute -top-4 -right-4 w-20 h-20 bg-gradient-to-r from-blue-400/10 to-purple-400/10 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                </CardBody>
              </Card>
            ))}
          </div>

          {/* Main Dashboard Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {dashboardCards.map((card, index) => (
              <Card
                key={index}
                className="animate-fade-in-up"
                style={{ animationDelay: card.delay }}
                hover
                gradient
              >
                <CardBody className="p-8">
                  <div className="flex items-start justify-between mb-4">
                    <div className="p-3 bg-gray-50 rounded-xl">
                      {card.icon}
                    </div>
                    <Badge variant={card.badgeVariant} size="sm">
                      {card.badge}
                    </Badge>
                  </div>

                  <h2 className="text-xl font-semibold text-gray-900 mb-3">
                    {card.title}
                  </h2>

                  <p className="text-gray-600 mb-6 leading-relaxed">
                    {card.description}
                  </p>

                  <Button
                    variant="gradient"
                    className="w-full"
                    icon={
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                      </svg>
                    }
                    iconPosition="right"
                  >
                    {card.action}
                  </Button>
                </CardBody>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
};

export default DashboardPage;
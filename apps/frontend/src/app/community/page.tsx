'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import ForumList from '../../components/community/ForumList';

const CommunityPage: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState('');

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">Community</h1>
          <p className="text-lg text-gray-600 mb-6">
            Connect with peers, share experiences, and get guidance from mentors in your field of interest.
          </p>

          {/* Quick Actions */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <Link href="/community/discussions/popular">
              <Card className="p-6 hover:shadow-lg transition-shadow cursor-pointer h-full">
                <div className="flex items-center space-x-4">
                  <div className="bg-blue-100 p-3 rounded-lg">
                    <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-1l-4 4z" />
                    </svg>
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">Popular Discussions</h3>
                    <p className="text-sm text-gray-600">See what&apos;s trending</p>
                  </div>
                </div>
              </Card>
            </Link>

            <Link href="/community/mentors">
              <Card className="p-6 hover:shadow-lg transition-shadow cursor-pointer h-full">
                <div className="flex items-center space-x-4">
                  <div className="bg-green-100 p-3 rounded-lg">
                    <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
                    </svg>
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">Find Mentors</h3>
                    <p className="text-sm text-gray-600">Connect with experts</p>
                  </div>
                </div>
              </Card>
            </Link>

            <Link href="/community/my-activity">
              <Card className="p-6 hover:shadow-lg transition-shadow cursor-pointer h-full">
                <div className="flex items-center space-x-4">
                  <div className="bg-purple-100 p-3 rounded-lg">
                    <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">My Activity</h3>
                    <p className="text-sm text-gray-600">Your posts & discussions</p>
                  </div>
                </div>
              </Card>
            </Link>
          </div>
        </div>

        {/* Community Values */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          <Card className="p-6 text-center hover:shadow-md transition-shadow">
            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Collaborative Learning</h3>
            <p className="text-gray-600 text-sm">Connect with peers to share knowledge and study together.</p>
          </Card>
          <Card className="p-6 text-center hover:shadow-md transition-shadow">
            <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Expert Guidance</h3>
            <p className="text-gray-600 text-sm">Get answers and advice from experienced mentors.</p>
          </Card>
          <Card className="p-6 text-center hover:shadow-md transition-shadow">
            <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Safe Environment</h3>
            <p className="text-gray-600 text-sm">A moderated space focused on professional growth.</p>
          </Card>
        </div>

        {/* Forums Section */}
        <div className="mb-12">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-semibold text-gray-900">Discussion Forums</h2>
            <Button variant="outline">
              View All Forums
            </Button>
          </div>

          <ForumList
            selectedCategory={selectedCategory}
            onCategoryChange={setSelectedCategory}
          />
        </div>

        {/* Community Guidelines */}
        <Card className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Community Guidelines</h3>
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-medium text-gray-900 mb-2">Be Respectful</h4>
              <p className="text-sm text-gray-600">
                Treat all community members with respect and kindness. Harassment, discrimination, or offensive behavior is not tolerated.
              </p>
            </div>
            <div>
              <h4 className="font-medium text-gray-900 mb-2">Stay On Topic</h4>
              <p className="text-sm text-gray-600">
                Keep discussions relevant to career development, education, and professional growth. Off-topic posts may be removed.
              </p>
            </div>
            <div>
              <h4 className="font-medium text-gray-900 mb-2">Share Knowledge</h4>
              <p className="text-sm text-gray-600">
                Share your experiences, insights, and knowledge to help others. Constructive feedback and advice are always welcome.
              </p>
            </div>
            <div>
              <h4 className="font-medium text-gray-900 mb-2">No Spam</h4>
              <p className="text-sm text-gray-600">
                Avoid posting spam, promotional content, or irrelevant links. Focus on meaningful contributions to discussions.
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default CommunityPage;
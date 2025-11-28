'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Card } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import MentorList from '../../../components/community/MentorList';
import MentorshipRequestModal from '../../../components/community/MentorshipRequestModal';

const MentorsPage: React.FC = () => {
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [selectedMentor, setSelectedMentor] = useState<{ id: number; name: string } | null>(null);

  const handleRequestMentorship = (mentorId: number) => {
    // In a real app, you'd fetch the mentor name
    setSelectedMentor({ id: mentorId, name: 'Mentor' });
    setShowRequestModal(true);
  };

  const handleRequestSuccess = () => {
    // Show success message or redirect
    alert('Mentorship request sent successfully!');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Breadcrumb */}
        <nav className="flex items-center space-x-2 text-sm text-gray-500 mb-6">
          <Link href="/community" className="hover:text-blue-600">
            Community
          </Link>
          <span>›</span>
          <span className="text-gray-900">Mentors</span>
        </nav>

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">Find Mentors</h1>
          <p className="text-lg text-gray-600 mb-6">
            Connect with experienced professionals who can guide you in your career journey.
          </p>
        </div>

        {/* How It Works */}
        <Card className="p-6 mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">How Mentorship Works</h2>
          <div className="grid md:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="bg-blue-100 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3">
                <span className="text-blue-600 font-bold">1</span>
              </div>
              <h3 className="font-medium text-gray-900 mb-2">Browse Mentors</h3>
              <p className="text-sm text-gray-600">
                Explore mentors by career field, experience, and expertise areas.
              </p>
            </div>
            <div className="text-center">
              <div className="bg-green-100 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3">
                <span className="text-green-600 font-bold">2</span>
              </div>
              <h3 className="font-medium text-gray-900 mb-2">Send Request</h3>
              <p className="text-sm text-gray-600">
                Send a personalized mentorship request explaining your goals.
              </p>
            </div>
            <div className="text-center">
              <div className="bg-purple-100 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3">
                <span className="text-purple-600 font-bold">3</span>
              </div>
              <h3 className="font-medium text-gray-900 mb-2">Start Learning</h3>
              <p className="text-sm text-gray-600">
                Once accepted, begin your mentorship journey with regular guidance.
              </p>
            </div>
          </div>
        </Card>

        {/* Mentorship Benefits */}
        <Card className="p-6 mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Benefits of Mentorship</h2>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <div className="flex items-start space-x-3">
                <div className="bg-green-100 p-1 rounded">
                  <svg className="w-4 h-4 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                </div>
                <div>
                  <h4 className="font-medium text-gray-900">Career Guidance</h4>
                  <p className="text-sm text-gray-600">Get personalized advice on career paths and decisions</p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="bg-green-100 p-1 rounded">
                  <svg className="w-4 h-4 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                </div>
                <div>
                  <h4 className="font-medium text-gray-900">Skill Development</h4>
                  <p className="text-sm text-gray-600">Learn industry-specific skills and best practices</p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="bg-green-100 p-1 rounded">
                  <svg className="w-4 h-4 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                </div>
                <div>
                  <h4 className="font-medium text-gray-900">Networking</h4>
                  <p className="text-sm text-gray-600">Build professional connections and expand your network</p>
                </div>
              </div>
            </div>
            <div className="space-y-3">
              <div className="flex items-start space-x-3">
                <div className="bg-green-100 p-1 rounded">
                  <svg className="w-4 h-4 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                </div>
                <div>
                  <h4 className="font-medium text-gray-900">Industry Insights</h4>
                  <p className="text-sm text-gray-600">Gain insider knowledge about industry trends and opportunities</p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="bg-green-100 p-1 rounded">
                  <svg className="w-4 h-4 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                </div>
                <div>
                  <h4 className="font-medium text-gray-900">Confidence Building</h4>
                  <p className="text-sm text-gray-600">Build confidence through encouragement and feedback</p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="bg-green-100 p-1 rounded">
                  <svg className="w-4 h-4 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                </div>
                <div>
                  <h4 className="font-medium text-gray-900">Goal Achievement</h4>
                  <p className="text-sm text-gray-600">Stay accountable and achieve your career goals faster</p>
                </div>
              </div>
            </div>
          </div>
        </Card>

        {/* Mentors List */}
        <MentorList onRequestMentorship={handleRequestMentorship} />

        {/* Become a Mentor CTA */}
        <Card className="p-6 mt-8 bg-gradient-to-r from-blue-50 to-purple-50 border-blue-200">
          <div className="text-center">
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Want to Become a Mentor?</h2>
            <p className="text-gray-600 mb-4">
              Share your expertise and help guide the next generation of professionals.
            </p>
            <Button className="bg-blue-600 hover:bg-blue-700">
              Apply to be a Mentor
            </Button>
          </div>
        </Card>

        {/* Mentorship Request Modal */}
        {selectedMentor && (
          <MentorshipRequestModal
            mentorId={selectedMentor.id}
            mentorName={selectedMentor.name}
            isOpen={showRequestModal}
            onClose={() => {
              setShowRequestModal(false);
              setSelectedMentor(null);
            }}
            onSuccess={handleRequestSuccess}
          />
        )}
      </div>
    </div>
  );
};

export default MentorsPage;
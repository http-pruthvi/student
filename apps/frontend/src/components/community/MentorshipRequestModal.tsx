'use client';

import React, { useState } from 'react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';

interface MentorshipRequestModalProps {
  mentorId: number;
  mentorName: string;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const MentorshipRequestModal: React.FC<MentorshipRequestModalProps> = ({
  mentorId,
  mentorName,
  isOpen,
  onClose,
  onSuccess
}) => {
  const [formData, setFormData] = useState({
    career_field: '',
    message: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const careerFields = [
    'Technology',
    'Healthcare',
    'Engineering',
    'Business',
    'Finance',
    'Arts & Creative',
    'Education',
    'Marketing',
    'Sales',
    'Operations',
    'Other'
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.career_field || !formData.message.trim()) {
      setError('Please fill in all fields');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/api/community/mentorship/request`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          mentor_id: mentorId,
          career_field: formData.career_field,
          message: formData.message.trim()
        }),
      });
      
      const data = await response.json();
      
      if (data.success) {
        setFormData({ career_field: '', message: '' });
        onSuccess();
        onClose();
      } else {
        setError(data.message || 'Failed to send mentorship request');
      }
    } catch (err) {
      setError('Failed to send mentorship request');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setFormData({ career_field: '', message: '' });
    setError(null);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-gray-900">
              Request Mentorship from {mentorName}
            </h2>
            <button
              onClick={handleClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="career_field" className="block text-sm font-medium text-gray-700 mb-1">
                Career Field of Interest
              </label>
              <select
                id="career_field"
                value={formData.career_field}
                onChange={(e) => setFormData(prev => ({ ...prev, career_field: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              >
                <option value="">Select a career field</option>
                {careerFields.map((field) => (
                  <option key={field} value={field.toLowerCase()}>
                    {field}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="message" className="block text-sm font-medium text-gray-700 mb-1">
                Introduction Message
              </label>
              <textarea
                id="message"
                value={formData.message}
                onChange={(e) => setFormData(prev => ({ ...prev, message: e.target.value }))}
                placeholder="Introduce yourself and explain why you're interested in mentorship. What are your goals and what kind of guidance are you looking for?"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                rows={6}
                maxLength={1000}
                required
              />
              <div className="text-xs text-gray-500 mt-1">
                {formData.message.length}/1000 characters
              </div>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
              <h4 className="text-sm font-medium text-blue-900 mb-2">Mentorship Guidelines</h4>
              <ul className="text-sm text-blue-800 space-y-1">
                <li>• Be clear about your career goals and expectations</li>
                <li>• Show genuine interest and commitment to learning</li>
                <li>• Respect your mentor&apos;s time and availability</li>
                <li>• Be open to feedback and constructive criticism</li>
                <li>• Maintain professional communication throughout</li>
              </ul>
            </div>

            <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
              <div className="flex">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="ml-3">
                  <h4 className="text-sm font-medium text-yellow-800">Please Note</h4>
                  <p className="text-sm text-yellow-700 mt-1">
                    Your mentorship request will be sent to {mentorName}. They will review your request and respond within a few days. Not all requests may be accepted due to capacity limitations.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end space-x-3 pt-4">
              <Button
                type="button"
                onClick={handleClose}
                variant="outline"
                disabled={loading}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={loading || !formData.career_field || !formData.message.trim()}
                className="bg-blue-600 hover:bg-blue-700"
              >
                {loading ? 'Sending Request...' : 'Send Request'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default MentorshipRequestModal;
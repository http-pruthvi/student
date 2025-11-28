'use client';

import React, { useState } from 'react';
import { Button } from '../ui/Button';

interface CreatePostModalProps {
  discussionId: number;
  parentPostId?: number;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const CreatePostModal: React.FC<CreatePostModalProps> = ({
  discussionId,
  parentPostId,
  isOpen,
  onClose,
  onSuccess
}) => {
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!content.trim()) {
      setError('Please enter your message');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/api/community/posts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          discussion_id: discussionId,
          parent_post_id: parentPostId || null,
          content: content.trim()
        }),
      });
      
      const data = await response.json();
      
      if (data.success) {
        setContent('');
        onSuccess();
        onClose();
      } else {
        setError(data.message || 'Failed to create post');
      }
    } catch (err) {
      setError('Failed to create post');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setContent('');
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
              {parentPostId ? 'Reply to Post' : 'Add Your Thoughts'}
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
              <label htmlFor="content" className="block text-sm font-medium text-gray-700 mb-1">
                {parentPostId ? 'Your Reply' : 'Your Message'}
              </label>
              <textarea
                id="content"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder={parentPostId 
                  ? "Write your reply..." 
                  : "Share your thoughts, experiences, or ask questions..."
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                rows={6}
                maxLength={2000}
              />
              <div className="text-xs text-gray-500 mt-1">
                {content.length}/2000 characters
              </div>
            </div>

            <div className="bg-gray-50 border border-gray-200 rounded-md p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-2">Posting Guidelines</h4>
              <ul className="text-sm text-gray-700 space-y-1">
                <li>• Be respectful and constructive</li>
                <li>• Stay relevant to the discussion topic</li>
                <li>• Provide helpful and accurate information</li>
                <li>• Avoid spam, self-promotion, or off-topic content</li>
              </ul>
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
                disabled={loading || !content.trim()}
                className="bg-blue-600 hover:bg-blue-700"
              >
                {loading ? 'Posting...' : parentPostId ? 'Post Reply' : 'Post Message'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default CreatePostModal;
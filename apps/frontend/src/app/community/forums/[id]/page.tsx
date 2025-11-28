'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Card } from '../../../../components/ui/Card';
import { Button } from '../../../../components/ui/Button';
import { Badge } from '../../../../components/ui/Badge';
import { Loading } from '../../../../components/ui/Loading';
import DiscussionList from '../../../../components/community/DiscussionList';
import CreateDiscussionModal from '../../../../components/community/CreateDiscussionModal';

interface Forum {
  id: number;
  name: string;
  description: string;
  category: string;
  career_field?: string;
  discussion_count: number;
  last_activity: string;
}

const ForumPage: React.FC = () => {
  const params = useParams();
  const router = useRouter();
  const forumId = parseInt(params.id as string);
  
  const [forum, setForum] = useState<Forum | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  useEffect(() => {
    if (forumId) {
      fetchForum();
    }
  }, [forumId]);

  const fetchForum = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/community/forums/${forumId}`);
      const data = await response.json();
      
      if (data.success) {
        setForum(data.data);
      } else {
        setError(data.message);
      }
    } catch (err) {
      setError('Failed to load forum');
    } finally {
      setLoading(false);
    }
  };

  const handleDiscussionCreated = () => {
    // Refresh the discussions list
    window.location.reload();
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'general': return 'bg-blue-100 text-blue-800';
      case 'career_field': return 'bg-green-100 text-green-800';
      case 'academic': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) return <Loading />;
  if (error) return <div className="text-red-600 p-4">{error}</div>;
  if (!forum) return <div className="text-gray-600 p-4">Forum not found</div>;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Breadcrumb */}
        <nav className="flex items-center space-x-2 text-sm text-gray-500 mb-6">
          <Link href="/community" className="hover:text-blue-600">
            Community
          </Link>
          <span>›</span>
          <span className="text-gray-900">{forum.name}</span>
        </nav>

        {/* Forum Header */}
        <Card className="p-6 mb-8">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center space-x-3 mb-3">
                <h1 className="text-2xl font-bold text-gray-900">{forum.name}</h1>
                <Badge className={getCategoryColor(forum.category)}>
                  {forum.category.replace('_', ' ')}
                </Badge>
                {forum.career_field && (
                  <Badge variant="secondary">
                    {forum.career_field}
                  </Badge>
                )}
              </div>
              
              <p className="text-gray-600 mb-4">{forum.description}</p>
              
              <div className="flex items-center space-x-6 text-sm text-gray-500">
                <span>{forum.discussion_count} discussions</span>
                <span>Last activity: {forum.last_activity ? new Date(forum.last_activity).toLocaleDateString() : 'No activity'}</span>
              </div>
            </div>
            
            <Button 
              onClick={() => setShowCreateModal(true)}
              className="bg-blue-600 hover:bg-blue-700"
            >
              Start Discussion
            </Button>
          </div>
        </Card>

        {/* Forum Rules */}
        <Card className="p-6 mb-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Forum Guidelines</h3>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="flex items-start space-x-2">
                <span className="text-green-500 mt-1">✓</span>
                <span className="text-sm text-gray-700">Stay relevant to the forum topic</span>
              </div>
              <div className="flex items-start space-x-2">
                <span className="text-green-500 mt-1">✓</span>
                <span className="text-sm text-gray-700">Be respectful and constructive</span>
              </div>
              <div className="flex items-start space-x-2">
                <span className="text-green-500 mt-1">✓</span>
                <span className="text-sm text-gray-700">Search before posting duplicates</span>
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-start space-x-2">
                <span className="text-red-500 mt-1">✗</span>
                <span className="text-sm text-gray-700">No spam or self-promotion</span>
              </div>
              <div className="flex items-start space-x-2">
                <span className="text-red-500 mt-1">✗</span>
                <span className="text-sm text-gray-700">No offensive or inappropriate content</span>
              </div>
              <div className="flex items-start space-x-2">
                <span className="text-red-500 mt-1">✗</span>
                <span className="text-sm text-gray-700">No personal attacks or harassment</span>
              </div>
            </div>
          </div>
        </Card>

        {/* Discussions */}
        <DiscussionList 
          forumId={forumId}
          onCreateDiscussion={() => setShowCreateModal(true)}
        />

        {/* Create Discussion Modal */}
        <CreateDiscussionModal
          forumId={forumId}
          isOpen={showCreateModal}
          onClose={() => setShowCreateModal(false)}
          onSuccess={handleDiscussionCreated}
        />
      </div>
    </div>
  );
};

export default ForumPage;
'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Card } from '../../../../components/ui/Card';
import { Button } from '../../../../components/ui/Button';
import { Badge } from '../../../../components/ui/Badge';
import { Loading } from '../../../../components/ui/Loading';
import PostList from '../../../../components/community/PostList';
import CreatePostModal from '../../../../components/community/CreatePostModal';

interface Discussion {
  id: number;
  forum_id: number;
  title: string;
  content: string;
  author_name: string;
  forum_name: string;
  is_pinned: boolean;
  is_locked: boolean;
  view_count: number;
  reply_count: number;
  like_count: number;
  user_liked: boolean;
  created_at: string;
  last_activity_at: string;
}

const DiscussionPage: React.FC = () => {
  const params = useParams();
  const discussionId = parseInt(params.id as string);
  
  const [discussion, setDiscussion] = useState<Discussion | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [replyToPostId, setReplyToPostId] = useState<number | undefined>();

  useEffect(() => {
    if (discussionId) {
      fetchDiscussion();
    }
  }, [discussionId]);

  const fetchDiscussion = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/community/discussions/${discussionId}`);
      const data = await response.json();
      
      if (data.success) {
        setDiscussion(data.data);
      } else {
        setError(data.message);
      }
    } catch (err) {
      setError('Failed to load discussion');
    } finally {
      setLoading(false);
    }
  };

  const handleLikeDiscussion = async () => {
    if (!discussion) return;
    
    try {
      const response = await fetch(`/api/community/discussions/${discussionId}/interact`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ type: 'like' }),
      });
      
      if (response.ok) {
        setDiscussion(prev => prev ? {
          ...prev,
          user_liked: !prev.user_liked,
          like_count: prev.user_liked ? prev.like_count - 1 : prev.like_count + 1
        } : null);
      }
    } catch (err) {
      console.error('Failed to like discussion:', err);
    }
  };

  const handleFollowDiscussion = async () => {
    try {
      const response = await fetch(`/api/community/discussions/${discussionId}/interact`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ type: 'follow' }),
      });
      
      if (response.ok) {
        // You might want to show a success message here
        console.log('Discussion follow status updated');
      }
    } catch (err) {
      console.error('Failed to follow discussion:', err);
    }
  };

  const handleReply = (parentPostId?: number) => {
    setReplyToPostId(parentPostId);
    setShowCreateModal(true);
  };

  const handlePostCreated = () => {
    // Refresh the posts list
    window.location.reload();
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);
    
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  if (loading) return <Loading />;
  if (error) return <div className="text-red-600 p-4">{error}</div>;
  if (!discussion) return <div className="text-gray-600 p-4">Discussion not found</div>;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Breadcrumb */}
        <nav className="flex items-center space-x-2 text-sm text-gray-500 mb-6">
          <Link href="/community" className="hover:text-blue-600">
            Community
          </Link>
          <span>›</span>
          <Link href={`/community/forums/${discussion.forum_id}`} className="hover:text-blue-600">
            {discussion.forum_name}
          </Link>
          <span>›</span>
          <span className="text-gray-900 truncate">{discussion.title}</span>
        </nav>

        {/* Discussion Header */}
        <Card className="p-6 mb-6">
          <div className="flex items-start justify-between mb-4">
            <div className="flex-1">
              <div className="flex items-center space-x-2 mb-3">
                {discussion.is_pinned && (
                  <Badge className="bg-yellow-100 text-yellow-800">
                    📌 Pinned
                  </Badge>
                )}
                {discussion.is_locked && (
                  <Badge className="bg-red-100 text-red-800">
                    🔒 Locked
                  </Badge>
                )}
              </div>
              
              <h1 className="text-2xl font-bold text-gray-900 mb-3">{discussion.title}</h1>
              
              <div className="flex items-center space-x-4 text-sm text-gray-500 mb-4">
                <div className="flex items-center space-x-2">
                  <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white text-sm font-medium">
                    {discussion.author_name.charAt(0).toUpperCase()}
                  </div>
                  <span>by {discussion.author_name}</span>
                </div>
                <span>•</span>
                <span>{formatTimeAgo(discussion.created_at)}</span>
                <span>•</span>
                <span>{discussion.view_count} views</span>
                <span>•</span>
                <span>{discussion.reply_count} replies</span>
              </div>
            </div>
          </div>

          {/* Discussion Content */}
          <div className="prose max-w-none mb-6">
            <p className="text-gray-800 whitespace-pre-wrap">{discussion.content}</p>
          </div>

          {/* Discussion Actions */}
          <div className="flex items-center justify-between pt-4 border-t border-gray-200">
            <div className="flex items-center space-x-4">
              <button
                onClick={handleLikeDiscussion}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-sm transition-colors ${
                  discussion.user_liked
                    ? 'bg-red-100 text-red-600'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                <span>{discussion.user_liked ? '❤️' : '🤍'}</span>
                <span>{discussion.like_count}</span>
              </button>

              <button
                onClick={handleFollowDiscussion}
                className="flex items-center space-x-2 px-4 py-2 rounded-lg text-sm bg-gray-100 text-gray-600 hover:bg-gray-200 transition-colors"
              >
                <span>🔔</span>
                <span>Follow</span>
              </button>

              <button className="flex items-center space-x-2 px-4 py-2 rounded-lg text-sm bg-gray-100 text-gray-600 hover:bg-gray-200 transition-colors">
                <span>📤</span>
                <span>Share</span>
              </button>
            </div>

            <div className="flex items-center space-x-2">
              <Button
                onClick={() => handleReply()}
                disabled={discussion.is_locked}
                className="bg-blue-600 hover:bg-blue-700"
              >
                {discussion.is_locked ? 'Discussion Locked' : 'Reply'}
              </Button>
            </div>
          </div>
        </Card>

        {/* Posts */}
        <PostList 
          discussionId={discussionId}
          onReply={handleReply}
        />

        {/* Create Post Modal */}
        <CreatePostModal
          discussionId={discussionId}
          parentPostId={replyToPostId}
          isOpen={showCreateModal}
          onClose={() => {
            setShowCreateModal(false);
            setReplyToPostId(undefined);
          }}
          onSuccess={handlePostCreated}
        />
      </div>
    </div>
  );
};

export default DiscussionPage;
'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Loading } from '../ui/Loading';

interface Discussion {
  id: number;
  title: string;
  content: string;
  author_name: string;
  is_pinned: boolean;
  is_locked: boolean;
  view_count: number;
  reply_count: number;
  like_count: number;
  user_liked: boolean;
  last_activity_at: string;
  created_at: string;
}

interface DiscussionListProps {
  forumId: number;
  onCreateDiscussion?: () => void;
}

const DiscussionList: React.FC<DiscussionListProps> = ({ forumId, onCreateDiscussion }) => {
  const [discussions, setDiscussions] = useState<Discussion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  useEffect(() => {
    fetchDiscussions();
  }, [forumId, page]);

  const fetchDiscussions = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/api/community/forums/${forumId}/discussions?page=${page}&limit=20`);
      const data = await response.json();
      
      if (data.success) {
        if (page === 1) {
          setDiscussions(data.data);
        } else {
          setDiscussions(prev => [...prev, ...data.data]);
        }
        setHasMore(data.data.length === 20);
      } else {
        setError(data.message);
      }
    } catch (err) {
      setError('Failed to load discussions');
    } finally {
      setLoading(false);
    }
  };

  const handleLikeDiscussion = async (discussionId: number) => {
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/api/community/discussions/${discussionId}/interact`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ type: 'like' }),
      });
      
      if (response.ok) {
        setDiscussions(prev => prev.map(discussion => 
          discussion.id === discussionId 
            ? { 
                ...discussion, 
                user_liked: !discussion.user_liked,
                like_count: discussion.user_liked 
                  ? discussion.like_count - 1 
                  : discussion.like_count + 1
              }
            : discussion
        ));
      }
    } catch (err) {
      console.error('Failed to like discussion:', err);
    }
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMinutes = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMinutes / 60);
    const diffDays = Math.floor(diffHours / 24);
    
    if (diffMinutes < 60) return `${diffMinutes}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  const truncateContent = (content: string, maxLength: number = 150) => {
    if (content.length <= maxLength) return content;
    return content.substring(0, maxLength) + '...';
  };

  if (loading && page === 1) return <Loading />;
  if (error) return <div className="text-red-600 p-4">{error}</div>;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-gray-900">Discussions</h2>
        <Button onClick={onCreateDiscussion} className="bg-blue-600 hover:bg-blue-700">
          Start Discussion
        </Button>
      </div>

      {/* Discussions List */}
      <div className="space-y-4">
        {discussions.map((discussion) => (
          <Card key={discussion.id} className="p-6 hover:shadow-md transition-shadow">
            <div className="flex items-start space-x-4">
              {/* Discussion Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center space-x-2 mb-2">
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
                
                <Link href={`/community/discussions/${discussion.id}`}>
                  <h3 className="text-lg font-semibold text-gray-900 hover:text-blue-600 cursor-pointer mb-2">
                    {discussion.title}
                  </h3>
                </Link>
                
                <p className="text-gray-600 text-sm mb-3">
                  {truncateContent(discussion.content)}
                </p>
                
                <div className="flex items-center space-x-4 text-sm text-gray-500">
                  <span>by {discussion.author_name}</span>
                  <span>•</span>
                  <span>{formatTimeAgo(discussion.created_at)}</span>
                  <span>•</span>
                  <span>{discussion.view_count} views</span>
                  <span>•</span>
                  <span>{discussion.reply_count} replies</span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-col items-center space-y-2">
                <button
                  onClick={() => handleLikeDiscussion(discussion.id)}
                  className={`flex items-center space-x-1 px-3 py-1 rounded-full text-sm transition-colors ${
                    discussion.user_liked
                      ? 'bg-red-100 text-red-600'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  <span>{discussion.user_liked ? '❤️' : '🤍'}</span>
                  <span>{discussion.like_count}</span>
                </button>
                
                <div className="text-xs text-gray-500 text-center">
                  Last activity<br />
                  {formatTimeAgo(discussion.last_activity_at)}
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Load More */}
      {hasMore && (
        <div className="text-center">
          <Button
            onClick={() => setPage(prev => prev + 1)}
            disabled={loading}
            variant="outline"
          >
            {loading ? 'Loading...' : 'Load More'}
          </Button>
        </div>
      )}

      {discussions.length === 0 && !loading && (
        <div className="text-center py-12">
          <div className="text-gray-500 mb-4">
            <svg className="mx-auto h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-3.582 8-8 8a8.959 8.959 0 01-4.906-1.471L3 21l2.529-5.094A8.959 8.959 0 013 12c0-4.418 3.582-8 8-8s8 3.582 8 8z" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No discussions yet</h3>
          <p className="text-gray-500 mb-4">Be the first to start a discussion in this forum!</p>
          <Button onClick={onCreateDiscussion} className="bg-blue-600 hover:bg-blue-700">
            Start First Discussion
          </Button>
        </div>
      )}
    </div>
  );
};

export default DiscussionList;
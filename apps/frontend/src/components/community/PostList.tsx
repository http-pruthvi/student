'use client';

import React, { useState, useEffect } from 'react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Loading } from '../ui/Loading';

interface Post {
  id: number;
  discussion_id: number;
  user_id: number;
  parent_post_id?: number;
  content: string;
  author_name: string;
  like_count: number;
  user_liked: boolean;
  reply_count: number;
  is_edited: boolean;
  created_at: string;
  depth?: number;
}

interface PostListProps {
  discussionId: number;
  onReply?: (parentPostId?: number) => void;
}

const PostList: React.FC<PostListProps> = ({ discussionId, onReply }) => {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedReplies, setExpandedReplies] = useState<Set<number>>(new Set());

  useEffect(() => {
    fetchPosts();
  }, [discussionId]);

  const fetchPosts = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/api/community/discussions/${discussionId}/posts`);
      const data = await response.json();
      
      if (data.success) {
        setPosts(data.data);
      } else {
        setError(data.message);
      }
    } catch (err) {
      setError('Failed to load posts');
    } finally {
      setLoading(false);
    }
  };

  const handleLikePost = async (postId: number) => {
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/api/community/posts/${postId}/interact`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ type: 'like' }),
      });
      
      if (response.ok) {
        setPosts(prev => prev.map(post => 
          post.id === postId 
            ? { 
                ...post, 
                user_liked: !post.user_liked,
                like_count: post.user_liked 
                  ? post.like_count - 1 
                  : post.like_count + 1
              }
            : post
        ));
      }
    } catch (err) {
      console.error('Failed to like post:', err);
    }
  };

  const toggleReplies = (postId: number) => {
    setExpandedReplies(prev => {
      const newSet = new Set(prev);
      if (newSet.has(postId)) {
        newSet.delete(postId);
      } else {
        newSet.add(postId);
      }
      return newSet;
    });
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

  const renderPost = (post: Post, depth: number = 0) => {
    const isReply = depth > 0;
    const marginLeft = depth * 24;
    
    return (
      <div key={post.id} style={{ marginLeft: `${marginLeft}px` }}>
        <Card className={`p-4 mb-4 ${isReply ? 'border-l-4 border-blue-200' : ''}`}>
          {/* Post Header */}
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white text-sm font-medium">
                {post.author_name.charAt(0).toUpperCase()}
              </div>
              <div>
                <span className="font-medium text-gray-900">{post.author_name}</span>
                <div className="text-xs text-gray-500">
                  {formatTimeAgo(post.created_at)}
                  {post.is_edited && <span className="ml-1">(edited)</span>}
                </div>
              </div>
            </div>
          </div>

          {/* Post Content */}
          <div className="mb-4">
            <p className="text-gray-800 whitespace-pre-wrap">{post.content}</p>
          </div>

          {/* Post Actions */}
          <div className="flex items-center space-x-4">
            <button
              onClick={() => handleLikePost(post.id)}
              className={`flex items-center space-x-1 px-3 py-1 rounded-full text-sm transition-colors ${
                post.user_liked
                  ? 'bg-red-100 text-red-600'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              <span>{post.user_liked ? '❤️' : '🤍'}</span>
              <span>{post.like_count}</span>
            </button>

            <Button
              onClick={() => onReply?.(post.id)}
              variant="outline"
              size="sm"
            >
              Reply
            </Button>

            {post.reply_count > 0 && (
              <button
                onClick={() => toggleReplies(post.id)}
                className="text-blue-600 text-sm hover:underline"
              >
                {expandedReplies.has(post.id) 
                  ? `Hide ${post.reply_count} replies` 
                  : `Show ${post.reply_count} replies`
                }
              </button>
            )}
          </div>
        </Card>

        {/* Render replies if expanded */}
        {expandedReplies.has(post.id) && (
          <div className="ml-6">
            {posts
              .filter(p => p.parent_post_id === post.id)
              .map(reply => renderPost(reply, depth + 1))
            }
          </div>
        )}
      </div>
    );
  };

  if (loading) return <Loading />;
  if (error) return <div className="text-red-600 p-4">{error}</div>;

  // Filter top-level posts (no parent)
  const topLevelPosts = posts.filter(post => !post.parent_post_id);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900">
          {posts.length} {posts.length === 1 ? 'Post' : 'Posts'}
        </h3>
        <Button onClick={() => onReply?.()} className="bg-blue-600 hover:bg-blue-700">
          Add Reply
        </Button>
      </div>

      {/* Posts */}
      <div>
        {topLevelPosts.map(post => renderPost(post, 0))}
      </div>

      {posts.length === 0 && (
        <div className="text-center py-12">
          <div className="text-gray-500 mb-4">
            <svg className="mx-auto h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-3.582 8-8 8a8.959 8.959 0 01-4.906-1.471L3 21l2.529-5.094A8.959 8.959 0 013 12c0-4.418 3.582-8 8-8s8 3.582 8 8z" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No posts yet</h3>
          <p className="text-gray-500 mb-4">Be the first to share your thoughts!</p>
          <Button onClick={() => onReply?.()} className="bg-blue-600 hover:bg-blue-700">
            Add First Post
          </Button>
        </div>
      )}
    </div>
  );
};

export default PostList;
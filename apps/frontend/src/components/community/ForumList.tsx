'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Loading } from '../ui/Loading';

interface Forum {
  id: number;
  name: string;
  description: string;
  category: string;
  career_field?: string;
  discussion_count: number;
  last_activity: string;
}

interface ForumListProps {
  selectedCategory?: string;
  onCategoryChange?: (category: string) => void;
}

const ForumList: React.FC<ForumListProps> = ({ selectedCategory, onCategoryChange }) => {
  const [forums, setForums] = useState<Forum[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const categories = [
    { value: '', label: 'All Categories' },
    { value: 'general', label: 'General' },
    { value: 'career_field', label: 'Career Fields' },
    { value: 'academic', label: 'Academic' }
  ];

  useEffect(() => {
    fetchForums();
  }, [selectedCategory]);

  const fetchForums = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (selectedCategory) {
        params.append('category', selectedCategory);
      }
      
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/api/community/forums?${params}`);
      const data = await response.json();
      
      if (data.success) {
        setForums(data.data);
      } else {
        setError(data.message);
      }
    } catch (err) {
      setError('Failed to load forums');
    } finally {
      setLoading(false);
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'general': return 'bg-blue-100 text-blue-800';
      case 'career_field': return 'bg-green-100 text-green-800';
      case 'academic': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const formatLastActivity = (dateString: string) => {
    if (!dateString) return 'No activity';
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    return date.toLocaleDateString();
  };

  if (loading) return <Loading />;
  if (error) return <div className="text-red-600 p-4">{error}</div>;

  return (
    <div className="space-y-6">
      {/* Category Filter */}
      <div className="flex flex-wrap gap-2">
        {categories.map((category) => (
          <button
            key={category.value}
            onClick={() => onCategoryChange?.(category.value)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              selectedCategory === category.value
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {category.label}
          </button>
        ))}
      </div>

      {/* Forums Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {forums.map((forum) => (
          <Link key={forum.id} href={`/community/forums/${forum.id}`}>
            <Card className="p-6 hover:shadow-lg transition-shadow cursor-pointer h-full">
              <div className="flex flex-col h-full">
                <div className="flex items-start justify-between mb-3">
                  <h3 className="text-lg font-semibold text-gray-900 line-clamp-2">
                    {forum.name}
                  </h3>
                  <Badge className={getCategoryColor(forum.category)}>
                    {forum.category.replace('_', ' ')}
                  </Badge>
                </div>
                
                <p className="text-gray-600 text-sm mb-4 flex-grow line-clamp-3">
                  {forum.description}
                </p>
                
                {forum.career_field && (
                  <div className="mb-3">
                    <Badge variant="outline" className="text-xs">
                      {forum.career_field}
                    </Badge>
                  </div>
                )}
                
                <div className="flex items-center justify-between text-sm text-gray-500 mt-auto">
                  <span>{forum.discussion_count} discussions</span>
                  <span>{formatLastActivity(forum.last_activity)}</span>
                </div>
              </div>
            </Card>
          </Link>
        ))}
      </div>

      {forums.length === 0 && (
        <div className="text-center py-12">
          <div className="text-gray-500 mb-4">
            <svg className="mx-auto h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-3.582 8-8 8a8.959 8.959 0 01-4.906-1.471L3 21l2.529-5.094A8.959 8.959 0 013 12c0-4.418 3.582-8 8-8s8 3.582 8 8z" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No forums found</h3>
          <p className="text-gray-500">
            {selectedCategory 
              ? 'No forums in this category yet.' 
              : 'No forums available at the moment.'
            }
          </p>
        </div>
      )}
    </div>
  );
};

export default ForumList;
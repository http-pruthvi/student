'use client';

import React, { useState, useEffect } from 'react';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Loading } from '../ui/Loading';

interface Mentor {
  id: number;
  user_id: number;
  user_name: string;
  user_email: string;
  bio: string;
  expertise_areas: string[];
  experience_years: number;
  max_mentees: number;
  current_mentees: number;
  is_available: boolean;
  rating: number;
  total_ratings: number;
}

interface MentorListProps {
  careerField?: string;
  onRequestMentorship?: (mentorId: number) => void;
}

const MentorList: React.FC<MentorListProps> = ({ careerField, onRequestMentorship }) => {
  const [mentors, setMentors] = useState<Mentor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState({
    career_field: careerField || '',
    available_only: true
  });

  useEffect(() => {
    fetchMentors();
  }, [filters]);

  const fetchMentors = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (filters.career_field) params.append('career_field', filters.career_field);
      if (filters.available_only) params.append('available_only', 'true');
      
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/api/community/mentors?${params}`);
      const data = await response.json();
      
      if (data.success) {
        setMentors(data.data);
      } else {
        setError(data.message);
      }
    } catch (err) {
      setError('Failed to load mentors');
    } finally {
      setLoading(false);
    }
  };

  const renderStars = (rating: number) => {
    const stars = [];
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 !== 0;
    
    for (let i = 0; i < fullStars; i++) {
      stars.push(<span key={i} className="text-yellow-400">★</span>);
    }
    
    if (hasHalfStar) {
      stars.push(<span key="half" className="text-yellow-400">☆</span>);
    }
    
    const emptyStars = 5 - Math.ceil(rating);
    for (let i = 0; i < emptyStars; i++) {
      stars.push(<span key={`empty-${i}`} className="text-gray-300">★</span>);
    }
    
    return stars;
  };

  const getAvailabilityColor = (mentor: Mentor) => {
    if (!mentor.is_available) return 'bg-red-100 text-red-800';
    if (mentor.current_mentees >= mentor.max_mentees) return 'bg-yellow-100 text-yellow-800';
    return 'bg-green-100 text-green-800';
  };

  const getAvailabilityText = (mentor: Mentor) => {
    if (!mentor.is_available) return 'Unavailable';
    if (mentor.current_mentees >= mentor.max_mentees) return 'Full';
    return 'Available';
  };

  if (loading) return <Loading />;
  if (error) return <div className="text-red-600 p-4">{error}</div>;

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="bg-white p-4 rounded-lg border">
        <h3 className="text-lg font-semibold mb-4">Find Mentors</h3>
        <div className="flex flex-wrap gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Career Field
            </label>
            <select
              value={filters.career_field}
              onChange={(e) => setFilters(prev => ({ ...prev, career_field: e.target.value }))}
              className="border border-gray-300 rounded-md px-3 py-2 text-sm"
            >
              <option value="">All Fields</option>
              <option value="technology">Technology</option>
              <option value="healthcare">Healthcare</option>
              <option value="engineering">Engineering</option>
              <option value="business">Business</option>
              <option value="finance">Finance</option>
              <option value="arts">Arts & Creative</option>
              <option value="education">Education</option>
            </select>
          </div>
          
          <div className="flex items-center">
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={filters.available_only}
                onChange={(e) => setFilters(prev => ({ ...prev, available_only: e.target.checked }))}
                className="rounded border-gray-300"
              />
              <span className="text-sm text-gray-700">Available only</span>
            </label>
          </div>
        </div>
      </div>

      {/* Mentors Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {mentors.map((mentor) => (
          <Card key={mentor.id} className="p-6">
            <div className="flex flex-col h-full">
              {/* Mentor Header */}
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 bg-blue-500 rounded-full flex items-center justify-center text-white text-lg font-medium">
                    {mentor.user_name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">{mentor.user_name}</h3>
                    <p className="text-sm text-gray-600">{mentor.experience_years} years experience</p>
                  </div>
                </div>
                <Badge className={getAvailabilityColor(mentor)}>
                  {getAvailabilityText(mentor)}
                </Badge>
              </div>

              {/* Rating */}
              <div className="flex items-center space-x-2 mb-3">
                <div className="flex">
                  {renderStars(mentor.rating)}
                </div>
                <span className="text-sm text-gray-600">
                  {mentor.rating.toFixed(1)} ({mentor.total_ratings} reviews)
                </span>
              </div>

              {/* Bio */}
              <p className="text-gray-700 text-sm mb-4 flex-grow line-clamp-3">
                {mentor.bio}
              </p>

              {/* Expertise Areas */}
              <div className="mb-4">
                <div className="flex flex-wrap gap-1">
                  {mentor.expertise_areas.slice(0, 3).map((area, index) => (
                    <Badge key={index} variant="outline" className="text-xs">
                      {area}
                    </Badge>
                  ))}
                  {mentor.expertise_areas.length > 3 && (
                    <Badge variant="outline" className="text-xs">
                      +{mentor.expertise_areas.length - 3} more
                    </Badge>
                  )}
                </div>
              </div>

              {/* Capacity */}
              <div className="mb-4">
                <div className="flex items-center justify-between text-sm text-gray-600">
                  <span>Mentees</span>
                  <span>{mentor.current_mentees}/{mentor.max_mentees}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2 mt-1">
                  <div 
                    className="bg-blue-600 h-2 rounded-full" 
                    style={{ width: `${(mentor.current_mentees / mentor.max_mentees) * 100}%` }}
                  ></div>
                </div>
              </div>

              {/* Action Button */}
              <Button
                onClick={() => onRequestMentorship?.(mentor.user_id)}
                disabled={!mentor.is_available || mentor.current_mentees >= mentor.max_mentees}
                className="w-full"
                variant={mentor.is_available && mentor.current_mentees < mentor.max_mentees ? 'default' : 'outline'}
              >
                {!mentor.is_available 
                  ? 'Unavailable'
                  : mentor.current_mentees >= mentor.max_mentees
                  ? 'Full Capacity'
                  : 'Request Mentorship'
                }
              </Button>
            </div>
          </Card>
        ))}
      </div>

      {mentors.length === 0 && (
        <div className="text-center py-12">
          <div className="text-gray-500 mb-4">
            <svg className="mx-auto h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No mentors found</h3>
          <p className="text-gray-500">
            {filters.career_field 
              ? `No mentors available in ${filters.career_field} at the moment.`
              : 'No mentors available at the moment.'
            }
          </p>
        </div>
      )}
    </div>
  );
};

export default MentorList;
'use client';

import { useState } from 'react';
import { Button, Card, CardBody } from '@/components/ui';

interface Course {
  id: string;
  title: string;
  description: string;
  category: string;
  difficulty: string;
  duration: number;
  modules: any[];
  prerequisites: string[];
  skills: string[];
  language: string;
  createdBy: string;
  ratings: any[];
  enrollmentCount?: number;
  averageRating?: number;
  isEnrolled?: boolean;
  progress?: number;
}

interface EnrollmentButtonProps {
  course: Course;
  onEnroll: () => void;
  loading: boolean;
}

export function EnrollmentButton({ course, onEnroll, loading }: EnrollmentButtonProps) {
  const [showConfirmation, setShowConfirmation] = useState(false);

  const handleEnrollClick = () => {
    if (course.prerequisites.length > 0) {
      setShowConfirmation(true);
    } else {
      onEnroll();
    }
  };

  const confirmEnrollment = () => {
    setShowConfirmation(false);
    onEnroll();
  };

  const formatDuration = (minutes: number) => {
    if (minutes < 60) {
      return `${minutes} minutes`;
    }
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours} hours`;
  };

  if (showConfirmation) {
    return (
      <Card className="w-80">
        <CardBody>
          <h3 className="text-lg font-semibold mb-4">Confirm Enrollment</h3>
          
          <div className="space-y-4 mb-6">
            <div>
              <h4 className="font-medium text-gray-900 mb-2">Course Details</h4>
              <div className="text-sm text-gray-600 space-y-1">
                <div>📚 {course.modules.length} lessons</div>
                <div>⏱️ {formatDuration(course.duration)}</div>
                <div>📊 {course.difficulty} level</div>
                <div>🌐 {course.language}</div>
              </div>
            </div>
            
            {course.prerequisites.length > 0 && (
              <div>
                <h4 className="font-medium text-gray-900 mb-2">Prerequisites</h4>
                <ul className="text-sm text-gray-600 space-y-1">
                  {course.prerequisites.map((prereq, index) => (
                    <li key={index} className="flex items-start">
                      <span className="text-red-500 mr-2">•</span>
                      {prereq}
                    </li>
                  ))}
                </ul>
                <p className="text-xs text-amber-600 mt-2 bg-amber-50 p-2 rounded">
                  ⚠️ Make sure you meet these prerequisites before enrolling
                </p>
              </div>
            )}
            
            <div>
              <h4 className="font-medium text-gray-900 mb-2">What you&apos;ll learn</h4>
              <div className="flex flex-wrap gap-1">
                {course.skills.slice(0, 4).map((skill, index) => (
                  <span key={index} className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                    {skill}
                  </span>
                ))}
                {course.skills.length > 4 && (
                  <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded">
                    +{course.skills.length - 4} more
                  </span>
                )}
              </div>
            </div>
          </div>
          
          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={() => setShowConfirmation(false)}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={confirmEnrollment}
              loading={loading}
              className="flex-1"
            >
              Confirm Enrollment
            </Button>
          </div>
        </CardBody>
      </Card>
    );
  }

  return (
    <div className="text-center">
      <Button
        variant="primary"
        size="lg"
        onClick={handleEnrollClick}
        loading={loading}
        className="w-full mb-4"
      >
        {loading ? 'Enrolling...' : 'Enroll Now'}
      </Button>
      
      <div className="text-sm text-gray-600 space-y-1">
        <div className="flex items-center justify-center gap-4">
          <span>📚 {course.modules.length} lessons</span>
          <span>⏱️ {formatDuration(course.duration)}</span>
        </div>
        <div className="flex items-center justify-center gap-4">
          <span>👥 {course.enrollmentCount || 0} students</span>
          {course.averageRating && (
            <span>⭐ {course.averageRating.toFixed(1)} rating</span>
          )}
        </div>
      </div>
      
      <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
        <div className="flex items-center justify-center text-green-800 text-sm">
          <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
          </svg>
          Free enrollment • Lifetime access • Certificate included
        </div>
      </div>
    </div>
  );
}
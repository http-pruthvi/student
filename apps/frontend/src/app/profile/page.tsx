'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Navigation from '@/components/layout/Navigation';
import ProtectedRoute from '@/components/auth/ProtectedRoute';
import { profileSchema, type ProfileFormData } from '@/lib/validations';
import { api, ApiError } from '@/lib/api';

const ACADEMIC_LEVELS = [
  { value: 'high_school', label: 'High School (9th-12th)' },
  { value: 'undergraduate', label: 'Undergraduate' },
  { value: 'postgraduate', label: 'Postgraduate' },
  { value: 'phd', label: 'PhD' },
  { value: 'professional', label: 'Professional Course' },
];

const SUBJECTS = [
  'Mathematics', 'Physics', 'Chemistry', 'Biology', 'Computer Science',
  'English', 'History', 'Geography', 'Economics', 'Political Science',
  'Psychology', 'Sociology', 'Philosophy', 'Arts', 'Commerce',
];

const INTERESTS = [
  'Technology', 'Healthcare', 'Education', 'Business', 'Arts & Design',
  'Science & Research', 'Social Work', 'Sports', 'Media & Communication',
  'Finance', 'Law', 'Engineering', 'Agriculture', 'Environment',
];

const CAREER_ASPIRATIONS = [
  'Software Engineer', 'Doctor', 'Teacher', 'Entrepreneur', 'Scientist',
  'Artist', 'Lawyer', 'Engineer', 'Consultant', 'Researcher',
  'Designer', 'Manager', 'Analyst', 'Writer', 'Social Worker',
];

const SUPPORTED_LANGUAGES = [
  { value: 'en', label: 'English' },
  { value: 'hi', label: 'Hindi (हिंदी)' },
  { value: 'bn', label: 'Bengali (বাংলা)' },
  { value: 'ta', label: 'Tamil (தமிழ்)' },
  { value: 'te', label: 'Telugu (తెలుగు)' },
  { value: 'mr', label: 'Marathi (मराठी)' },
  { value: 'kn', label: 'Kannada (ಕನ್ನಡ)' },
  { value: 'gu', label: 'Gujarati (ગુજરાતી)' },
  { value: 'ml', label: 'Malayalam (മലയാളം)' },
  { value: 'pa', label: 'Punjabi (ਪੰਜਾਬੀ)' },
];

const ProfilePage: React.FC = () => {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState<string>('');
  const [successMessage, setSuccessMessage] = useState<string>('');
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [selectedAspirations, setSelectedAspirations] = useState<string[]>([]);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
  });

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const token = localStorage.getItem('authToken');
        if (!token) {
          router.push('/auth/login');
          return;
        }

        const profile = await api.get('/profile');
        if (profile) {
          setValue('name', profile.name || '');
          setValue('age', profile.age || 0);
          setValue('academicLevel', profile.academicLevel || '');
          setValue('preferredLanguage', profile.preferredLanguage || 'en');
          
          setSelectedSubjects(profile.subjects || []);
          setSelectedInterests(profile.interests || []);
          setSelectedAspirations(profile.careerAspirations || []);
        }
      } catch (error) {
        console.error('Failed to load profile:', error);
      }
    };

    loadProfile();
  }, [router, setValue]);

  const handleMultiSelect = (
    value: string,
    selectedItems: string[],
    setSelectedItems: React.Dispatch<React.SetStateAction<string[]>>,
    fieldName: keyof ProfileFormData
  ) => {
    const newItems = selectedItems.includes(value)
      ? selectedItems.filter(item => item !== value)
      : [...selectedItems, value];
    
    setSelectedItems(newItems);
    setValue(fieldName, newItems as any);
  };

  const onSubmit = async (data: ProfileFormData) => {
    setIsLoading(true);
    setApiError('');
    setSuccessMessage('');

    try {
      const profileData = {
        ...data,
        subjects: selectedSubjects,
        interests: selectedInterests,
        careerAspirations: selectedAspirations,
      };

      await api.put('/profile', profileData);
      setSuccessMessage('Profile updated successfully!');
    } catch (error) {
      if (error instanceof ApiError) {
        setApiError(error.message);
      } else {
        setApiError('An unexpected error occurred. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50">
        <Navigation />
        
        <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
          <div className="bg-white shadow rounded-lg">
            <div className="px-6 py-4 border-b border-gray-200">
              <h1 className="text-2xl font-bold text-gray-900">Profile Settings</h1>
              <p className="mt-1 text-sm text-gray-600">
                Update your profile information to get personalized recommendations.
              </p>
            </div>
            
            <form onSubmit={handleSubmit(onSubmit)} className="px-6 py-6 space-y-6">
              {apiError && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
                  {apiError}
                </div>
              )}
              
              {successMessage && (
                <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded">
                  {successMessage}
                </div>
              )}
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Input
                  label="Full Name"
                  type="text"
                  placeholder="Enter your full name"
                  {...register('name')}
                  error={errors.name?.message}
                  required
                />
                
                <Input
                  label="Age"
                  type="number"
                  placeholder="Enter your age"
                  {...register('age', { valueAsNumber: true })}
                  error={errors.age?.message}
                  required
                />
                
                <div className="space-y-1">
                  <label className="block text-sm font-medium text-gray-700">
                    Academic Level <span className="text-red-500 ml-1">*</span>
                  </label>
                  <select
                    {...register('academicLevel')}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="">Select academic level</option>
                    {ACADEMIC_LEVELS.map((level) => (
                      <option key={level.value} value={level.value}>
                        {level.label}
                      </option>
                    ))}
                  </select>
                  {errors.academicLevel && (
                    <p className="text-sm text-red-600">{errors.academicLevel.message}</p>
                  )}
                </div>
                
                <div className="space-y-1">
                  <label className="block text-sm font-medium text-gray-700">
                    Preferred Language <span className="text-red-500 ml-1">*</span>
                  </label>
                  <select
                    {...register('preferredLanguage')}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    {SUPPORTED_LANGUAGES.map((lang) => (
                      <option key={lang.value} value={lang.value}>
                        {lang.label}
                      </option>
                    ))}
                  </select>
                  {errors.preferredLanguage && (
                    <p className="text-sm text-red-600">{errors.preferredLanguage.message}</p>
                  )}
                </div>
              </div>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Subjects of Interest <span className="text-red-500 ml-1">*</span>
                  </label>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    {SUBJECTS.map((subject) => (
                      <label key={subject} className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          checked={selectedSubjects.includes(subject)}
                          onChange={() => handleMultiSelect(subject, selectedSubjects, setSelectedSubjects, 'subjects')}
                          className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                        />
                        <span className="text-sm text-gray-700">{subject}</span>
                      </label>
                    ))}
                  </div>
                  {errors.subjects && (
                    <p className="text-sm text-red-600 mt-1">{errors.subjects.message}</p>
                  )}
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Areas of Interest <span className="text-red-500 ml-1">*</span>
                  </label>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    {INTERESTS.map((interest) => (
                      <label key={interest} className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          checked={selectedInterests.includes(interest)}
                          onChange={() => handleMultiSelect(interest, selectedInterests, setSelectedInterests, 'interests')}
                          className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                        />
                        <span className="text-sm text-gray-700">{interest}</span>
                      </label>
                    ))}
                  </div>
                  {errors.interests && (
                    <p className="text-sm text-red-600 mt-1">{errors.interests.message}</p>
                  )}
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Career Aspirations <span className="text-red-500 ml-1">*</span>
                  </label>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    {CAREER_ASPIRATIONS.map((aspiration) => (
                      <label key={aspiration} className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          checked={selectedAspirations.includes(aspiration)}
                          onChange={() => handleMultiSelect(aspiration, selectedAspirations, setSelectedAspirations, 'careerAspirations')}
                          className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                        />
                        <span className="text-sm text-gray-700">{aspiration}</span>
                      </label>
                    ))}
                  </div>
                  {errors.careerAspirations && (
                    <p className="text-sm text-red-600 mt-1">{errors.careerAspirations.message}</p>
                  )}
                </div>
              </div>
              
              <div className="flex justify-end space-x-4 pt-6 border-t border-gray-200">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => router.push('/dashboard')}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isLoading}
                >
                  {isLoading ? 'Saving...' : 'Save Profile'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
};

export default ProfilePage;
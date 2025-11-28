'use client';

import { useState, useEffect } from 'react';
import { useTranslation } from '@/hooks/useTranslation';
import { learningApi } from '@/lib/api';
import { Loading } from '@/components/ui';
import { CourseCatalog } from '@/components/learning/CourseCatalog';
import { CourseFilters } from '@/components/learning/CourseFilters';
import { SearchBar } from '@/components/learning/SearchBar';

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

interface Category {
  id: string;
  name: string;
  description: string;
}

export default function LearningPage() {
  const { t } = useTranslation('learning');
  const [courses, setCourses] = useState<Course[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedDifficulty, setSelectedDifficulty] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState('');
  const [sortBy, setSortBy] = useState('title');

  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    try {
      setLoading(true);
      const [coursesResponse, categoriesResponse] = await Promise.all([
        learningApi.getCourses(),
        learningApi.getCategories()
      ]);
      
      setCourses(coursesResponse.data || []);
      setCategories(categoriesResponse.data || []);
    } catch (error) {
      console.error('Failed to load learning data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    if (query.trim()) {
      try {
        const response = await learningApi.searchCourses(query);
        setCourses(response.data || []);
      } catch (error) {
        console.error('Search failed:', error);
      }
    } else {
      loadInitialData();
    }
  };

  const handleFilterChange = (filters: {
    category: string;
    difficulty: string;
    language: string;
    sortBy: string;
  }) => {
    setSelectedCategory(filters.category);
    setSelectedDifficulty(filters.difficulty);
    setSelectedLanguage(filters.language);
    setSortBy(filters.sortBy);
  };

  const filteredCourses = courses.filter(course => {
    if (selectedCategory && course.category !== selectedCategory) return false;
    if (selectedDifficulty && course.difficulty !== selectedDifficulty) return false;
    if (selectedLanguage && course.language !== selectedLanguage) return false;
    return true;
  }).sort((a, b) => {
    switch (sortBy) {
      case 'title':
        return a.title.localeCompare(b.title);
      case 'difficulty': {
        const difficultyOrder = { 'beginner': 1, 'intermediate': 2, 'advanced': 3 };
        return (difficultyOrder[a.difficulty as keyof typeof difficultyOrder] || 0) - 
               (difficultyOrder[b.difficulty as keyof typeof difficultyOrder] || 0);
      }
      case 'duration':
        return a.duration - b.duration;
      case 'rating':
        return (b.averageRating || 0) - (a.averageRating || 0);
      default:
        return 0;
    }
  });

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loading size="lg" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            {t('title')}
          </h1>
          <p className="text-gray-600">
            Discover courses and resources to advance your career
          </p>
        </div>

        {/* Search and Filters */}
        <div className="mb-8 space-y-4">
          <SearchBar 
            onSearch={handleSearch}
            placeholder="Search courses, skills, or topics..."
          />
          
          <CourseFilters
            categories={categories}
            onFilterChange={handleFilterChange}
            selectedCategory={selectedCategory}
            selectedDifficulty={selectedDifficulty}
            selectedLanguage={selectedLanguage}
            sortBy={sortBy}
          />
        </div>

        {/* Results Summary */}
        <div className="mb-6">
          <p className="text-gray-600">
            Showing {filteredCourses.length} course{filteredCourses.length !== 1 ? 's' : ''}
            {searchQuery && ` for "${searchQuery}"`}
          </p>
        </div>

        {/* Course Catalog */}
        <CourseCatalog 
          courses={filteredCourses}
          onCourseSelect={(courseId: string) => {
            window.location.href = `/learning/courses/${courseId}`;
          }}
        />
      </div>
    </div>
  );
}
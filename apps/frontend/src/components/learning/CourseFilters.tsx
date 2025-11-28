'use client';

import { Select, Button } from '@/components/ui';
import { useTranslation } from '@/hooks/useTranslation';

interface Category {
  id: string;
  name: string;
  description: string;
}

interface CourseFiltersProps {
  categories: Category[];
  onFilterChange: (filters: {
    category: string;
    difficulty: string;
    language: string;
    sortBy: string;
  }) => void;
  selectedCategory: string;
  selectedDifficulty: string;
  selectedLanguage: string;
  sortBy: string;
}

export function CourseFilters({
  categories,
  onFilterChange,
  selectedCategory,
  selectedDifficulty,
  selectedLanguage,
  sortBy
}: CourseFiltersProps) {
  const { t } = useTranslation('learning');

  const handleFilterChange = (key: string, value: string) => {
    const newFilters = {
      category: selectedCategory,
      difficulty: selectedDifficulty,
      language: selectedLanguage,
      sortBy,
      [key]: value
    };
    onFilterChange(newFilters);
  };

  const clearFilters = () => {
    onFilterChange({
      category: '',
      difficulty: '',
      language: '',
      sortBy: 'title'
    });
  };

  const hasActiveFilters = selectedCategory || selectedDifficulty || selectedLanguage;

  return (
    <div className="bg-white p-4 rounded-lg shadow-sm border">
      <div className="flex flex-wrap gap-4 items-center">
        {/* Category Filter */}
        <div className="min-w-[200px]">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            {t('filters.category')}
          </label>
          <Select
            value={selectedCategory}
            onChange={(e) => handleFilterChange('category', e.target.value)}
            options={[
              { value: '', label: t('filters.all') },
              ...categories.map(cat => ({ value: cat.id, label: cat.name }))
            ]}
          />
        </div>

        {/* Difficulty Filter */}
        <div className="min-w-[150px]">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            {t('filters.difficulty')}
          </label>
          <Select
            value={selectedDifficulty}
            onChange={(e) => handleFilterChange('difficulty', e.target.value)}
            options={[
              { value: '', label: t('filters.all') },
              { value: 'beginner', label: t('difficulty.beginner') },
              { value: 'intermediate', label: t('difficulty.intermediate') },
              { value: 'advanced', label: t('difficulty.advanced') }
            ]}
          />
        </div>

        {/* Language Filter */}
        <div className="min-w-[150px]">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            {t('filters.language')}
          </label>
          <Select
            value={selectedLanguage}
            onChange={(e) => handleFilterChange('language', e.target.value)}
            options={[
              { value: '', label: t('filters.all') },
              { value: 'en', label: 'English' },
              { value: 'hi', label: 'Hindi' },
              { value: 'bn', label: 'Bengali' },
              { value: 'ta', label: 'Tamil' },
              { value: 'te', label: 'Telugu' },
              { value: 'mr', label: 'Marathi' },
              { value: 'kn', label: 'Kannada' },
              { value: 'gu', label: 'Gujarati' },
              { value: 'ml', label: 'Malayalam' },
              { value: 'pa', label: 'Punjabi' }
            ]}
          />
        </div>

        {/* Sort By */}
        <div className="min-w-[150px]">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Sort By
          </label>
          <Select
            value={sortBy}
            onChange={(e) => handleFilterChange('sortBy', e.target.value)}
            options={[
              { value: 'title', label: 'Title' },
              { value: 'difficulty', label: 'Difficulty' },
              { value: 'duration', label: 'Duration' },
              { value: 'rating', label: 'Rating' }
            ]}
          />
        </div>

        {/* Clear Filters */}
        {hasActiveFilters && (
          <div className="flex items-end">
            <Button
              variant="outline"
              onClick={clearFilters}
              className="mb-0"
            >
              Clear Filters
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
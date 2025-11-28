import React, { useState, useEffect } from 'react';
import Card from '@/components/ui/Card';

interface FilterSidebarProps {
  filters: {
    state: string;
    category: string;
    branch: string;
    type: string;
  };
  onFilterChange: (filters: any) => void;
}

const FilterSidebar: React.FC<FilterSidebarProps> = ({ filters, onFilterChange }) => {
  const [localFilters, setLocalFilters] = useState(filters);

  // Update local filters when props change
  useEffect(() => {
    setLocalFilters(filters);
  }, [filters]);

  const handleFilterChange = (filterName: string, value: string) => {
    const newFilters = { ...localFilters, [filterName]: value };
    setLocalFilters(newFilters);
    onFilterChange(newFilters);
  };

  const clearFilters = () => {
    const clearedFilters = {
      state: '',
      category: '',
      branch: '',
      type: ''
    };
    setLocalFilters(clearedFilters);
    onFilterChange(clearedFilters);
  };

  // Mock data for filters
  const states = [
    'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
    'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka',
    'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram',
    'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu',
    'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal'
  ];

  const categories = [
    'Education', 'Sports', 'Arts', 'Science', 'Technology', 'Social Service',
    'Minority', 'SC/ST', 'OBC', 'PWD', 'Women', 'Other'
  ];

  const branches = [
    'Engineering', 'Medical', 'Commerce', 'Arts', 'Science', 'Law', 'Management',
    'Design', 'Architecture', 'Computer Applications', 'Hotel Management',
    'Mass Communication', 'Fine Arts', 'Other'
  ];

  const types = [
    'Merit', 'Need-based', 'SC/ST', 'OBC', 'Minority', 'PWD', 'Women', 'Other'
  ];

  return (
    <Card className="p-6 sticky top-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-lg font-semibold text-gray-900">Filters</h2>
        <button 
          onClick={clearFilters}
          className="text-sm text-blue-600 hover:text-blue-800"
        >
          Clear All
        </button>
      </div>

      <div className="space-y-6">
        {/* State Filter */}
        <div>
          <h3 className="text-sm font-medium text-gray-900 mb-2">State</h3>
          <select
            value={localFilters.state}
            onChange={(e) => handleFilterChange('state', e.target.value)}
            className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All States</option>
            {states.map((state) => (
              <option key={state} value={state}>
                {state}
              </option>
            ))}
          </select>
        </div>

        {/* Category Filter */}
        <div>
          <h3 className="text-sm font-medium text-gray-900 mb-2">Category</h3>
          <select
            value={localFilters.category}
            onChange={(e) => handleFilterChange('category', e.target.value)}
            className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All Categories</option>
            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>

        {/* Branch Filter */}
        <div>
          <h3 className="text-sm font-medium text-gray-900 mb-2">Branch</h3>
          <select
            value={localFilters.branch}
            onChange={(e) => handleFilterChange('branch', e.target.value)}
            className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All Branches</option>
            {branches.map((branch) => (
              <option key={branch} value={branch}>
                {branch}
              </option>
            ))}
          </select>
        </div>

        {/* Type Filter */}
        <div>
          <h3 className="text-sm font-medium text-gray-900 mb-2">Type</h3>
          <select
            value={localFilters.type}
            onChange={(e) => handleFilterChange('type', e.target.value)}
            className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All Types</option>
            {types.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>
      </div>
    </Card>
  );
};

export default FilterSidebar;
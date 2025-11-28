'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import SearchBar from '@/components/common/SearchBar';
import FilterSidebar from '@/components/scholarships/FilterSidebar';
import ScholarshipCard from '@/components/scholarships/ScholarshipCard';
import Pagination from '@/components/common/Pagination';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import { useScholarships } from '@/hooks/useScholarships';

const ScholarshipsPage: React.FC = () => {
  const searchParams = useSearchParams();
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState({
    state: '',
    category: '',
    branch: '',
    type: ''
  });
  const [currentPage, setCurrentPage] = useState(1);
  const limit = 10;

  // Get scholarships data
  const { scholarships, pagination, loading, error, refetch } = useScholarships({
    search: searchQuery,
    ...filters,
    page: currentPage,
    limit
  });

  // Update filters when URL changes
  useEffect(() => {
    const search = searchParams.get('search') || '';
    const state = searchParams.get('state') || '';
    const category = searchParams.get('category') || '';
    const branch = searchParams.get('branch') || '';
    const type = searchParams.get('type') || '';
    
    setSearchQuery(search);
    setFilters({ state, category, branch, type });
  }, [searchParams]);

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    setCurrentPage(1);
  };

  const handleFilterChange = (newFilters: any) => {
    setFilters(newFilters);
    setCurrentPage(1);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Scholarship Finder</h1>
              <p className="mt-2 text-gray-600">
                Discover scholarships tailored to your profile and interests
              </p>
            </div>
            <Button variant="primary" className="whitespace-nowrap">
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              Add Scholarship
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Filters Sidebar */}
          <div className="lg:w-1/4">
            <FilterSidebar 
              filters={filters} 
              onFilterChange={handleFilterChange} 
            />
          </div>

          {/* Main Content */}
          <div className="lg:w-3/4">
            {/* Search Bar */}
            <div className="mb-6">
              <SearchBar 
                placeholder="Search scholarships..." 
                onSearch={handleSearch}
                initialValue={searchQuery}
              />
            </div>

            {/* Results Info */}
            {loading ? (
              <div className="flex justify-center py-12">
                <LoadingSpinner />
              </div>
            ) : error ? (
              <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
                <div className="text-red-800 font-medium">Error loading scholarships</div>
                <Button 
                  variant="outline" 
                  className="mt-4" 
                  onClick={() => refetch()}
                >
                  Try Again
                </Button>
              </div>
            ) : (
              <>
                <div className="flex justify-between items-center mb-6">
                  <div className="text-gray-700">
                    Showing {scholarships.length} of {pagination.totalScholarships} scholarships
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="text-gray-700">Sort by:</span>
                    <select className="border border-gray-300 rounded-md px-3 py-2 text-sm">
                      <option>Deadline</option>
                      <option>Amount</option>
                      <option>Posted Date</option>
                    </select>
                  </div>
                </div>

                {/* Scholarships Grid */}
                {scholarships.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {scholarships.map((scholarship: any) => (
                      <ScholarshipCard 
                        key={scholarship.id} 
                        scholarship={scholarship} 
                      />
                    ))}
                  </div>
                ) : (
                  <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
                    <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <h3 className="mt-2 text-lg font-medium text-gray-900">No scholarships found</h3>
                    <p className="mt-1 text-gray-500">
                      Try adjusting your search or filter criteria
                    </p>
                  </div>
                )}

                {/* Pagination */}
                {pagination.totalPages > 1 && (
                  <div className="mt-8">
                    <Pagination
                      currentPage={pagination.currentPage}
                      totalPages={pagination.totalPages}
                      onPageChange={handlePageChange}
                    />
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ScholarshipsPage;
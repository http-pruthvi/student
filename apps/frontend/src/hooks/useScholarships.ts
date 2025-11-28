import { useState, useEffect, useCallback } from 'react';

interface Scholarship {
  id: string;
  name: string;
  description: string;
  amount: string;
  state: string;
  category: string;
  income_limit?: number;
  branch: string[];
  type: string;
  eligibility: string;
  documents_required: string[];
  application_link: string;
  deadline: string;
  posted_date: string;
  is_active: boolean;
  tags: string[];
  created_at: string;
  updated_at: string;
}

interface Pagination {
  currentPage: number;
  totalPages: number;
  totalScholarships: number;
  hasNext: boolean;
  hasPrev: boolean;
}

interface UseScholarshipsOptions {
  search?: string;
  state?: string;
  category?: string;
  branch?: string;
  type?: string;
  page?: number;
  limit?: number;
}

export const useScholarships = (options: UseScholarshipsOptions = {}) => {
  const [scholarships, setScholarships] = useState<Scholarship[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    currentPage: 1,
    totalPages: 1,
    totalScholarships: 0,
    hasNext: false,
    hasPrev: false
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchScholarships = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      // Build query parameters
      const params = new URLSearchParams();
      
      if (options.search) params.append('search', options.search);
      if (options.state) params.append('state', options.state);
      if (options.category) params.append('category', options.category);
      if (options.branch) params.append('branch', options.branch);
      if (options.type) params.append('type', options.type);
      if (options.page) params.append('page', options.page.toString());
      if (options.limit) params.append('limit', options.limit.toString());
      
      const queryString = params.toString();
      const url = `/api/scholarships${queryString ? `?${queryString}` : ''}`;
      
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error('Failed to fetch scholarships');
      }
      
      const data = await response.json();
      
      setScholarships(data.scholarships);
      setPagination(data.pagination);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  }, [options]);

  useEffect(() => {
    fetchScholarships();
  }, [fetchScholarships]);

  const refetch = useCallback(() => {
    fetchScholarships();
  }, [fetchScholarships]);

  return {
    scholarships,
    pagination,
    loading,
    error,
    refetch
  };
};

export const useScholarship = (id: string) => {
  const [scholarship, setScholarship] = useState<Scholarship | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchScholarship = async () => {
      if (!id) return;
      
      setLoading(true);
      setError(null);
      
      try {
        const response = await fetch(`/api/scholarships/${id}`);
        
        if (!response.ok) {
          throw new Error('Failed to fetch scholarship');
        }
        
        const data = await response.json();
        setScholarship(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred');
      } finally {
        setLoading(false);
      }
    };

    fetchScholarship();
  }, [id]);

  const refetch = useCallback(() => {
    // Refetch logic would go here
  }, []);

  return {
    scholarship,
    loading,
    error,
    refetch
  };
};
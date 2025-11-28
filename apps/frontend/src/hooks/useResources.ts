import { useState, useEffect, useCallback } from 'react';

interface Resource {
  id: string;
  title: string;
  description: string;
  category: string;
  type: string;
  url: string;
  thumbnail?: string;
  is_free: boolean;
  tags: string[];
  created_at: string;
  updated_at: string;
}

interface Pagination {
  currentPage: number;
  totalPages: number;
  totalResources: number;
  hasNext: boolean;
  hasPrev: boolean;
}

interface UseResourcesOptions {
  search?: string;
  category?: string;
  type?: string;
  tag?: string;
  page?: number;
  limit?: number;
}

export const useResources = (options: UseResourcesOptions = {}) => {
  const [resources, setResources] = useState<Resource[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    currentPage: 1,
    totalPages: 1,
    totalResources: 0,
    hasNext: false,
    hasPrev: false
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Destructure options to avoid dependency issues
  const { search, category, type, tag, page, limit } = options;

  const fetchResources = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      // Build query parameters
      const params = new URLSearchParams();

      if (search) params.append('search', search);
      if (category) params.append('category', category);
      if (type) params.append('type', type);
      if (tag) params.append('tag', tag);
      if (page) params.append('page', page.toString());
      if (limit) params.append('limit', limit.toString());

      const queryString = params.toString();
      const url = `/api/resources${queryString ? `?${queryString}` : ''}`;

      const response = await fetch(url);

      if (!response.ok) {
        throw new Error('Failed to fetch resources');
      }

      const data = await response.json();

      setResources(data.resources);
      setPagination(data.pagination);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  }, [search, category, type, tag, page, limit]);

  useEffect(() => {
    fetchResources();
  }, [fetchResources]);

  const refetch = useCallback(() => {
    fetchResources();
  }, [fetchResources]);

  return {
    resources,
    pagination,
    loading,
    error,
    refetch
  };
};

export const useResource = (id: string) => {
  const [resource, setResource] = useState<Resource | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchResource = async () => {
      if (!id) return;

      setLoading(true);
      setError(null);

      try {
        const response = await fetch(`/api/resources/${id}`);

        if (!response.ok) {
          throw new Error('Failed to fetch resource');
        }

        const data = await response.json();
        setResource(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred');
      } finally {
        setLoading(false);
      }
    };

    fetchResource();
  }, [id]);

  const refetch = useCallback(() => {
    // Refetch logic would go here
  }, []);

  return {
    resource,
    loading,
    error,
    refetch
  };
};
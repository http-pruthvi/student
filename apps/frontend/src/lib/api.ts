// API utility functions
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

interface ApiRequestOptions {
  method?: string;
  headers?: Record<string, string>;
  body?: string;
}

class ApiError extends Error {
  public status: number;
  public data: any;

  constructor(message: string, status: number, data: any) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

const apiRequest = async (endpoint: string, options: ApiRequestOptions = {}): Promise<any> => {
  const url = `${API_BASE_URL}/api${endpoint}`;
  
  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  };

  // Add auth token if available
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('authToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }

  try {
    const response = await fetch(url, config);
    const data = await response.json();

    if (!response.ok) {
      throw new ApiError(
        data.error || 'An error occurred',
        response.status,
        data
      );
    }

    return data;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    throw new ApiError('Network error', 0, null);
  }
};

export const api = {
  get: (endpoint: string, options: ApiRequestOptions = {}) => 
    apiRequest(endpoint, { method: 'GET', ...options }),
  
  post: (endpoint: string, data: any, options: ApiRequestOptions = {}) =>
    apiRequest(endpoint, {
      method: 'POST',
      body: JSON.stringify(data),
      ...options,
    }),
  
  put: (endpoint: string, data: any, options: ApiRequestOptions = {}) =>
    apiRequest(endpoint, {
      method: 'PUT',
      body: JSON.stringify(data),
      ...options,
    }),
  
  delete: (endpoint: string, options: ApiRequestOptions = {}) =>
    apiRequest(endpoint, { method: 'DELETE', ...options }),
};

// Learning Hub specific API functions
export const learningApi = {
  // Course management
  getCourses: (params?: { category?: string; difficulty?: string; language?: string }) => {
    const queryParams = new URLSearchParams();
    if (params?.category) queryParams.append('category', params.category);
    if (params?.difficulty) queryParams.append('difficulty', params.difficulty);
    if (params?.language) queryParams.append('language', params.language);
    
    const query = queryParams.toString();
    return api.get(`/content/courses${query ? `?${query}` : ''}`);
  },
  
  getCourse: (courseId: string) => api.get(`/content/courses/${courseId}`),
  
  searchCourses: (query: string) => api.get(`/content/search?q=${encodeURIComponent(query)}&type=course`),
  
  // Enrollment
  enrollInCourse: (courseId: string) => api.post(`/content/courses/${courseId}/enroll`, {}),
  
  // Progress tracking
  updateProgress: (courseId: string, moduleId: string, completed: boolean) => 
    api.post('/content/progress', { courseId, moduleId, completed }),
  
  getProgress: (courseId: string) => api.get(`/content/courses/${courseId}/progress`),
  
  // Categories and filters
  getCategories: () => api.get('/content/categories'),
  
  getCategoryHierarchy: () => api.get('/content/categories/hierarchy'),
  
  // File handling
  getFileInfo: (filePath: string) => api.get(`/content/files/${filePath}/info`),
  
  getVideoMetadata: (filePath: string) => api.get(`/content/files/${filePath}/video-metadata`),
  
  getDocumentMetadata: (filePath: string) => api.get(`/content/files/${filePath}/document-metadata`),
};

export { ApiError };
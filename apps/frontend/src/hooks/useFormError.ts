import { useState } from 'react';
import { ApiError } from '@/lib/api';

interface UseFormErrorReturn {
  error: string;
  setError: (message: string) => void;
  clearError: () => void;
  handleApiError: (error: unknown) => void;
}

export const useFormError = (): UseFormErrorReturn => {
  const [error, setError] = useState<string>('');

  const clearError = () => setError('');

  const handleApiError = (errorObj: unknown) => {
    if (errorObj instanceof ApiError) {
      setError(errorObj.message);
    } else if (errorObj instanceof Error) {
      setError(errorObj.message);
    } else {
      setError('An unexpected error occurred. Please try again.');
    }
  };

  return {
    error,
    setError,
    clearError,
    handleApiError,
  };
};
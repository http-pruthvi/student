'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Card, { CardBody } from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import { useAuth } from '@/contexts/AuthContext';

interface DeveloperTool {
  id: string;
  title: string;
  description: string;
  category: 'roadmap' | 'cheat_sheet' | 'dsa_pattern' | 'compiler' | 'system_design' | 'other';
  content: string;
  url: string;
  file_path: string;
  file_size: number;
  file_type: string;
  tags: string[];
  is_featured: boolean;
  created_at: string;
  updated_at: string;
}

const categoryLabels = {
  roadmap: 'Roadmap',
  cheat_sheet: 'Cheat Sheet',
  dsa_pattern: 'DSA Pattern',
  compiler: 'Compiler',
  system_design: 'System Design',
  other: 'Other Tool',
};

export default function DeveloperToolDetailPage({ params }: { params: { id: string } }) {
  const [tool, setTool] = useState<DeveloperTool | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { isAuthenticated } = useAuth();
  const router = useRouter();

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      router.push(`/auth/login?redirect=/developer-tools/${params.id}`);
    }
  }, [isAuthenticated, params.id, router]);

  // Fetch tool details
  useEffect(() => {
    if (isAuthenticated) {
      fetchTool();
    }
  }, [isAuthenticated, params.id]);

  const fetchTool = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/developer-tools/${params.id}`);
      
      if (!response.ok) {
        if (response.status === 404) {
          setError('Developer tool not found');
        } else {
          throw new Error('Failed to fetch developer tool');
        }
        return;
      }
      
      const data = await response.json();
      setTool(data.data);
    } catch (err) {
      setError('Failed to load developer tool details');
      console.error('Error fetching developer tool:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleToolAction = () => {
    if (tool?.url) {
      window.open(tool.url, '_blank');
    }
  };

  if (!isAuthenticated) {
    return null; // Will redirect
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading developer tool details...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="max-w-md mx-auto text-center">
          <svg className="mx-auto h-12 w-12 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <h3 className="mt-2 text-lg font-medium text-gray-900">Error</h3>
          <p className="mt-1 text-sm text-gray-500">{error}</p>
          <div className="mt-6">
            <Link href="/developer-tools">
              <Button>Back to Developer Tools</Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!tool) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="max-w-md mx-auto text-center">
          <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <h3 className="mt-2 text-lg font-medium text-gray-900">Developer tool not found</h3>
          <p className="mt-1 text-sm text-gray-500">The developer tool you&apos;re looking for doesn&apos;t exist or has been removed.</p>
          <div className="mt-6">
            <Link href="/developer-tools">
              <Button>Back to Developer Tools</Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <Link href="/developer-tools" className="inline-flex items-center text-blue-600 hover:text-blue-800">
            <svg className="w-5 h-5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Back to Developer Tools
          </Link>
        </div>

        <Card className="overflow-hidden">
          <div className="bg-gradient-to-r from-blue-600 to-purple-600 px-6 py-8 sm:px-8">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start">
              <div>
                <div className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-white/20 text-white mb-4">
                  {categoryLabels[tool.category]}
                </div>
                <h1 className="text-3xl font-bold text-white mb-2">
                  {tool.title}
                </h1>
                <p className="text-blue-100 text-lg">
                  {tool.description}
                </p>
              </div>
              
              {tool.is_featured && (
                <span className="mt-4 sm:mt-0 inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-yellow-100 text-yellow-800">
                  Featured
                </span>
              )}
            </div>
          </div>
          
          <CardBody className="p-6 sm:p-8">
            <div className="prose max-w-none">
              {tool.content ? (
                <div className="whitespace-pre-line">
                  {tool.content}
                </div>
              ) : (
                <div className="text-center py-12">
                  <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                  </svg>
                  <h3 className="mt-2 text-lg font-medium text-gray-900">No content available</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    This tool doesn&apos;t have detailed content. {tool.url ? 'You can access it directly using the button below.' : ''}
                  </p>
                </div>
              )}
            </div>
            
            {tool.tags && tool.tags.length > 0 && (
              <div className="mt-8">
                <h3 className="text-lg font-semibold text-gray-900 mb-3">Tags</h3>
                <div className="flex flex-wrap gap-2">
                  {tool.tags.map((tag, index) => (
                    <span key={index} className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-gray-100 text-gray-800">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}
            
            <div className="mt-8 flex flex-col sm:flex-row gap-4">
              {tool.url && (
                <Button
                  onClick={handleToolAction}
                  className="flex-1"
                >
                  <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                  </svg>
                  Open External Tool
                </Button>
              )}
              
              <Button
                variant="outline"
                onClick={() => router.push('/developer-tools')}
                className="flex-1"
              >
                Back to Tools
              </Button>
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
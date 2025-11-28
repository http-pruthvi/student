'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Card, { CardBody } from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import { useAuth } from '@/contexts/AuthContext';

interface Opportunity {
  id: string;
  title: string;
  description: string;
  type: 'internship' | 'hackathon' | 'competition' | 'scholarship' | 'event';
  category: string;
  organization: string;
  location: string;
  is_remote: boolean;
  start_date: string;
  end_date: string;
  application_deadline: string;
  eligibility_criteria: string;
  benefits: string;
  compensation: string;
  website: string;
  application_link: string;
  is_featured: boolean;
  status: 'active' | 'expired' | 'upcoming';
  created_at: string;
  updated_at: string;
}

const typeColors = {
  internship: 'bg-blue-100 text-blue-800',
  hackathon: 'bg-purple-100 text-purple-800',
  competition: 'bg-yellow-100 text-yellow-800',
  scholarship: 'bg-green-100 text-green-800',
  event: 'bg-pink-100 text-pink-800',
};

const typeLabels = {
  internship: 'Internship',
  hackathon: 'Hackathon',
  competition: 'Competition',
  scholarship: 'Scholarship',
  event: 'Event',
};

export default function OpportunityDetailPage({ params }: { params: { id: string } }) {
  const [opportunity, setOpportunity] = useState<Opportunity | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { isAuthenticated } = useAuth();
  const router = useRouter();

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      router.push(`/auth/login?redirect=/opportunities/${params.id}`);
    }
  }, [isAuthenticated, params.id, router]);

  // Fetch opportunity details
  useEffect(() => {
    if (isAuthenticated) {
      fetchOpportunity();
    }
  }, [isAuthenticated, params.id]);

  const fetchOpportunity = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/opportunities/${params.id}`);
      
      if (!response.ok) {
        if (response.status === 404) {
          setError('Opportunity not found');
        } else {
          throw new Error('Failed to fetch opportunity');
        }
        return;
      }
      
      const data = await response.json();
      setOpportunity(data.data);
    } catch (err) {
      setError('Failed to load opportunity details');
      console.error('Error fetching opportunity:', err);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const getDaysUntilDeadline = (deadline: string) => {
    const deadlineDate = new Date(deadline);
    const today = new Date();
    const diffTime = deadlineDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) return 'Expired';
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Tomorrow';
    return `${diffDays} days left`;
  };

  if (!isAuthenticated) {
    return null; // Will redirect
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading opportunity details...</p>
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
            <Link href="/opportunities">
              <Button>Back to Opportunities</Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!opportunity) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="max-w-md mx-auto text-center">
          <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <h3 className="mt-2 text-lg font-medium text-gray-900">Opportunity not found</h3>
          <p className="mt-1 text-sm text-gray-500">The opportunity you&apos;re looking for doesn&apos;t exist or has been removed.</p>
          <div className="mt-6">
            <Link href="/opportunities">
              <Button>Back to Opportunities</Button>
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
          <Link href="/opportunities" className="inline-flex items-center text-blue-600 hover:text-blue-800">
            <svg className="w-5 h-5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Back to Opportunities
          </Link>
        </div>

        <Card className="overflow-hidden">
          <div className="bg-gradient-to-r from-blue-600 to-purple-600 px-6 py-8 sm:px-8">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start">
              <div>
                <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${typeColors[opportunity.type]} mb-4`}>
                  {typeLabels[opportunity.type]}
                </div>
                <h1 className="text-3xl font-bold text-white mb-2">
                  {opportunity.title}
                </h1>
                <p className="text-blue-100 text-lg">
                  {opportunity.organization}
                </p>
              </div>
              
              {opportunity.is_featured && (
                <span className="mt-4 sm:mt-0 inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-yellow-100 text-yellow-800">
                  Featured
                </span>
              )}
            </div>
          </div>
          
          <CardBody className="p-6 sm:p-8">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2">
                <div className="prose max-w-none">
                  <h2 className="text-xl font-semibold text-gray-900 mb-4">Description</h2>
                  <p className="text-gray-700 whitespace-pre-line">
                    {opportunity.description}
                  </p>
                  
                  {opportunity.benefits && (
                    <>
                      <h3 className="text-lg font-semibold text-gray-900 mt-6 mb-2">Benefits</h3>
                      <p className="text-gray-700 whitespace-pre-line">
                        {opportunity.benefits}
                      </p>
                    </>
                  )}
                  
                  {opportunity.eligibility_criteria && (
                    <>
                      <h3 className="text-lg font-semibold text-gray-900 mt-6 mb-2">Eligibility Criteria</h3>
                      <p className="text-gray-700 whitespace-pre-line">
                        {opportunity.eligibility_criteria}
                      </p>
                    </>
                  )}
                </div>
              </div>
              
              <div>
                <Card className="bg-gray-50 border border-gray-200">
                  <CardBody className="p-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Details</h3>
                    
                    <div className="space-y-4">
                      <div>
                        <h4 className="text-sm font-medium text-gray-500">Location</h4>
                        <p className="mt-1 text-gray-900">
                          {opportunity.is_remote ? 'Remote' : opportunity.location}
                        </p>
                      </div>
                      
                      <div>
                        <h4 className="text-sm font-medium text-gray-500">Category</h4>
                        <p className="mt-1 text-gray-900 capitalize">
                          {opportunity.category || 'Not specified'}
                        </p>
                      </div>
                      
                      <div>
                        <h4 className="text-sm font-medium text-gray-500">Compensation</h4>
                        <p className="mt-1 text-gray-900">
                          {opportunity.compensation || 'Not specified'}
                        </p>
                      </div>
                      
                      {opportunity.start_date && (
                        <div>
                          <h4 className="text-sm font-medium text-gray-500">Start Date</h4>
                          <p className="mt-1 text-gray-900">
                            {formatDate(opportunity.start_date)}
                          </p>
                        </div>
                      )}
                      
                      {opportunity.end_date && (
                        <div>
                          <h4 className="text-sm font-medium text-gray-500">End Date</h4>
                          <p className="mt-1 text-gray-900">
                            {formatDate(opportunity.end_date)}
                          </p>
                        </div>
                      )}
                      
                      {opportunity.application_deadline && (
                        <div>
                          <h4 className="text-sm font-medium text-gray-500">Application Deadline</h4>
                          <p className="mt-1 text-gray-900">
                            {formatDate(opportunity.application_deadline)}
                            <span className="ml-2 text-sm font-medium text-red-600">
                              ({getDaysUntilDeadline(opportunity.application_deadline)})
                            </span>
                          </p>
                        </div>
                      )}
                      
                      <div>
                        <h4 className="text-sm font-medium text-gray-500">Status</h4>
                        <p className="mt-1 text-gray-900 capitalize">
                          {opportunity.status}
                        </p>
                      </div>
                    </div>
                    
                    <div className="mt-8 space-y-4">
                      {opportunity.website && (
                        <a
                          href={opportunity.website}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full inline-flex items-center justify-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                        >
                          <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
                          </svg>
                          Visit Website
                        </a>
                      )}
                      
                      {opportunity.application_link && (
                        <a
                          href={opportunity.application_link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700"
                        >
                          <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                          Apply Now
                        </a>
                      )}
                    </div>
                  </CardBody>
                </Card>
              </div>
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
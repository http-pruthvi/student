'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Card, { CardBody } from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import { useAuth } from '@/contexts/AuthContext';

interface MentorshipRequest {
    id: string;
    mentee_id: string;
    mentor_id: string;
    career_field: string;
    message: string;
    status: 'pending' | 'accepted' | 'rejected';
    created_at: string;
    mentee_name?: string;
    mentor_name?: string;
}

interface Mentorship {
    id: string;
    mentor_id: string;
    mentee_id: string;
    status: string;
    career_field: string;
    description: string;
    started_at: string;
    partner_name?: string;
    user_role?: 'mentor' | 'mentee';
}

export default function MyMentorshipsPage() {
    const [activeTab, setActiveTab] = useState<'active' | 'requests-sent' | 'requests-received'>('active');
    const [activeMentorships, setActiveMentorships] = useState<Mentorship[]>([]);
    const [sentRequests, setSentRequests] = useState<MentorshipRequest[]>([]);
    const [receivedRequests, setReceivedRequests] = useState<MentorshipRequest[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const { isAuthenticated } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (!isAuthenticated) {
            router.push('/auth/login?redirect=/mentorship/my-mentorships');
            return;
        }
        fetchData();
    }, [isAuthenticated, router]);

    const fetchData = async () => {
        try {
            setLoading(true);
            setError(null);

            // Fetch active mentorships
            const mentorshipsRes = await fetch('/api/mentorship/active');
            if (mentorshipsRes.ok) {
                const data = await mentorshipsRes.json();
                setActiveMentorships(data.data || []);
            }

            // Fetch sent requests (as mentee)
            const sentRes = await fetch('/api/mentorship/requests/mentee');
            if (sentRes.ok) {
                const data = await sentRes.json();
                setSentRequests(data.data || []);
            }

            // Fetch received requests (as mentor)
            const receivedRes = await fetch('/api/mentorship/requests/mentor');
            if (receivedRes.ok) {
                const data = await receivedRes.json();
                setReceivedRequests(data.data || []);
            }
        } catch (err) {
            setError('Failed to load mentorship data');
            console.error('Error fetching mentorship data:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleRequestAction = async (requestId: string, action: 'accepted' | 'rejected') => {
        try {
            const response = await fetch(`/api/mentorship/requests/${requestId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: action }),
            });

            if (!response.ok) {
                throw new Error('Failed to update request');
            }

            // Refresh data
            await fetchData();
        } catch (err) {
            setError('Failed to update request');
            console.error('Error updating request:', err);
        }
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    };

    const getStatusBadge = (status: string) => {
        const variants: Record<string, 'success' | 'warning' | 'danger' | 'info'> = {
            pending: 'warning',
            accepted: 'success',
            rejected: 'danger',
            active: 'success',
        };
        return <Badge variant={variants[status] || 'info'}>{status.charAt(0).toUpperCase() + status.slice(1)}</Badge>;
    };

    if (!isAuthenticated) {
        return null;
    }

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                    <p className="mt-4 text-gray-600">Loading your mentorships...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Header */}
                <div className="text-center mb-10">
                    <h1 className="text-3xl font-bold text-gray-900 sm:text-4xl">
                        My Mentorships
                    </h1>
                    <p className="mt-3 text-xl text-gray-500">
                        Manage your mentorship connections and requests
                    </p>
                </div>

                {error && (
                    <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
                        <div className="flex">
                            <div className="flex-shrink-0">
                                <svg className="h-5 w-5 text-red-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                                </svg>
                            </div>
                            <div className="ml-3">
                                <h3 className="text-sm font-medium text-red-800">{error}</h3>
                            </div>
                        </div>
                    </div>
                )}

                {/* Tabs */}
                <div className="mb-8">
                    <div className="border-b border-gray-200">
                        <nav className="-mb-px flex space-x-8">
                            <button
                                onClick={() => setActiveTab('active')}
                                className={`${activeTab === 'active'
                                        ? 'border-blue-500 text-blue-600'
                                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                                    } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors`}
                            >
                                Active Mentorships
                                {activeMentorships.length > 0 && (
                                    <span className="ml-2 bg-blue-100 text-blue-600 py-0.5 px-2.5 rounded-full text-xs font-medium">
                                        {activeMentorships.length}
                                    </span>
                                )}
                            </button>
                            <button
                                onClick={() => setActiveTab('requests-sent')}
                                className={`${activeTab === 'requests-sent'
                                        ? 'border-blue-500 text-blue-600'
                                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                                    } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors`}
                            >
                                Requests Sent
                                {sentRequests.length > 0 && (
                                    <span className="ml-2 bg-gray-100 text-gray-600 py-0.5 px-2.5 rounded-full text-xs font-medium">
                                        {sentRequests.length}
                                    </span>
                                )}
                            </button>
                            <button
                                onClick={() => setActiveTab('requests-received')}
                                className={`${activeTab === 'requests-received'
                                        ? 'border-blue-500 text-blue-600'
                                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                                    } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors`}
                            >
                                Requests Received
                                {receivedRequests.filter(r => r.status === 'pending').length > 0 && (
                                    <span className="ml-2 bg-orange-100 text-orange-600 py-0.5 px-2.5 rounded-full text-xs font-medium">
                                        {receivedRequests.filter(r => r.status === 'pending').length}
                                    </span>
                                )}
                            </button>
                        </nav>
                    </div>
                </div>

                {/* Content */}
                <div>
                    {/* Active Mentorships */}
                    {activeTab === 'active' && (
                        <div>
                            {activeMentorships.length === 0 ? (
                                <Card>
                                    <CardBody className="p-12 text-center">
                                        <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                                        </svg>
                                        <h3 className="mt-2 text-sm font-medium text-gray-900">No active mentorships</h3>
                                        <p className="mt-1 text-sm text-gray-500">
                                            Start by finding a mentor or accepting mentorship requests.
                                        </p>
                                        <div className="mt-6">
                                            <Button onClick={() => router.push('/mentorship/find')}>
                                                Find a Mentor
                                            </Button>
                                        </div>
                                    </CardBody>
                                </Card>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {activeMentorships.map((mentorship) => (
                                        <Card key={mentorship.id} hover>
                                            <CardBody className="p-6">
                                                <div className="flex justify-between items-start mb-4">
                                                    <div>
                                                        <h3 className="text-lg font-semibold text-gray-900">
                                                            {mentorship.partner_name}
                                                        </h3>
                                                        <p className="text-sm text-gray-500">
                                                            {mentorship.user_role === 'mentor' ? 'Your Mentee' : 'Your Mentor'}
                                                        </p>
                                                    </div>
                                                    {getStatusBadge(mentorship.status)}
                                                </div>
                                                <div className="space-y-2 mb-4">
                                                    <div className="flex items-center text-sm text-gray-600">
                                                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                                        </svg>
                                                        <span>{mentorship.career_field}</span>
                                                    </div>
                                                    <div className="flex items-center text-sm text-gray-600">
                                                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                                        </svg>
                                                        <span>Started {formatDate(mentorship.started_at)}</span>
                                                    </div>
                                                </div>
                                                <p className="text-sm text-gray-600 mb-4">{mentorship.description}</p>
                                                <div className="flex space-x-2">
                                                    <Button size="sm" variant="outline" className="flex-1">
                                                        View Details
                                                    </Button>
                                                    <Button size="sm" variant="outline" className="flex-1">
                                                        Message
                                                    </Button>
                                                </div>
                                            </CardBody>
                                        </Card>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Requests Sent */}
                    {activeTab === 'requests-sent' && (
                        <div>
                            {sentRequests.length === 0 ? (
                                <Card>
                                    <CardBody className="p-12 text-center">
                                        <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                                        </svg>
                                        <h3 className="mt-2 text-sm font-medium text-gray-900">No requests sent</h3>
                                        <p className="mt-1 text-sm text-gray-500">
                                            Browse mentors and send a request to start your mentorship journey.
                                        </p>
                                        <div className="mt-6">
                                            <Button onClick={() => router.push('/mentorship/find')}>
                                                Find a Mentor
                                            </Button>
                                        </div>
                                    </CardBody>
                                </Card>
                            ) : (
                                <div className="space-y-4">
                                    {sentRequests.map((request) => (
                                        <Card key={request.id}>
                                            <CardBody className="p-6">
                                                <div className="flex justify-between items-start">
                                                    <div className="flex-1">
                                                        <div className="flex items-center justify-between mb-2">
                                                            <h3 className="text-lg font-semibold text-gray-900">
                                                                {request.mentor_name}
                                                            </h3>
                                                            {getStatusBadge(request.status)}
                                                        </div>
                                                        <div className="flex items-center text-sm text-gray-600 mb-2">
                                                            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                                            </svg>
                                                            <span>{request.career_field}</span>
                                                        </div>
                                                        <p className="text-sm text-gray-600 mb-2">{request.message}</p>
                                                        <p className="text-xs text-gray-500">Sent on {formatDate(request.created_at)}</p>
                                                    </div>
                                                </div>
                                            </CardBody>
                                        </Card>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Requests Received */}
                    {activeTab === 'requests-received' && (
                        <div>
                            {receivedRequests.length === 0 ? (
                                <Card>
                                    <CardBody className="p-12 text-center">
                                        <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                                        </svg>
                                        <h3 className="mt-2 text-sm font-medium text-gray-900">No requests received</h3>
                                        <p className="mt-1 text-sm text-gray-500">
                                            {receivedRequests.length === 0
                                                ? "Register as a mentor to receive mentorship requests."
                                                : "You don't have any pending requests at the moment."}
                                        </p>
                                        <div className="mt-6">
                                            <Button onClick={() => router.push('/mentorship/register')}>
                                                Become a Mentor
                                            </Button>
                                        </div>
                                    </CardBody>
                                </Card>
                            ) : (
                                <div className="space-y-4">
                                    {receivedRequests.map((request) => (
                                        <Card key={request.id}>
                                            <CardBody className="p-6">
                                                <div className="flex justify-between items-start">
                                                    <div className="flex-1">
                                                        <div className="flex items-center justify-between mb-2">
                                                            <h3 className="text-lg font-semibold text-gray-900">
                                                                {request.mentee_name}
                                                            </h3>
                                                            {getStatusBadge(request.status)}
                                                        </div>
                                                        <div className="flex items-center text-sm text-gray-600 mb-2">
                                                            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                                            </svg>
                                                            <span>{request.career_field}</span>
                                                        </div>
                                                        <p className="text-sm text-gray-600 mb-2">{request.message}</p>
                                                        <p className="text-xs text-gray-500">Received on {formatDate(request.created_at)}</p>
                                                    </div>
                                                </div>
                                                {request.status === 'pending' && (
                                                    <div className="mt-4 flex space-x-2">
                                                        <Button
                                                            size="sm"
                                                            onClick={() => handleRequestAction(request.id, 'accepted')}
                                                            className="flex-1"
                                                        >
                                                            Accept
                                                        </Button>
                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            onClick={() => handleRequestAction(request.id, 'rejected')}
                                                            className="flex-1"
                                                        >
                                                            Decline
                                                        </Button>
                                                    </div>
                                                )}
                                            </CardBody>
                                        </Card>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

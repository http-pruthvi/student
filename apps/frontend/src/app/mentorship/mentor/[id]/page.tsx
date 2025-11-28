'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import Button from '@/components/ui/Button';
import Card, { CardBody } from '@/components/ui/Card';

interface MentorProfile {
    id: string;
    user_id: string;
    user_name: string;
    user_email: string;
    bio: string;
    expertise_areas: string[];
    experience_years: number;
    max_mentees: number;
    current_mentees: number;
    is_available: boolean;
    rating: number;
    total_ratings: number;
}

export default function MentorProfilePage() {
    const params = useParams();
    const { user, isAuthenticated } = useAuth();
    const [mentor, setMentor] = useState<MentorProfile | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [requestMessage, setRequestMessage] = useState('');
    const [requestSent, setRequestSent] = useState(false);

    useEffect(() => {
        const fetchMentor = async () => {
            try {
                const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/mentorship/mentors/${params.id}`, {
                    headers: {
                        'Authorization': `Bearer ${localStorage.getItem('token')}`
                    }
                });

                if (!response.ok) {
                    throw new Error('Failed to fetch mentor profile');
                }

                const data = await response.json();
                if (data.success) {
                    setMentor(data.data);
                } else {
                    setError(data.error || 'Failed to load mentor');
                }
            } catch (err: any) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        if (params.id) {
            fetchMentor();
        }
    }, [params.id]);

    const handleRequestMentorship = async () => {
        if (!isAuthenticated) {
            // Redirect to login or show auth modal
            alert('Please login to request mentorship');
            return;
        }

        try {
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/mentorship/requests`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify({
                    mentor_id: mentor?.user_id, // Assuming ID in URL is user_id or we have user_id in mentor object
                    career_field: mentor?.expertise_areas[0], // Default to first expertise
                    message: requestMessage
                })
            });

            const data = await response.json();
            if (data.success) {
                setRequestSent(true);
            } else {
                alert(data.error || 'Failed to send request');
            }
        } catch (err) {
            console.error(err);
            alert('An error occurred');
        }
    };

    if (loading) return <div className="p-8 text-center">Loading...</div>;
    if (error) return <div className="p-8 text-center text-red-600">Error: {error}</div>;
    if (!mentor) return <div className="p-8 text-center">Mentor not found</div>;

    return (
        <div className="min-h-screen bg-gray-50 py-8">
            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                <Card className="mb-8">
                    <CardBody className="p-8">
                        <div className="flex flex-col md:flex-row items-start gap-8">
                            <div className="w-32 h-32 bg-blue-100 rounded-full flex items-center justify-center text-4xl text-blue-600 font-bold flex-shrink-0">
                                {mentor.user_name?.charAt(0)}
                            </div>
                            <div className="flex-grow">
                                <h1 className="text-3xl font-bold text-gray-900 mb-2">{mentor.user_name}</h1>
                                <div className="flex items-center mb-4">
                                    <span className="text-yellow-500 text-xl mr-1">★</span>
                                    <span className="font-bold text-lg">{mentor.rating}</span>
                                    <span className="text-gray-500 ml-2">({mentor.total_ratings} reviews)</span>
                                </div>
                                <div className="flex flex-wrap gap-2 mb-6">
                                    {mentor.expertise_areas?.map((area, index) => (
                                        <span key={index} className="px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-sm font-medium">
                                            {area}
                                        </span>
                                    ))}
                                </div>
                                <p className="text-gray-700 text-lg mb-6">{mentor.bio}</p>

                                <div className="grid grid-cols-2 gap-4 mb-6">
                                    <div className="bg-gray-50 p-4 rounded-lg">
                                        <div className="text-gray-500 text-sm mb-1">Experience</div>
                                        <div className="font-bold text-lg">{mentor.experience_years} Years</div>
                                    </div>
                                    <div className="bg-gray-50 p-4 rounded-lg">
                                        <div className="text-gray-500 text-sm mb-1">Availability</div>
                                        <div className={`font-bold text-lg ${mentor.is_available ? 'text-green-600' : 'text-red-600'}`}>
                                            {mentor.is_available ? 'Available' : 'Full'}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </CardBody>
                </Card>

                <Card>
                    <CardBody className="p-8">
                        <h2 className="text-2xl font-bold mb-6">Request Mentorship</h2>
                        {requestSent ? (
                            <div className="bg-green-50 text-green-800 p-4 rounded-lg text-center">
                                Request sent successfully! The mentor will review your request.
                            </div>
                        ) : (
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Message to Mentor
                                    </label>
                                    <textarea
                                        className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 h-32"
                                        placeholder="Introduce yourself and explain why you'd like mentorship..."
                                        value={requestMessage}
                                        onChange={(e) => setRequestMessage(e.target.value)}
                                    />
                                </div>
                                <Button
                                    size="lg"
                                    className="w-full"
                                    onClick={handleRequestMentorship}
                                    disabled={!mentor.is_available}
                                >
                                    {mentor.is_available ? 'Send Request' : 'Mentor Unavailable'}
                                </Button>
                            </div>
                        )}
                    </CardBody>
                </Card>
            </div>
        </div>
    );
}

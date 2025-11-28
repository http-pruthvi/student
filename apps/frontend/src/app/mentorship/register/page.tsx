'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import Button from '@/components/ui/Button';
import Card, { CardBody } from '@/components/ui/Card';

export default function BecomeMentorPage() {
    const router = useRouter();
    const { user, isAuthenticated } = useAuth();
    const [formData, setFormData] = useState({
        bio: '',
        expertise_areas: '',
        experience_years: 0,
        max_mentees: 5
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!isAuthenticated) {
            alert('Please login to register as a mentor');
            return;
        }

        setLoading(true);
        setError('');

        try {
            const expertiseArray = formData.expertise_areas.split(',').map(s => s.trim()).filter(s => s);

            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/mentorship/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify({
                    ...formData,
                    expertise_areas: expertiseArray
                })
            });

            const data = await response.json();
            if (data.success) {
                router.push('/mentorship');
            } else {
                setError(data.error || 'Failed to register');
            }
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 py-12">
            <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="text-center mb-8">
                    <h1 className="text-3xl font-bold text-gray-900">Become a Mentor</h1>
                    <p className="text-gray-600 mt-2">Share your knowledge and help students succeed.</p>
                </div>

                <Card>
                    <CardBody className="p-8">
                        {error && (
                            <div className="bg-red-50 text-red-600 p-4 rounded-lg mb-6 text-sm">
                                {error}
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-6">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Bio / Introduction
                                </label>
                                <textarea
                                    required
                                    className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 h-32"
                                    placeholder="Tell us about your background and mentoring style..."
                                    value={formData.bio}
                                    onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Expertise Areas (comma separated)
                                </label>
                                <input
                                    type="text"
                                    required
                                    className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                                    placeholder="e.g. Data Science, Python, Career Guidance"
                                    value={formData.expertise_areas}
                                    onChange={(e) => setFormData({ ...formData, expertise_areas: e.target.value })}
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-6">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Years of Experience
                                    </label>
                                    <input
                                        type="number"
                                        required
                                        min="0"
                                        className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                                        value={formData.experience_years}
                                        onChange={(e) => setFormData({ ...formData, experience_years: parseInt(e.target.value) })}
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Max Mentees
                                    </label>
                                    <input
                                        type="number"
                                        required
                                        min="1"
                                        max="50"
                                        className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                                        value={formData.max_mentees}
                                        onChange={(e) => setFormData({ ...formData, max_mentees: parseInt(e.target.value) })}
                                    />
                                </div>
                            </div>

                            <Button
                                type="submit"
                                className="w-full"
                                size="lg"
                                disabled={loading}
                            >
                                {loading ? 'Registering...' : 'Register as Mentor'}
                            </Button>
                        </form>
                    </CardBody>
                </Card>
            </div>
        </div>
    );
}

'use client';

import React, { useState, useEffect } from 'react';
import MentorCard from '@/components/mentorship/MentorCard';

export default function FindMentorPage() {
    const [mentors, setMentors] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedExpertise, setSelectedExpertise] = useState('All');

    useEffect(() => {
        const fetchMentors = async () => {
            try {
                const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/mentorship/mentors`, {
                    headers: {
                        'Authorization': `Bearer ${localStorage.getItem('token')}`
                    }
                });
                const data = await response.json();
                if (data.success) {
                    // Map backend data to frontend format if needed
                    const mappedMentors = data.data.map((m: any) => ({
                        id: m.user_id, // Use user_id as the ID for navigation
                        name: m.user_name,
                        role: m.expertise_areas[0] || 'Mentor', // Fallback
                        company: 'N/A', // Backend doesn't have company yet
                        rating: parseFloat(m.rating),
                        reviews: m.total_ratings,
                        expertise: m.expertise_areas,
                        imageUrl: ''
                    }));
                    setMentors(mappedMentors);
                }
            } catch (error) {
                console.error('Failed to fetch mentors:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchMentors();
    }, []);

    const filteredMentors = mentors.filter(mentor => {
        const matchesSearch = mentor.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            mentor.role.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesExpertise = selectedExpertise === 'All' || mentor.expertise.includes(selectedExpertise);
        return matchesSearch && matchesExpertise;
    });

    const allExpertise = ['All', ...Array.from(new Set(mentors.flatMap(m => m.expertise)))];

    return (
        <div className="min-h-screen bg-gray-50 py-8">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-gray-900 mb-4">Find a Mentor</h1>
                    <p className="text-gray-600 mb-6">Browse our community of expert mentors ready to help you succeed.</p>

                    {/* Search and Filter */}
                    <div className="flex flex-col md:flex-row gap-4 bg-white p-4 rounded-lg shadow-sm">
                        <div className="flex-grow">
                            <input
                                type="text"
                                placeholder="Search by name or role..."
                                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                        <div className="md:w-1/4">
                            <select
                                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                                value={selectedExpertise}
                                onChange={(e) => setSelectedExpertise(e.target.value)}
                            >
                                {allExpertise.map((exp: any) => (
                                    <option key={exp} value={exp}>{exp}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                </div>

                {/* Mentor Grid */}
                {loading ? (
                    <div className="text-center py-12">Loading mentors...</div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {filteredMentors.map(mentor => (
                            <MentorCard key={mentor.id} mentor={mentor} />
                        ))}
                    </div>
                )}

                {!loading && filteredMentors.length === 0 && (
                    <div className="text-center py-12">
                        <p className="text-gray-500 text-lg">No mentors found matching your criteria.</p>
                    </div>
                )}
            </div>
        </div>
    );
}

'use client';

import React from 'react';
import Link from 'next/link';
import Card, { CardBody } from '@/components/ui/Card';
import Button from '@/components/ui/Button';

export default function MentorshipPage() {
    return (
        <div className="min-h-screen bg-gray-50">
            {/* Hero Section */}
            <div className="bg-blue-600 text-white py-16">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
                    <h1 className="text-4xl font-bold mb-4">Find Your Perfect Mentor</h1>
                    <p className="text-xl text-blue-100 mb-8 max-w-2xl mx-auto">
                        Connect with experienced professionals who can guide you through your academic and career journey.
                    </p>
                    <div className="flex justify-center space-x-4">
                        <Link href="/mentorship/find">
                            <Button size="lg" className="bg-white text-blue-600 hover:bg-blue-50 border-none">
                                Find a Mentor
                            </Button>
                        </Link>
                        <Link href="/mentorship/register">
                            <Button size="lg" variant="outline" className="text-white border-white hover:bg-blue-700">
                                Become a Mentor
                            </Button>
                        </Link>
                    </div>
                </div>
            </div>

            {/* Features Section */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    <Card className="text-center h-full">
                        <CardBody className="p-8">
                            <div className="text-5xl mb-4">🎯</div>
                            <h3 className="text-xl font-bold mb-2">Career Guidance</h3>
                            <p className="text-gray-600">Get expert advice on career paths, resume building, and interview preparation.</p>
                        </CardBody>
                    </Card>
                    <Card className="text-center h-full">
                        <CardBody className="p-8">
                            <div className="text-5xl mb-4">📚</div>
                            <h3 className="text-xl font-bold mb-2">Academic Support</h3>
                            <p className="text-gray-600">Connect with tutors and seniors who can help you master difficult subjects.</p>
                        </CardBody>
                    </Card>
                    <Card className="text-center h-full">
                        <CardBody className="p-8">
                            <div className="text-5xl mb-4">🤝</div>
                            <h3 className="text-xl font-bold mb-2">Networking</h3>
                            <p className="text-gray-600">Build professional relationships that can open doors to new opportunities.</p>
                        </CardBody>
                    </Card>
                </div>
            </div>

            {/* Value Proposition */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 mb-16">
                <div className="bg-white rounded-2xl shadow-sm p-8 md:p-12">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
                        <div>
                            <h2 className="text-3xl font-bold mb-6">Why Choose Our Mentorship?</h2>
                            <ul className="space-y-4">
                                <li className="flex items-start">
                                    <svg className="w-6 h-6 text-green-500 mr-3 mt-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                    </svg>
                                    <div>
                                        <h4 className="font-bold text-gray-900">Verified Mentors</h4>
                                        <p className="text-gray-600">All mentors are vetted professionals from top companies.</p>
                                    </div>
                                </li>
                                <li className="flex items-start">
                                    <svg className="w-6 h-6 text-green-500 mr-3 mt-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                    </svg>
                                    <div>
                                        <h4 className="font-bold text-gray-900">Flexible Scheduling</h4>
                                        <p className="text-gray-600">Book sessions that fit your calendar.</p>
                                    </div>
                                </li>
                                <li className="flex items-start">
                                    <svg className="w-6 h-6 text-green-500 mr-3 mt-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                    </svg>
                                    <div>
                                        <h4 className="font-bold text-gray-900">Structured Growth</h4>
                                        <p className="text-gray-600">Follow a personalized roadmap to achieve your goals.</p>
                                    </div>
                                </li>
                            </ul>
                        </div>
                        <div className="bg-blue-50 rounded-xl p-8 text-center">
                            <div className="text-6xl mb-4">🚀</div>
                            <h3 className="text-2xl font-bold text-gray-900 mb-2">Ready to Accelerate Your Career?</h3>
                            <p className="text-gray-600 mb-6">Join thousands of students who have found their path.</p>
                            <Link href="/auth/register">
                                <Button size="lg" className="w-full">Get Started Today</Button>
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

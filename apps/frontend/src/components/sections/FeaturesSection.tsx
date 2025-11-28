import React from 'react';
import Link from 'next/link';
import Card, { CardBody } from '@/components/ui/Card';
import Button from '@/components/ui/Button';

const features = [
  {
    icon: (
      <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
      </svg>
    ),
    title: 'AI-Powered Recommendations',
    description: 'Get personalized career recommendations based on your interests, skills, and academic background using advanced AI algorithms.',
    color: 'blue',
    delay: '0s',
  },
  {
    icon: (
      <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
      </svg>
    ),
    title: 'Free Resources Hub',
    description: 'Access a curated library of free courses, coding platforms, design tools, AI tools, PDFs/books, and templates with search and favorites.',
    color: 'purple',
    delay: '0.2s',
  },
  {
    icon: (
      <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
      </svg>
    ),
    title: 'Opportunities Board',
    description: 'Discover internships, hackathons, competitions, scholarships, and events tailored to your interests with smart filters and reminders.',
    color: 'yellow',
    delay: '0.4s',
  },
  {
    icon: (
      <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
    ),
    title: 'Documents Vault',
    description: 'Securely store and manage your certificates, mark sheets, ID proofs, and resumes with encrypted storage.',
    color: 'red',
    delay: '0.6s',
  },
  {
    icon: (
      <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
      </svg>
    ),
    title: 'Developer Tools',
    description: 'Access roadmaps, cheat sheets, DSA patterns, compilers, and system design resources for developers.',
    color: 'green',
    delay: '0.8s',
  },
  {
    icon: (
      <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
      </svg>
    ),
    title: 'Mental Wellness Space',
    description: 'Track your mood, journal your thoughts, and monitor your wellness journey with personalized insights and relaxation tools.',
    color: 'pink',
    delay: '1s',
  },
  {
    icon: (
      <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
      </svg>
    ),
    title: 'AI Study Assistant',
    description: 'Get 24/7 personalized help with your studies, concept explanations, doubt solving, MCQ generation, flashcards, and summary builder.',
    color: 'cyan',
    delay: '1.2s',
  },
  {
    icon: (
      <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
    title: 'Scholarship Finder',
    description: 'Discover and apply for scholarships, grants, and funding opportunities tailored to your academic and career goals with smart filters and reminders.',
    color: 'pink',
    delay: '1.4s',
  },
  {
    icon: (
      <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
      </svg>
    ),
    title: 'Community Zone',
    description: 'Connect with peers, mentors, and industry experts through Q&A, discussions, and mentorship programs in your field of interest.',
    color: 'indigo',
    delay: '1.6s',
  },
  {
    icon: (
      <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
      </svg>
    ),
    title: 'Portfolio Builder',
    description: 'Create and showcase your projects, skills, and certificates in a professional portfolio. Export as a website and integrate with GitHub.',
    color: 'teal',
    delay: '1.8s',
  },
];

const colorClasses = {
  blue: 'text-blue-600 bg-blue-100',
  green: 'text-green-600 bg-green-100',
  purple: 'text-purple-600 bg-purple-100',
  yellow: 'text-yellow-600 bg-yellow-100',
  red: 'text-red-600 bg-red-100',
  pink: 'text-pink-600 bg-pink-100',
  cyan: 'text-cyan-600 bg-cyan-100',
  indigo: 'text-indigo-600 bg-indigo-100',
  teal: 'text-teal-600 bg-teal-100',
};

const FeaturesSection: React.FC = () => {
  return (
    <div className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-base text-blue-600 font-semibold tracking-wide uppercase animate-fade-in-up">
            Features
          </h2>
          <p className="mt-2 text-4xl font-extrabold text-gray-900 sm:text-5xl animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
            Everything you need for{' '}
            <span className="gradient-text">career success</span>
          </p>
          <p className="mt-4 max-w-3xl mx-auto text-xl text-gray-500 animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
            Our comprehensive platform provides personalized guidance, learning resources, and community support to help you achieve your career goals.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature, index) => (
            <div
              key={index}
              className="group animate-fade-in-up hover:scale-105 transition-all duration-300"
              style={{ animationDelay: feature.delay }}
            >
              <Card 
                hover
                interactive
                className="h-full bg-white/80 backdrop-blur-sm border border-gray-200/50 hover:border-gray-300/50 hover:shadow-2xl"
              >
                <CardBody className="p-8">
                  <div className="relative mb-6">
                    <div className={`inline-flex items-center justify-center w-16 h-16 rounded-xl bg-gradient-to-r ${
                      feature.color === 'blue' ? 'from-blue-500 to-cyan-500' :
                      feature.color === 'green' ? 'from-green-500 to-emerald-500' :
                      feature.color === 'purple' ? 'from-purple-500 to-pink-500' :
                      feature.color === 'yellow' ? 'from-yellow-500 to-amber-500' :
                      feature.color === 'indigo' ? 'from-indigo-500 to-purple-500' :
                      feature.color === 'cyan' ? 'from-cyan-500 to-teal-500' :
                      feature.color === 'teal' ? 'from-teal-500 to-cyan-500' :
                      'from-pink-500 to-rose-500'
                    } text-white shadow-lg group-hover:shadow-xl transition-all duration-300 group-hover:scale-110`}>
                      {feature.icon}
                    </div>
                    
                    {/* Floating particles */}
                    <div className="absolute -top-1 -right-1 w-3 h-3 bg-yellow-400 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300 animate-pulse"></div>
                    <div className="absolute -bottom-1 -left-1 w-2 h-2 bg-pink-400 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300 animate-pulse" style={{ animationDelay: '0.5s' }}></div>
                  </div>
                  
                  <h3 className="text-xl font-semibold text-gray-900 mb-4 group-hover:text-gray-800 transition-colors">
                    {feature.title}
                  </h3>
                  
                  <p className="text-gray-600 leading-relaxed group-hover:text-gray-700 transition-colors">
                    {feature.description}
                  </p>

                  {/* Hover indicator */}
                  <div className="mt-6 opacity-0 group-hover:opacity-100 transition-all duration-300 transform translate-y-2 group-hover:translate-y-0">
                    <div className="inline-flex items-center text-sm font-medium text-blue-600">
                      Learn more
                      <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </div>
                  </div>
                </CardBody>
              </Card>
            </div>
          ))}
        </div>

        <div className="mt-16 text-center">
          <Link href="/resources">
            <Button size="lg" className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white px-8 py-4 rounded-2xl font-semibold text-lg shadow-soft-lg hover:shadow-glow-lg transform hover:scale-105 transition-all duration-300">
              Explore All Resources
              <svg className="w-5 h-5 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default FeaturesSection;
'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import Button from '@/components/ui/Button';

const OnboardingPage: React.FC = () => {
  const router = useRouter();
  const { user } = useAuth();
  const [currentSlide, setCurrentSlide] = useState(0);
  const [direction, setDirection] = useState(0); // 0 for next, 1 for prev

  // Redirect authenticated users to dashboard
  useEffect(() => {
    if (user) {
      router.push('/dashboard');
    }
  }, [user, router]);

  const slides = [
    {
      title: 'Welcome to Your Career Journey',
      description: 'Discover personalized opportunities, resources, and guidance to shape your future career path.',
      icon: '🚀',
      color: 'from-blue-500 to-purple-600',
    },
    {
      title: 'AI-Powered Recommendations',
      description: 'Get tailored career suggestions based on your interests, skills, and academic background using advanced AI algorithms.',
      icon: '🤖',
      color: 'from-purple-500 to-pink-500',
    },
    {
      title: 'Access Free Resources',
      description: 'Explore a vast library of free courses, coding platforms, design tools, and educational materials to boost your skills.',
      icon: '📚',
      color: 'from-green-500 to-teal-500',
    },
    {
      title: 'Connect with the Community',
      description: 'Join discussions, ask questions, and connect with peers, mentors, and industry experts in your field of interest.',
      icon: '👥',
      color: 'from-yellow-500 to-orange-500',
    },
  ];

  const nextSlide = () => {
    setDirection(0);
    setCurrentSlide((prev) => (prev === slides.length - 1 ? 0 : prev + 1));
  };

  const prevSlide = () => {
    setDirection(1);
    setCurrentSlide((prev) => (prev === 0 ? slides.length - 1 : prev - 1));
  };

  const goToSlide = (index: number) => {
    setDirection(index > currentSlide ? 0 : 1);
    setCurrentSlide(index);
  };

  const skipOnboarding = () => {
    // Mark onboarding as completed in localStorage
    localStorage.setItem('onboardingCompleted', 'true');
    router.push('/auth/register');
  };

  const finishOnboarding = () => {
    // Mark onboarding as completed in localStorage
    localStorage.setItem('onboardingCompleted', 'true');
    router.push('/auth/register');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 flex flex-col">
      {/* Skip button */}
      <div className="flex justify-end p-6">
        <button
          onClick={skipOnboarding}
          className="text-gray-500 hover:text-gray-700 font-medium transition-colors"
        >
          Skip
        </button>
      </div>

      {/* Main content */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-8">
        <div className="w-full max-w-4xl mx-auto text-center">
          {/* Progress indicators */}
          <div className="flex justify-center space-x-2 mb-12">
            {slides.map((_, index) => (
              <button
                key={index}
                onClick={() => goToSlide(index)}
                className={`w-3 h-3 rounded-full transition-all ${
                  index === currentSlide 
                    ? 'bg-blue-600 w-8' 
                    : 'bg-gray-300 hover:bg-gray-400'
                }`}
                aria-label={`Go to slide ${index + 1}`}
              />
            ))}
          </div>

          {/* Slides container */}
          <div className="relative h-96 md:h-[500px] overflow-hidden">
            {slides.map((slide, index) => (
              <div
                key={index}
                className={`absolute inset-0 flex flex-col items-center justify-center p-6 transition-all duration-500 ease-in-out ${
                  index === currentSlide
                    ? 'opacity-100 translate-x-0'
                    : index < currentSlide
                    ? 'opacity-0 -translate-x-full'
                    : 'opacity-0 translate-x-full'
                }`}
                style={{
                  transform: `translateX(${index === currentSlide ? 0 : index < currentSlide ? '-100%' : '100%'})`,
                }}
              >
                <div className={`w-24 h-24 rounded-2xl bg-gradient-to-r ${slide.color} flex items-center justify-center text-4xl mb-8 shadow-lg`}>
                  {slide.icon}
                </div>
                <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-6 max-w-2xl">
                  {slide.title}
                </h1>
                <p className="text-lg text-gray-600 mb-8 max-w-2xl">
                  {slide.description}
                </p>
              </div>
            ))}
          </div>

          {/* Navigation buttons */}
          <div className="flex justify-between items-center mt-12">
            <button
              onClick={prevSlide}
              disabled={currentSlide === 0}
              className={`flex items-center font-medium ${
                currentSlide === 0 
                  ? 'text-gray-300 cursor-not-allowed' 
                  : 'text-gray-700 hover:text-gray-900'
              }`}
            >
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Previous
            </button>

            {currentSlide === slides.length - 1 ? (
              <Button 
                size="lg" 
                className="px-8"
                onClick={finishOnboarding}
              >
                Get Started
              </Button>
            ) : (
              <Button 
                variant="outline" 
                size="lg" 
                className="px-8"
                onClick={nextSlide}
              >
                Next
                <svg className="w-5 h-5 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </Button>
            )}

            <div className="w-24"></div> {/* Spacer for alignment */}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="py-6 text-center text-gray-500 text-sm">
        <p>© {new Date().getFullYear()} Student Career Platform. All rights reserved.</p>
      </div>
    </div>
  );
};

export default OnboardingPage;
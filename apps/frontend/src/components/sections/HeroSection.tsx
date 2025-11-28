import React from 'react';
import Link from 'next/link';
import Button from '@/components/ui/Button';

const HeroSection: React.FC = () => {
  return (
    <>
      <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-gray-50 via-white to-primary-50/30">
        {/* Modern background elements */}
        <div className="absolute inset-0">
          {/* Floating geometric shapes */}
          <div className="absolute top-20 left-10 w-72 h-72 bg-primary-500/10 rounded-full mix-blend-multiply filter blur-xl animate-float"></div>
          <div 
            className="absolute top-40 right-20 w-96 h-96 bg-secondary-500/10 rounded-full mix-blend-multiply filter blur-xl animate-float" 
            style={{ animationDelay: '2s' }}
          ></div>
          <div 
            className="absolute bottom-20 left-1/3 w-80 h-80 bg-accent-500/10 rounded-full mix-blend-multiply filter blur-xl animate-float" 
            style={{ animationDelay: '4s' }}
          ></div>
          
          {/* Subtle grid pattern */}
          <div className="absolute inset-0 opacity-60">
            <div className="w-full h-full bg-gradient-to-br from-primary-500/5 to-transparent"></div>
          </div>
        </div>
        
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-32 flex items-center min-h-screen">
          <div className="w-full">
            <div className="text-center lg:text-left lg:flex lg:items-center lg:justify-between lg:gap-16">
              {/* Left content */}
              <div className="lg:w-1/2 space-y-8">
                {/* Modern Badge */}
                <div className="inline-flex items-center px-4 py-2 rounded-full bg-white/80 backdrop-blur-sm border border-primary-200/50 text-primary-700 text-sm font-medium shadow-soft animate-fade-in-down">
                  <div className="w-2 h-2 bg-primary-500 rounded-full mr-3 animate-pulse"></div>
                  ✨ NEP 2020 Aligned Platform
                </div>
                
                {/* Main heading */}
                <h1 className="text-5xl md:text-6xl lg:text-7xl font-display font-bold mb-6 animate-fade-in-up leading-tight">
                  <span className="block text-gray-900 mb-2">Learn, Grow,</span>
                  <span className="block gradient-text-hero">Connect</span>
                  <span className="block text-gray-900 text-4xl md:text-5xl lg:text-6xl font-medium mt-2">
                    All in One Place
                  </span>
                </h1>
                
                {/* Subtitle */}
                <p 
                  className="max-w-xl text-lg md:text-xl text-gray-600 mb-8 animate-fade-in-up leading-relaxed font-medium" 
                  style={{ animationDelay: '0.2s' }}
                >
                  Discover your perfect career path with AI-powered guidance, connect with peers, and access personalized learning resources designed for your success.
                </p>
                
                {/* Feature highlights */}
                <div 
                  className="flex flex-wrap gap-6 mb-10 animate-fade-in-up" 
                  style={{ animationDelay: '0.3s' }}
                >
                  <div className="flex items-center text-gray-700">
                    <div className="w-8 h-8 bg-primary-100 rounded-lg flex items-center justify-center mr-3">
                      <svg className="w-4 h-4 text-primary-600" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    </div>
                    <span className="font-medium">AI-Powered Insights</span>
                  </div>
                  <div className="flex items-center text-gray-700">
                    <div className="w-8 h-8 bg-secondary-100 rounded-lg flex items-center justify-center mr-3">
                      <svg className="w-4 h-4 text-secondary-600" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    </div>
                    <span className="font-medium">Expert Mentorship</span>
                  </div>
                  <div className="flex items-center text-gray-700">
                    <div className="w-8 h-8 bg-accent-100 rounded-lg flex items-center justify-center mr-3">
                      <svg className="w-4 h-4 text-accent-600" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    </div>
                    <span className="font-medium">Personalized Learning</span>
                  </div>
                </div>
                
                {/* CTA Buttons */}
                <div 
                  className="flex flex-col sm:flex-row gap-4 animate-fade-in-up" 
                  style={{ animationDelay: '0.4s' }}
                >
                  <Link href="/auth/register">
                    <Button className="bg-gradient-to-r from-primary-600 to-primary-500 hover:from-primary-700 hover:to-primary-600 text-white px-8 py-4 rounded-2xl font-semibold text-lg shadow-soft-lg hover:shadow-glow-lg transform hover:scale-105 transition-all duration-300">
                      Get Started Free
                      <svg className="w-5 h-5 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                      </svg>
                    </Button>
                  </Link>
                  <Link href="/learning">
                    <Button className="bg-white/80 backdrop-blur-sm border-2 border-gray-200 text-gray-700 hover:bg-white hover:border-primary-300 px-8 py-4 rounded-2xl font-semibold text-lg shadow-soft hover:shadow-soft-lg transform hover:scale-105 transition-all duration-300">
                      Explore Courses
                    </Button>
                  </Link>
                </div>
              </div>

              {/* Right content - Modern dashboard preview */}
              <div 
                className="lg:w-1/2 mt-16 lg:mt-0 animate-fade-in-right" 
                style={{ animationDelay: '0.6s' }}
              >
                <div className="relative">
                  {/* Modern Dashboard mockup */}
                  <div className="bg-white/90 backdrop-blur-xl rounded-3xl p-8 border border-gray-200/50 shadow-soft-lg">
                    <div className="flex items-center justify-between mb-8">
                      <div className="flex items-center space-x-3">
                        <div className="w-3 h-3 bg-red-400 rounded-full"></div>
                        <div className="w-3 h-3 bg-accent-400 rounded-full"></div>
                        <div className="w-3 h-3 bg-secondary-400 rounded-full"></div>
                      </div>
                      <div className="text-gray-500 text-sm font-medium">Student Dashboard</div>
                    </div>
                    
                    {/* Modern Mock content */}
                    <div className="space-y-6">
                      {/* Progress Card */}
                      <div className="bg-gradient-to-r from-primary-50 to-primary-100/50 rounded-2xl p-6 border border-primary-200/30">
                        <div className="flex items-center justify-between mb-4">
                          <span className="text-gray-700 font-semibold">Learning Progress</span>
                          <span className="text-primary-600 font-bold text-lg">87%</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-3">
                          <div 
                            className="bg-gradient-to-r from-primary-500 to-primary-600 h-3 rounded-full" 
                            style={{ width: '87%' }}
                          ></div>
                        </div>
                        <div className="mt-3 text-sm text-gray-600">3 courses in progress</div>
                      </div>
                      
                      {/* Stats Grid */}
                      <div className="grid grid-cols-2 gap-4">
                        <div className="bg-secondary-50 rounded-xl p-4 border border-secondary-200/30">
                          <div className="text-secondary-600 text-sm font-medium">Completed</div>
                          <div className="text-gray-900 text-2xl font-bold">12</div>
                          <div className="text-xs text-gray-500">courses</div>
                        </div>
                        <div className="bg-accent-50 rounded-xl p-4 border border-accent-200/30">
                          <div className="text-accent-600 text-sm font-medium">Skills</div>
                          <div className="text-gray-900 text-2xl font-bold">28</div>
                          <div className="text-xs text-gray-500">acquired</div>
                        </div>
                      </div>
                      
                      {/* Recommendation Card */}
                      <div className="bg-gray-50 rounded-xl p-4 border border-gray-200/50">
                        <div className="text-gray-600 text-sm mb-2">🎯 Recommended for you</div>
                        <div className="text-gray-900 font-semibold">UI/UX Design Fundamentals</div>
                        <div className="flex items-center mt-3">
                          <div className="flex -space-x-2">
                            <div className="w-6 h-6 bg-primary-500 rounded-full border-2 border-white"></div>
                            <div className="w-6 h-6 bg-secondary-500 rounded-full border-2 border-white"></div>
                            <div className="w-6 h-6 bg-accent-500 rounded-full border-2 border-white"></div>
                          </div>
                          <span className="text-gray-500 text-sm ml-3">+12 students enrolled</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  {/* Modern Floating elements */}
                  <div className="absolute -top-6 -right-6 w-24 h-24 bg-gradient-to-r from-primary-400 to-primary-500 rounded-2xl opacity-20 animate-pulse transform rotate-12"></div>
                  <div 
                    className="absolute -bottom-6 -left-6 w-20 h-20 bg-gradient-to-r from-secondary-400 to-secondary-500 rounded-2xl opacity-20 animate-pulse transform -rotate-12" 
                    style={{ animationDelay: '1s' }}
                  ></div>
                </div>
              </div>
            </div>
            
            {/* Modern Stats */}
            <div 
              className="mt-24 grid grid-cols-2 md:grid-cols-4 gap-8 animate-fade-in-up" 
              style={{ animationDelay: '0.8s' }}
            >
              <div className="text-center">
                <div className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">50K+</div>
                <div className="text-gray-600 font-medium">Students</div>
              </div>
              <div className="text-center">
                <div className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">1.2K+</div>
                <div className="text-gray-600 font-medium">Courses</div>
              </div>
              <div className="text-center">
                <div className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">98%</div>
                <div className="text-gray-600 font-medium">Success Rate</div>
              </div>
              <div className="text-center">
                <div className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">500+</div>
                <div className="text-gray-600 font-medium">Mentors</div>
              </div>
            </div>
          </div>
        </div>
        
        {/* Subtle bottom fade */}
        <div className="absolute bottom-0 left-0 right-0 h-20 bg-gradient-to-t from-gray-50 to-transparent"></div>
      </div>
    </>
  );
};

export default HeroSection;
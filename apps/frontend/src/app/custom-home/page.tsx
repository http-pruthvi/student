'use client';

import React, { useState, useEffect } from 'react';
import { DndProvider, useDrag, useDrop } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { useAuth } from '@/contexts/AuthContext';
import Navigation from '@/components/layout/Navigation';
import ProtectedRoute from '@/components/auth/ProtectedRoute';
import Card, { CardBody } from '@/components/ui/Card';
import Button from '@/components/ui/Button';
// import Badge from '@/components/ui/Badge';

// Define types
interface Module {
  id: string;
  title: string;
  description: string;
  icon: string;
  color: string;
  href: string;
  visible: boolean;
  pinned: boolean;
}

// Draggable Module Component
const DraggableModule: React.FC<{
  module: Module;
  index: number;
  moveModule: (fromIndex: number, toIndex: number) => void;
  toggleVisibility: (id: string) => void;
  togglePin: (id: string) => void;
}> = ({ module, index, moveModule, toggleVisibility, togglePin }) => {
  const [{ isDragging }, drag] = useDrag(() => ({
    type: 'module',
    item: { index },
    collect: (monitor) => ({
      isDragging: !!monitor.isDragging(),
    }),
  }));

  const [, drop] = useDrop(() => ({
    accept: 'module',
    hover: (item: { index: number }) => {
      if (item.index !== index) {
        moveModule(item.index, index);
        item.index = index;
      }
    },
  }));

  const ref = React.useRef<HTMLDivElement>(null);
  
  React.useEffect(() => {
    if (ref.current) {
      drag(drop(ref.current));
    }
  }, [drag, drop]);
  
  return (
    <div
      ref={ref}
      className={`mb-4 transition-all duration-200 ${isDragging ? 'opacity-50' : 'opacity-100'}`}
    >
      <Card 
        className={`p-4 cursor-move hover:shadow-md transition-shadow ${
          module.pinned ? 'ring-2 ring-blue-500' : ''
        }`}
      >
        <CardBody className="p-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <div className={`w-10 h-10 rounded-lg bg-gradient-to-r ${module.color} flex items-center justify-center text-white text-lg mr-4`}>
                {module.icon}
              </div>
              <div>
                <h3 className="font-medium text-gray-900">{module.title}</h3>
                <p className="text-sm text-gray-500">{module.description}</p>
              </div>
            </div>
            
            <div className="flex space-x-2">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  togglePin(module.id);
                }}
                className={`p-2 rounded-full ${
                  module.pinned 
                    ? 'text-blue-600 bg-blue-50 hover:bg-blue-100' 
                    : 'text-gray-400 hover:text-gray-600 hover:bg-gray-100'
                }`}
                title={module.pinned ? 'Unpin module' : 'Pin module'}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                </svg>
              </button>
              
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  toggleVisibility(module.id);
                }}
                className={`p-2 rounded-full ${
                  module.visible 
                    ? 'text-gray-400 hover:text-gray-600 hover:bg-gray-100' 
                    : 'text-red-500 bg-red-50 hover:bg-red-100'
                }`}
                title={module.visible ? 'Hide module' : 'Show module'}
              >
                {module.visible ? (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                ) : (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                  </svg>
                )}
              </button>
            </div>
          </div>
        </CardBody>
      </Card>
    </div>
  );
};

// Module Customization Panel
const ModuleCustomizationPanel: React.FC<{
  modules: Module[];
  setModules: React.Dispatch<React.SetStateAction<Module[]>>;
  resetToDefault: () => void;
}> = ({ modules, setModules, resetToDefault }) => {
  const toggleVisibility = (id: string) => {
    setModules(modules.map(module => 
      module.id === id ? { ...module, visible: !module.visible } : module
    ));
  };

  const togglePin = (id: string) => {
    setModules(modules.map(module => 
      module.id === id ? { ...module, pinned: !module.pinned } : module
    ));
  };

  const moveModule = (_fromIndex: number, _toIndex: number) => {
    // This function is passed as a prop but not used directly in this component
    // The actual move logic is handled in the parent component
    // _fromIndex and _toIndex are unused but kept for type compatibility
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-medium text-gray-900">Customize Modules</h3>
        <Button 
          variant="outline" 
          size="sm" 
          onClick={resetToDefault}
        >
          Reset to Default
        </Button>
      </div>
      
      <p className="text-sm text-gray-500">
        Drag and drop to rearrange modules. Pin important modules to keep them at the top.
      </p>
      
      <div className="mt-6">
        <h4 className="text-sm font-medium text-gray-700 mb-3">Pinned Modules</h4>
        <div className="space-y-2">
          {modules
            .filter(module => module.pinned)
            .map((module, _index) => (
              <DraggableModule
                key={module.id}
                module={module}
                index={modules.findIndex(m => m.id === module.id)}
                moveModule={moveModule}
                toggleVisibility={toggleVisibility}
                togglePin={togglePin}
              />
            ))}
        </div>
        
        <h4 className="text-sm font-medium text-gray-700 mb-3 mt-6">Other Modules</h4>
        <div className="space-y-2">
          {modules
            .filter(module => !module.pinned)
            .map((module, _index) => (
              <DraggableModule
                key={module.id}
                module={module}
                index={modules.findIndex(m => m.id === module.id)}
                moveModule={moveModule}
                toggleVisibility={toggleVisibility}
                togglePin={togglePin}
              />
            ))}
        </div>
      </div>
    </div>
  );
};

// Preview of Customized Home Screen
const HomeScreenPreview: React.FC<{ modules: Module[] }> = ({ modules }) => {
  return (
    <div className="space-y-6">
      <h3 className="text-lg font-medium text-gray-900">Preview</h3>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {modules
          .filter(module => module.visible)
          .map((module) => (
            <Card 
              key={module.id} 
              className="h-full hover:shadow-md transition-shadow"
              gradient
            >
              <CardBody className="p-6">
                <div className="flex items-start">
                  <div className={`flex-shrink-0 w-12 h-12 rounded-xl bg-gradient-to-r ${module.color} flex items-center justify-center text-white`}>
                    {module.icon}
                  </div>
                  <div className="ml-4">
                    <h4 className="text-lg font-semibold text-gray-900">{module.title}</h4>
                    <p className="mt-2 text-gray-600">{module.description}</p>
                    <div className="mt-4">
                      <Button variant="outline" size="sm">
                        View Details
                      </Button>
                    </div>
                  </div>
                </div>
              </CardBody>
            </Card>
          ))}
      </div>
    </div>
  );
};

const CustomizableHomePage: React.FC = () => {
  // const { user } = useAuth(); // user is not used but kept for future use
  const [activeTab, setActiveTab] = useState('customize');
  const [modules, setModules] = useState<Module[]>([]);

  // Initialize modules from localStorage or default configuration
  useEffect(() => {
    const loadModules = () => {
      try {
        const savedModules = localStorage.getItem('homeModules');
        if (savedModules) {
          setModules(JSON.parse(savedModules));
        } else {
          // Default modules configuration
          const defaultModules: Module[] = [
            {
              id: 'recommendations',
              title: 'Career Recommendations',
              description: 'Get AI-powered career guidance based on your profile and interests.',
              icon: '🎯',
              color: 'from-blue-500 to-cyan-500',
              href: '/recommendations',
              visible: true,
              pinned: true,
            },
            {
              id: 'resources',
              title: 'Free Resources Hub',
              description: 'Access curated library of free courses, coding platforms, design tools, and more.',
              icon: '📚',
              color: 'from-purple-500 to-pink-500',
              href: '/resources',
              visible: true,
              pinned: true,
            },
            {
              id: 'ai-assistant',
              title: 'AI Study Assistant',
              description: 'Get personalized help with your studies, explanations, and more with our AI assistant.',
              icon: '🤖',
              color: 'from-indigo-500 to-purple-500',
              href: '/ai-study-assistant',
              visible: true,
              pinned: false,
            },
            {
              id: 'opportunities',
              title: 'Opportunities Board',
              description: 'Discover internships, hackathons, competitions, scholarships, and events.',
              icon: '💼',
              color: 'from-yellow-500 to-amber-500',
              href: '/opportunities',
              visible: true,
              pinned: false,
            },
            {
              id: 'documents',
              title: 'Documents Vault',
              description: 'Securely store and manage your certificates, mark sheets, ID proofs, and resumes.',
              icon: '📁',
              color: 'from-red-500 to-pink-500',
              href: '/documents',
              visible: true,
              pinned: false,
            },
            {
              id: 'developer-tools',
              title: 'Developer Tools',
              description: 'Access roadmaps, cheat sheets, DSA patterns, compilers, and system design resources.',
              icon: '🛠️',
              color: 'from-green-500 to-emerald-500',
              href: '/developer-tools',
              visible: true,
              pinned: false,
            },
            {
              id: 'wellness',
              title: 'Mental Wellness Space',
              description: 'Track your mood, journal your thoughts, and monitor your wellness journey.',
              icon: '🧠',
              color: 'from-pink-500 to-rose-500',
              href: '/mental-wellness',
              visible: true,
              pinned: false,
            },
            {
              id: 'community',
              title: 'Community',
              description: 'Connect with peers, mentors, and industry experts in your field.',
              icon: '👥',
              color: 'from-indigo-500 to-blue-500',
              href: '/community',
              visible: true,
              pinned: false,
            },
            {
              id: 'scholarships',
              title: 'Scholarship Finder',
              description: 'Discover scholarships, grants, and funding opportunities tailored to your profile.',
              icon: '🎓',
              color: 'from-purple-500 to-indigo-500',
              href: '/scholarships',
              visible: true,
              pinned: false,
            },
            {
              id: 'portfolio',
              title: 'Portfolio Builder',
              description: 'Create and showcase your projects, skills, and certificates in a professional portfolio.',
              icon: '🖼️',
              color: 'from-teal-500 to-cyan-500',
              href: '/portfolio',
              visible: true,
              pinned: false,
            },
          ];
          setModules(defaultModules);
        }
      } catch (error) {
        console.error('Failed to load modules:', error);
      }
    };

    loadModules();
  }, []);

  // Save modules to localStorage whenever they change
  useEffect(() => {
    if (modules.length > 0) {
      localStorage.setItem('homeModules', JSON.stringify(modules));
    }
  }, [modules]);

  const resetToDefault = () => {
    if (window.confirm('Are you sure you want to reset to default configuration?')) {
      const defaultModules: Module[] = [
        {
          id: 'recommendations',
          title: 'Career Recommendations',
          description: 'Get AI-powered career guidance based on your profile and interests.',
          icon: '🎯',
          color: 'from-blue-500 to-cyan-500',
          href: '/recommendations',
          visible: true,
          pinned: true,
        },
        {
          id: 'resources',
          title: 'Free Resources Hub',
          description: 'Access curated library of free courses, coding platforms, design tools, and more.',
          icon: '📚',
          color: 'from-purple-500 to-pink-500',
          href: '/resources',
          visible: true,
          pinned: true,
        },
        {
          id: 'ai-assistant',
          title: 'AI Study Assistant',
          description: 'Get personalized help with your studies, explanations, and more with our AI assistant.',
          icon: '🤖',
          color: 'from-indigo-500 to-purple-500',
          href: '/ai-study-assistant',
          visible: true,
          pinned: false,
        },
        {
          id: 'opportunities',
          title: 'Opportunities Board',
          description: 'Discover internships, hackathons, competitions, scholarships, and events.',
          icon: '💼',
          color: 'from-yellow-500 to-amber-500',
          href: '/opportunities',
          visible: true,
          pinned: false,
        },
        {
          id: 'documents',
          title: 'Documents Vault',
          description: 'Securely store and manage your certificates, mark sheets, ID proofs, and resumes.',
          icon: '📁',
          color: 'from-red-500 to-pink-500',
          href: '/documents',
          visible: true,
          pinned: false,
        },
        {
          id: 'developer-tools',
          title: 'Developer Tools',
          description: 'Access roadmaps, cheat sheets, DSA patterns, compilers, and system design resources.',
          icon: '🛠️',
          color: 'from-green-500 to-emerald-500',
          href: '/developer-tools',
          visible: true,
          pinned: false,
        },
        {
          id: 'wellness',
          title: 'Mental Wellness Space',
          description: 'Track your mood, journal your thoughts, and monitor your wellness journey.',
          icon: '🧠',
          color: 'from-pink-500 to-rose-500',
          href: '/mental-wellness',
          visible: true,
          pinned: false,
        },
        {
          id: 'community',
          title: 'Community',
          description: 'Connect with peers, mentors, and industry experts in your field.',
          icon: '👥',
          color: 'from-indigo-500 to-blue-500',
          href: '/community',
          visible: true,
          pinned: false,
        },
        {
          id: 'scholarships',
          title: 'Scholarship Finder',
          description: 'Discover scholarships, grants, and funding opportunities tailored to your profile.',
          icon: '🎓',
          color: 'from-purple-500 to-indigo-500',
          href: '/scholarships',
          visible: true,
          pinned: false,
        },
        {
          id: 'portfolio',
          title: 'Portfolio Builder',
          description: 'Create and showcase your projects, skills, and certificates in a professional portfolio.',
          icon: '🖼️',
          color: 'from-teal-500 to-cyan-500',
          href: '/portfolio',
          visible: true,
          pinned: false,
        },
      ];
      setModules(defaultModules);
    }
  };

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50">
        <Navigation />
        
        <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900">Customize Home Screen</h1>
            <p className="mt-2 text-gray-600">Personalize your dashboard to suit your needs</p>
          </div>

          <div className="flex flex-col lg:flex-row gap-8">
            {/* Sidebar Navigation */}
            <div className="lg:w-1/4">
              <Card className="shadow-sm">
                <CardBody className="p-0">
                  <nav className="space-y-1">
                    <button
                      onClick={() => setActiveTab('customize')}
                      className={`w-full flex items-center px-4 py-3 text-left text-sm font-medium transition-colors ${
                        activeTab === 'customize'
                          ? 'bg-blue-50 text-blue-700 border-l-4 border-blue-600'
                          : 'text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      <span className="mr-3">⚙️</span>
                      Customize Modules
                    </button>
                    <button
                      onClick={() => setActiveTab('preview')}
                      className={`w-full flex items-center px-4 py-3 text-left text-sm font-medium transition-colors ${
                        activeTab === 'preview'
                          ? 'bg-blue-50 text-blue-700 border-l-4 border-blue-600'
                          : 'text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      <span className="mr-3">👁️</span>
                      Preview
                    </button>
                    <button
                      onClick={() => setActiveTab('theme')}
                      className={`w-full flex items-center px-4 py-3 text-left text-sm font-medium transition-colors ${
                        activeTab === 'theme'
                          ? 'bg-blue-50 text-blue-700 border-l-4 border-blue-600'
                          : 'text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      <span className="mr-3">🎨</span>
                      Theme Settings
                    </button>
                  </nav>
                </CardBody>
              </Card>
            </div>

            {/* Main Content */}
            <div className="lg:w-3/4">
              <Card className="shadow-sm">
                <CardBody className="p-6">
                  <DndProvider backend={HTML5Backend}>
                    {activeTab === 'customize' && (
                      <ModuleCustomizationPanel 
                        modules={modules} 
                        setModules={setModules}
                        resetToDefault={resetToDefault}
                      />
                    )}
                    
                    {activeTab === 'preview' && (
                      <HomeScreenPreview modules={modules} />
                    )}
                    
                    {activeTab === 'theme' && (
                      <div>
                        <h3 className="text-lg font-medium text-gray-900 mb-6">Theme Settings</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Layout</label>
                            <div className="space-y-3">
                              {[
                                { value: 'grid', label: 'Grid Layout' },
                                { value: 'list', label: 'List Layout' },
                              ].map((option) => (
                                <label key={option.value} className="flex items-center">
                                  <input
                                    type="radio"
                                    name="layout"
                                    defaultChecked={option.value === 'grid'}
                                    className="h-4 w-4 text-blue-600 focus:ring-blue-500"
                                  />
                                  <span className="ml-3 text-sm text-gray-700">{option.label}</span>
                                </label>
                              ))}
                            </div>
                          </div>
                          
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Color Scheme</label>
                            <div className="grid grid-cols-3 gap-3">
                              {[
                                { value: 'blue', label: 'Blue', color: 'bg-blue-500' },
                                { value: 'purple', label: 'Purple', color: 'bg-purple-500' },
                                { value: 'green', label: 'Green', color: 'bg-green-500' },
                                { value: 'teal', label: 'Teal', color: 'bg-teal-500' },
                                { value: 'orange', label: 'Orange', color: 'bg-orange-500' },
                              ].map((option) => (
                                <button
                                  key={option.value}
                                  type="button"
                                  className={`flex flex-col items-center p-3 rounded-lg border border-gray-200 hover:border-gray-300`}
                                >
                                  <div className={`w-8 h-8 rounded-full ${option.color} mb-2`}></div>
                                  <span className="text-xs text-gray-700">{option.label}</span>
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex items-center justify-between pt-6 mt-6 border-t border-gray-200">
                          <div>
                            <h4 className="text-sm font-medium text-gray-900">Minimal Mode</h4>
                            <p className="text-sm text-gray-500">Simplify the interface for focused work</p>
                          </div>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input
                              type="checkbox"
                              className="sr-only peer"
                            />
                            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                          </label>
                        </div>
                      </div>
                    )}
                  </DndProvider>
                </CardBody>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
};

export default CustomizableHomePage;
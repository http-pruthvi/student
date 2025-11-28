'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { useTranslation } from '@/hooks/useTranslation';
import { learningApi } from '@/lib/api';
import { Loading, Button, Badge, ProgressBar } from '@/components/ui';
import { VideoPlayer } from '@/components/learning/VideoPlayer';
import { PDFViewer } from '@/components/learning/PDFViewer';
import { QuizComponent } from '@/components/learning/QuizComponent';
import { CourseNavigation } from '@/components/learning/CourseNavigation';
import { EnrollmentButton } from '@/components/learning/EnrollmentButton';

interface Module {
  id: string;
  title: string;
  type: 'video' | 'text' | 'quiz' | 'pdf' | 'interactive';
  content: string;
  duration: number;
  order: number;
  completed?: boolean;
}

interface Course {
  id: string;
  title: string;
  description: string;
  category: string;
  difficulty: string;
  duration: number;
  modules: Module[];
  prerequisites: string[];
  skills: string[];
  language: string;
  createdBy: string;
  ratings: any[];
  enrollmentCount?: number;
  averageRating?: number;
  isEnrolled?: boolean;
  progress?: number;
}

export default function CoursePage() {
  const params = useParams();
  const courseId = params.id as string;
  const { t } = useTranslation('learning');
  
  const [course, setCourse] = useState<Course | null>(null);
  const [currentModule, setCurrentModule] = useState<Module | null>(null);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);

  useEffect(() => {
    if (courseId) {
      loadCourse();
    }
  }, [courseId]); // loadCourse is stable and doesn't need to be in dependencies

  const loadCourse = async () => {
    try {
      setLoading(true);
      const response = await learningApi.getCourse(courseId);
      const courseData = response.data;
      
      setCourse(courseData);
      
      // Set the first module as current if not enrolled or find the next incomplete module
      if (courseData.modules && courseData.modules.length > 0) {
        const sortedModules = courseData.modules.sort((a: Module, b: Module) => a.order - b.order);
        
        if (courseData.isEnrolled) {
          const nextModule = sortedModules.find((module: Module) => !module.completed) || sortedModules[0];
          setCurrentModule(nextModule);
        } else {
          setCurrentModule(sortedModules[0]);
        }
      }
    } catch (error) {
      console.error('Failed to load course:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEnroll = async () => {
    try {
      setEnrolling(true);
      await learningApi.enrollInCourse(courseId);
      await loadCourse(); // Reload to get updated enrollment status
    } catch (error) {
      console.error('Failed to enroll:', error);
    } finally {
      setEnrolling(false);
    }
  };

  const handleModuleComplete = async (moduleId: string) => {
    try {
      await learningApi.updateProgress(courseId, moduleId, true);
      
      // Update local state
      setCourse(prev => {
        if (!prev) return prev;
        
        const updatedModules = prev.modules.map(module => 
          module.id === moduleId ? { ...module, completed: true } : module
        );
        
        const completedCount = updatedModules.filter(m => m.completed).length;
        const progress = (completedCount / updatedModules.length) * 100;
        
        return {
          ...prev,
          modules: updatedModules,
          progress
        };
      });
      
      // Move to next module if available
      const currentIndex = course?.modules.findIndex(m => m.id === moduleId) || 0;
      const nextModule = course?.modules[currentIndex + 1];
      if (nextModule) {
        setCurrentModule(nextModule);
      }
    } catch (error) {
      console.error('Failed to mark module as complete:', error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loading size="lg" />
      </div>
    );
  }

  if (!course) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Course not found</h2>
          <p className="text-gray-600">The course you&apos;re looking for doesn&apos;t exist.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Course Header */}
      <div className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <Badge className={`${course.difficulty === 'beginner' ? 'bg-green-100 text-green-800' : 
                  course.difficulty === 'intermediate' ? 'bg-yellow-100 text-yellow-800' : 
                  'bg-red-100 text-red-800'}`}>
                  {t(`difficulty.${course.difficulty}`)}
                </Badge>
                <span className="text-sm text-gray-500">
                  {Math.floor(course.duration / 60)}h {course.duration % 60}m
                </span>
              </div>
              
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                {course.title}
              </h1>
              
              <p className="text-gray-600 mb-4">
                {course.description}
              </p>
              
              {course.isEnrolled && course.progress !== undefined && (
                <div className="mb-4">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-medium text-gray-700">
                      Course Progress
                    </span>
                    <span className="text-sm font-medium text-gray-900">
                      {Math.round(course.progress)}% Complete
                    </span>
                  </div>
                  <ProgressBar value={course.progress} />
                </div>
              )}
            </div>
            
            <div className="lg:ml-6 mt-4 lg:mt-0">
              {!course.isEnrolled ? (
                <EnrollmentButton
                  onEnroll={handleEnroll}
                  loading={enrolling}
                  course={course}
                />
              ) : (
                <div className="text-center">
                  <Badge variant="success" className="mb-2">
                    Enrolled
                  </Badge>
                  <p className="text-sm text-gray-600">
                    {course.modules.filter(m => m.completed).length} of {course.modules.length} lessons completed
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Course Navigation Sidebar */}
          <div className="lg:col-span-1">
            <CourseNavigation
              modules={course.modules}
              currentModule={currentModule}
              onModuleSelect={setCurrentModule}
              isEnrolled={course.isEnrolled || false}
            />
          </div>

          {/* Main Content Area */}
          <div className="lg:col-span-3">
            {currentModule && course.isEnrolled ? (
              <ModuleContent
                module={currentModule}
                onComplete={() => handleModuleComplete(currentModule.id)}
                isCompleted={currentModule.completed || false}
              />
            ) : (
              <CoursePreview course={course} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

interface ModuleContentProps {
  module: Module;
  onComplete: () => void;
  isCompleted: boolean;
}

function ModuleContent({ module, onComplete, isCompleted }: ModuleContentProps) {
  const renderContent = () => {
    switch (module.type) {
      case 'video':
        return (
          <VideoPlayer
            src={module.content}
            title={module.title}
            onComplete={onComplete}
            isCompleted={isCompleted}
          />
        );
      case 'pdf':
        return (
          <PDFViewer
            src={module.content}
            title={module.title}
            onComplete={onComplete}
            isCompleted={isCompleted}
          />
        );
      case 'quiz':
        return (
          <QuizComponent
            quizData={JSON.parse(module.content)}
            onComplete={onComplete}
            isCompleted={isCompleted}
          />
        );
      case 'text':
        return (
          <div className="bg-white rounded-lg shadow-sm p-6">
            <h2 className="text-2xl font-bold mb-4">{module.title}</h2>
            <div 
              className="prose max-w-none"
              dangerouslySetInnerHTML={{ __html: module.content }}
            />
            <div className="mt-6 pt-6 border-t">
              <Button
                onClick={onComplete}
                disabled={isCompleted}
                variant={isCompleted ? "outline" : "primary"}
              >
                {isCompleted ? "Completed" : "Mark as Complete"}
              </Button>
            </div>
          </div>
        );
      default:
        return (
          <div className="bg-white rounded-lg shadow-sm p-6">
            <h2 className="text-2xl font-bold mb-4">{module.title}</h2>
            <p className="text-gray-600">Content type not supported yet.</p>
          </div>
        );
    }
  };

  return renderContent();
}

interface CoursePreviewProps {
  course: Course;
}

function CoursePreview({ course }: CoursePreviewProps) {
  return (
    <div className="bg-white rounded-lg shadow-sm p-6">
      <h2 className="text-2xl font-bold mb-6">Course Overview</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div>
          <h3 className="text-lg font-semibold mb-3">What you&apos;ll learn</h3>
          <ul className="space-y-2">
            {course.skills.map((skill, index) => (
              <li key={index} className="flex items-center">
                <svg className="w-5 h-5 text-green-500 mr-2" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
                {skill}
              </li>
            ))}
          </ul>
        </div>
        
        <div>
          <h3 className="text-lg font-semibold mb-3">Course Details</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600">Lessons:</span>
              <span className="font-medium">{course.modules.length}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Duration:</span>
              <span className="font-medium">
                {Math.floor(course.duration / 60)}h {course.duration % 60}m
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Level:</span>
              <span className="font-medium capitalize">{course.difficulty}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Language:</span>
              <span className="font-medium">{course.language}</span>
            </div>
          </div>
        </div>
      </div>
      
      {course.prerequisites.length > 0 && (
        <div className="mb-6">
          <h3 className="text-lg font-semibold mb-3">Prerequisites</h3>
          <ul className="list-disc list-inside space-y-1 text-gray-600">
            {course.prerequisites.map((prereq, index) => (
              <li key={index}>{prereq}</li>
            ))}
          </ul>
        </div>
      )}
      
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h4 className="font-semibold text-blue-900 mb-2">Ready to start learning?</h4>
        <p className="text-blue-800 text-sm">
          Enroll in this course to access all lessons, track your progress, and earn a certificate upon completion.
        </p>
      </div>
    </div>
  );
}
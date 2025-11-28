'use client';

import { Card, CardHeader, CardBody, Badge, ProgressBar } from '@/components/ui';

interface Module {
  id: string;
  title: string;
  type: 'video' | 'text' | 'quiz' | 'pdf' | 'interactive';
  content: string;
  duration: number;
  order: number;
  completed?: boolean;
}

interface CourseNavigationProps {
  modules: Module[];
  currentModule: Module | null;
  onModuleSelect: (module: Module) => void;
  isEnrolled: boolean;
}

export function CourseNavigation({ modules, currentModule, onModuleSelect, isEnrolled }: CourseNavigationProps) {
  const sortedModules = modules.sort((a, b) => a.order - b.order);
  const completedModules = modules.filter(m => m.completed).length;
  const progressPercentage = modules.length > 0 ? (completedModules / modules.length) * 100 : 0;

  const getModuleIcon = (type: string) => {
    switch (type) {
      case 'video':
        return (
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path d="M2 6a2 2 0 012-2h6l2 2h6a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6zM14.553 7.106A1 1 0 0014 8v4a1 1 0 00.553.894l2 1A1 1 0 0018 13V7a1 1 0 00-1.447-.894l-2 1z" />
          </svg>
        );
      case 'text':
        return (
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd" />
          </svg>
        );
      case 'quiz':
        return (
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-3a1 1 0 00-.867.5 1 1 0 11-1.731-1A3 3 0 0113 8a3.001 3.001 0 01-2 2.83V11a1 1 0 11-2 0v-1a1 1 0 011-1 1 1 0 100-2zm0 8a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
          </svg>
        );
      case 'pdf':
        return (
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" clipRule="evenodd" />
          </svg>
        );
      case 'interactive':
        return (
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
          </svg>
        );
      default:
        return (
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" clipRule="evenodd" />
          </svg>
        );
    }
  };

  const formatDuration = (minutes: number) => {
    if (minutes < 60) {
      return `${minutes}m`;
    }
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours}h`;
  };

  const getModuleStatus = (module: Module) => {
    if (module.completed) {
      return 'completed';
    } else if (currentModule?.id === module.id) {
      return 'current';
    } else if (isEnrolled) {
      return 'available';
    } else {
      return 'locked';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'text-green-600 bg-green-50 border-green-200';
      case 'current':
        return 'text-blue-600 bg-blue-50 border-blue-200';
      case 'available':
        return 'text-gray-700 bg-white border-gray-200 hover:bg-gray-50';
      case 'locked':
        return 'text-gray-400 bg-gray-50 border-gray-200';
      default:
        return 'text-gray-700 bg-white border-gray-200';
    }
  };

  return (
    <Card className="sticky top-4">
      <CardHeader>
        <h3 className="text-lg font-semibold">Course Content</h3>
        {isEnrolled && (
          <div>
            <div className="flex justify-between text-sm text-gray-600 mb-2">
              <span>Progress</span>
              <span>{completedModules} of {modules.length} completed</span>
            </div>
            <ProgressBar value={progressPercentage} />
          </div>
        )}
      </CardHeader>
      
      <CardBody className="p-0">
        <div className="space-y-1">
          {sortedModules.map((module, index) => {
            const status = getModuleStatus(module);
            const isClickable = status !== 'locked';
            
            return (
              <div
                key={module.id}
                className={`p-3 border-l-4 cursor-pointer transition-all duration-200 ${
                  getStatusColor(status)
                } ${!isClickable ? 'cursor-not-allowed' : ''}`}
                onClick={() => isClickable && onModuleSelect(module)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-3 flex-1">
                    {/* Module Number */}
                    <div className="flex-shrink-0 w-6 h-6 rounded-full bg-gray-200 flex items-center justify-center text-xs font-medium">
                      {status === 'completed' ? (
                        <svg className="w-3 h-3 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      ) : status === 'locked' ? (
                        <svg className="w-3 h-3 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                        </svg>
                      ) : (
                        index + 1
                      )}
                    </div>
                    
                    {/* Module Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2 mb-1">
                        <div className={`${status === 'locked' ? 'text-gray-400' : 'text-gray-600'}`}>
                          {getModuleIcon(module.type)}
                        </div>
                        <Badge 
                          variant="secondary" 
                          className={`text-xs ${status === 'locked' ? 'opacity-50' : ''}`}
                        >
                          {module.type}
                        </Badge>
                      </div>
                      
                      <h4 className={`font-medium text-sm leading-tight mb-1 ${
                        status === 'locked' ? 'text-gray-400' : ''
                      }`}>
                        {module.title}
                      </h4>
                      
                      <div className={`text-xs ${
                        status === 'locked' ? 'text-gray-400' : 'text-gray-500'
                      }`}>
                        {formatDuration(module.duration)}
                      </div>
                    </div>
                  </div>
                  
                  {/* Status Indicator */}
                  <div className="flex-shrink-0 ml-2">
                    {status === 'current' && (
                      <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        
        {!isEnrolled && (
          <div className="p-4 bg-gray-50 border-t">
            <div className="text-center">
              <svg className="w-8 h-8 text-gray-400 mx-auto mb-2" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
              </svg>
              <p className="text-sm text-gray-600 mb-2">
                Enroll to access all course content
              </p>
              <p className="text-xs text-gray-500">
                {modules.length} lessons • {formatDuration(modules.reduce((sum, m) => sum + m.duration, 0))} total
              </p>
            </div>
          </div>
        )}
      </CardBody>
    </Card>
  );
}
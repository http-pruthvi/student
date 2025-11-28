import React from 'react';
import Link from 'next/link';
import Card from '@/components/ui/Card';

interface ResourceCardProps {
  resource: {
    id: string;
    title: string;
    description: string;
    category: string;
    type: string;
    url: string;
    thumbnail?: string;
    is_free: boolean;
    tags: string[];
    created_at: string;
  };
}

const ResourceCard: React.FC<ResourceCardProps> = ({ resource }) => {
  return (
    <Card className="h-full hover:shadow-lg transition-shadow duration-300">
      <div className="p-6 h-full flex flex-col">
        {resource.thumbnail && (
          <div className="mb-4">
            <img 
              src={resource.thumbnail} 
              alt={resource.title} 
              className="w-full h-40 object-cover rounded-lg"
            />
          </div>
        )}
        
        <div className="flex justify-between items-start mb-2">
          <h3 className="text-lg font-semibold text-gray-900 line-clamp-2">
            {resource.title}
          </h3>
          {resource.is_free && (
            <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-purple-100 text-purple-800">
              Free
            </span>
          )}
        </div>
        
        <p className="text-gray-600 text-sm line-clamp-3 mb-4">
          {resource.description}
        </p>
        
        <div className="mt-auto">
          <div className="flex flex-wrap gap-1 mb-4">
            <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-blue-100 text-blue-800">
              {resource.category}
            </span>
            <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-green-100 text-green-800">
              {resource.type}
            </span>
          </div>
          
          <div className="flex justify-between items-center">
            <div className="text-xs text-gray-500">
              {new Date(resource.created_at).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric'
              })}
            </div>
            <Link href={`/resources/${resource.id}`}>
              <button className="text-blue-600 hover:text-blue-800 text-sm font-medium">
                View Details
              </button>
            </Link>
          </div>
        </div>
      </div>
    </Card>
  );
};

export default ResourceCard;
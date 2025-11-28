import React from 'react';
import Link from 'next/link';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';

interface ScholarshipCardProps {
  scholarship: {
    id: string;
    name: string;
    description: string;
    amount: string;
    state: string;
    category: string;
    type: string;
    deadline: string;
    branch: string[];
  };
}

const ScholarshipCard: React.FC<ScholarshipCardProps> = ({ scholarship }) => {
  const daysUntilDeadline = Math.ceil(
    (new Date(scholarship.deadline).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
  );

  return (
    <Card className="h-full hover:shadow-lg transition-shadow duration-300">
      <div className="p-6 h-full flex flex-col">
        <div className="flex justify-between items-start">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 line-clamp-2">
              {scholarship.name}
            </h3>
            <div className="mt-2 flex flex-wrap gap-1">
              <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-blue-100 text-blue-800">
                {scholarship.type}
              </span>
              <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-green-100 text-green-800">
                {scholarship.category}
              </span>
            </div>
          </div>
          <button className="text-gray-400 hover:text-red-500">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
            </svg>
          </button>
        </div>

        <p className="mt-3 text-gray-600 text-sm line-clamp-3">
          {scholarship.description}
        </p>

        <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
          <div>
            <div className="text-gray-500">Amount</div>
            <div className="font-semibold text-gray-900">{scholarship.amount}</div>
          </div>
          <div>
            <div className="text-gray-500">State</div>
            <div className="font-semibold text-gray-900">{scholarship.state}</div>
          </div>
          <div>
            <div className="text-gray-500">Deadline</div>
            <div className={`font-semibold ${daysUntilDeadline < 30 ? 'text-red-600' : 'text-gray-900'}`}>
              {new Date(scholarship.deadline).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric'
              })}
            </div>
          </div>
          <div>
            <div className="text-gray-500">Branch</div>
            <div className="font-semibold text-gray-900 truncate" title={scholarship.branch.join(', ')}>
              {scholarship.branch.slice(0, 2).join(', ')}
              {scholarship.branch.length > 2 ? ` +${scholarship.branch.length - 2}` : ''}
            </div>
          </div>
        </div>

        <div className="mt-auto pt-4 flex justify-between items-center">
          <div className={`text-sm ${daysUntilDeadline < 30 ? 'text-red-600' : 'text-gray-500'}`}>
            {daysUntilDeadline > 0 
              ? `${daysUntilDeadline} days left` 
              : 'Deadline passed'}
          </div>
          <Link href={`/scholarships/${scholarship.id}`}>
            <Button variant="outline" size="sm">
              View Details
            </Button>
          </Link>
        </div>
      </div>
    </Card>
  );
};

export default ScholarshipCard;
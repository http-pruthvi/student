import React from 'react';
import Link from 'next/link';
import Card, { CardBody } from '@/components/ui/Card';
import Button from '@/components/ui/Button';

interface MentorProps {
    id: string;
    name: string;
    role: string;
    company: string;
    imageUrl?: string;
    rating: number;
    reviews: number;
    expertise: string[];
}

const MentorCard: React.FC<{ mentor: MentorProps }> = ({ mentor }) => {
    return (
        <Card className="hover:shadow-lg transition-shadow duration-200 h-full flex flex-col">
            <CardBody className="p-6 flex flex-col h-full">
                <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center">
                        <div className="w-16 h-16 bg-gray-200 rounded-full overflow-hidden mr-4 flex-shrink-0">
                            {mentor.imageUrl ? (
                                <img src={mentor.imageUrl} alt={mentor.name} className="w-full h-full object-cover" />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center text-2xl bg-blue-100 text-blue-600 font-bold">
                                    {mentor.name.charAt(0)}
                                </div>
                            )}
                        </div>
                        <div>
                            <h3 className="font-bold text-lg text-gray-900">{mentor.name}</h3>
                            <p className="text-sm text-gray-600">{mentor.role}</p>
                            <p className="text-xs text-gray-500">{mentor.company}</p>
                        </div>
                    </div>
                    <div className="flex items-center bg-yellow-50 px-2 py-1 rounded">
                        <span className="text-yellow-500 mr-1">★</span>
                        <span className="font-bold text-sm text-gray-800">{mentor.rating}</span>
                        <span className="text-xs text-gray-500 ml-1">({mentor.reviews})</span>
                    </div>
                </div>

                <div className="mb-4 flex-grow">
                    <div className="flex flex-wrap gap-2">
                        {mentor.expertise.map((skill, index) => (
                            <span key={index} className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-full">
                                {skill}
                            </span>
                        ))}
                    </div>
                </div>

                <div className="mt-auto pt-4 border-t border-gray-100 flex space-x-2">
                    <Link href={`/mentorship/mentor/${mentor.id}`} className="flex-1">
                        <Button variant="outline" className="w-full">View Profile</Button>
                    </Link>
                    <Button className="flex-1">Request</Button>
                </div>
            </CardBody>
        </Card>
    );
};

export default MentorCard;

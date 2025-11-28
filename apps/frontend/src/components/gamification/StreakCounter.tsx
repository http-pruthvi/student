import React from 'react';
import Link from 'next/link';

interface StreakCounterProps {
  streak: number;
  points: number;
}

const StreakCounter: React.FC<StreakCounterProps> = ({ streak, points }) => {
  return (
    <Link href="/gamification/rewards" className="group flex items-center space-x-3 bg-orange-50 hover:bg-orange-100 px-3 py-1.5 rounded-full transition-all duration-200 border border-orange-100 hover:border-orange-200 cursor-pointer mr-4">
      <div className="flex items-center" title="Daily Streak">
        <span className="text-xl group-hover:scale-110 transition-transform duration-200">🔥</span>
        <span className="ml-1 font-bold text-orange-600 text-sm">{streak}</span>
      </div>
      <div className="w-px h-4 bg-orange-200"></div>
      <div className="flex items-center" title="Learning Points">
        <span className="text-lg group-hover:scale-110 transition-transform duration-200">💎</span>
        <span className="ml-1 font-bold text-blue-600 text-sm">{points}</span>
      </div>
    </Link>
  );
};

export default StreakCounter;

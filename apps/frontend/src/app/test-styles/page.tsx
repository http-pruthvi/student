import React from 'react';

export default function TestStylesPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center p-8">
      <div className="bg-white rounded-xl shadow-2xl p-8 max-w-md w-full">
        <h1 className="text-3xl font-bold text-gray-900 mb-4">Style Test</h1>
        <p className="text-gray-600 mb-6">Testing if Tailwind CSS is working properly.</p>
        
        <div className="space-y-4">
          <button className="w-full bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors">
            Primary Button
          </button>
          
          <button className="w-full border-2 border-gray-300 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors">
            Secondary Button
          </button>
          
          <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded">
            Success message styling test
          </div>
          
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-red-500 h-16 rounded"></div>
            <div className="bg-green-500 h-16 rounded"></div>
            <div className="bg-blue-500 h-16 rounded"></div>
          </div>
        </div>
      </div>
    </div>
  );
}
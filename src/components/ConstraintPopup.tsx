'use client';

import { useState } from 'react';
import { getConstraintDescription } from '@/lib/constraintDescriptions';

interface ConstraintPopupProps {
  constraint: string;
  children: React.ReactNode;
  className?: string;
}

export default function ConstraintPopup({ 
  constraint, 
  children, 
  className = '' 
}: ConstraintPopupProps) {
  const [isOpen, setIsOpen] = useState(false);

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsOpen(true);
  };

  const closePopup = () => {
    setIsOpen(false);
  };

  const description = getConstraintDescription(constraint);

  return (
    <>
      {/* Trigger */}
      <div 
        className={`${className} cursor-pointer hover:opacity-80 transition-opacity`}
        onClick={handleClick}
        title="Click for more info"
      >
        {children}
      </div>

      {/* Modal Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
          onClick={closePopup}
        >
          {/* Modal Content */}
          <div 
            className="bg-white rounded-xl shadow-2xl max-w-md w-full mx-4 p-6 relative"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-gray-800 capitalize">
                {constraint}
              </h3>
              <button
                onClick={closePopup}
                className="text-gray-400 hover:text-gray-600 text-2xl font-bold w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 transition-colors"
                aria-label="Close"
              >
                ×
              </button>
            </div>

            {/* Description */}
            <p className="text-gray-600 leading-relaxed">
              {description}
            </p>

            {/* Close Button */}
            <div className="mt-6 flex justify-end">
              <button
                onClick={closePopup}
                className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-2 rounded-lg font-medium transition-colors"
              >
                Got it!
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

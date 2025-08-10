import React from 'react';
import { Button } from '@/components/ui/button';
import { Calendar, Grid3X3, Trophy, Star, Image } from 'lucide-react';
import Link from 'next/link';

interface EmptyStateProps {
  type: 'all' | 'daily' | 'random' | 'filtered' | 'grades';
  filterType?: string;
}

export default function EmptyState({ type, filterType }: EmptyStateProps) {
  const getEmptyStateContent = () => {
    switch (type) {
      case 'all':
        return {
          icon: <div className="text-6xl mb-4">🎯</div>,
          title: "No puzzles completed yet",
          description: "Complete some puzzles to see them appear in your gallery!",
          action: (
            <Link href="/">
              <Button className="bg-blue-500 hover:bg-blue-600 text-white">
                Solve Your First Puzzle
              </Button>
            </Link>
          )
        };
      
      case 'daily':
        return {
          icon: <Calendar className="w-16 h-16 text-blue-500 mb-4" />,
          title: "No daily puzzles completed",
          description: "Daily puzzles are a great way to build consistency and track your progress over time!",
          action: (
            <Link href="/">
              <Button className="bg-blue-500 hover:bg-blue-600 text-white">
                Try Today's Daily Puzzle
              </Button>
            </Link>
          )
        };
      
      case 'random':
        return {
          icon: <Grid3X3 className="w-16 h-16 text-purple-500 mb-4" />,
          title: "No random puzzles completed",
          description: "Random puzzles are perfect for practicing and improving your Pokémon knowledge!",
          action: (
            <Link href="/">
              <Button className="bg-purple-500 hover:bg-purple-600 text-white">
                Generate Random Puzzle
              </Button>
            </Link>
          )
        };
      
      case 'grades':
        return {
          icon: <Trophy className="w-16 h-16 text-yellow-500 mb-4" />,
          title: `No ${filterType} grades yet`,
          description: filterType === 'S+' 
            ? "S+ grades require perfect games with 90%+ performance. Keep practicing!" 
            : `${filterType} grades are within reach! Each puzzle is a chance to improve.`,
          action: (
            <Link href="/">
              <Button className="bg-yellow-500 hover:bg-yellow-600 text-white">
                {filterType === 'S+' ? 'Chase Perfection' : 'Keep Practicing'}
              </Button>
            </Link>
          )
        };
      
      case 'filtered':
        return {
          icon: <div className="text-6xl mb-4">🔍</div>,
          title: "No puzzles match your filters",
          description: "Try adjusting your filters or complete more puzzles to see results here.",
          action: (
            <Button 
              variant="outline" 
              onClick={() => window.location.reload()}
              className="border-gray-400 text-gray-600 hover:bg-gray-100"
            >
              Clear All Filters
            </Button>
          )
        };
      
      default:
        return {
          icon: <Image className="w-16 h-16 text-gray-400 mb-4" aria-label="Empty gallery" />,
          title: "Nothing to see here",
          description: "Complete some puzzles to fill up your gallery!",
          action: null
        };
    }
  };

  const content = getEmptyStateContent();

  return (
    <div className="text-center py-16 px-8 max-w-md mx-auto">
      <div className="flex justify-center mb-6">
        {content.icon}
      </div>
      <h3 className="text-xl font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
        {content.title}
      </h3>
      <p className="mb-8 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
        {content.description}
      </p>
      {content.action && (
        <div className="flex justify-center">
          {content.action}
        </div>
      )}
      
      {/* Fun Pokemon fact for motivation */}
      <div className="mt-8 p-4 rounded-lg" style={{ backgroundColor: 'var(--bg-secondary)' }}>
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
          💡 <strong>Did you know?</strong> There are over 1,000 Pokémon to discover in your puzzles!
        </p>
      </div>
    </div>
  );
}

'use client';

import { useState } from 'react';
import PuzzleGrid from '@/components/PuzzleGrid';
import Header from '@/components/Header';
import { ErrorBoundary } from '@/components/ErrorBoundary';

export default function Home() {
  const [gridSize, setGridSize] = useState<'2x2' | '3x3' | '4x4'>('3x3');

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50">
      <Header />
      <main className="px-4 py-8">
        <div className="max-w-5xl mx-auto">

        {/* Grid Size Selector */}
        <div className="flex justify-center mb-8">
          <div className="bg-white rounded-xl p-2 shadow-lg border border-slate-200">
            {(['2x2', '3x3', '4x4'] as const).map((size) => (
              <button
                key={size}
                onClick={() => setGridSize(size)}
                className={`px-6 py-3 rounded-lg text-sm font-bold transition-all mx-1 ${
                  gridSize === size
                    ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg transform scale-105'
                    : 'text-slate-700 hover:bg-slate-100 hover:transform hover:scale-102'
                }`}
              >
                {size.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        {/* Puzzle Grid */}
        <ErrorBoundary
          fallback={
            <div className="text-center p-8 bg-yellow-50 rounded-lg border border-yellow-200">
              <h3 className="text-lg font-bold text-yellow-800 mb-2">Game Temporarily Unavailable</h3>
              <p className="text-yellow-700 mb-4">The puzzle generator is experiencing issues. Please refresh the page.</p>
              <button
                onClick={() => window.location.reload()}
                className="bg-yellow-600 text-white px-4 py-2 rounded hover:bg-yellow-700"
              >
                Refresh Page
              </button>
            </div>
          }
        >
          <PuzzleGrid size={gridSize} />
        </ErrorBoundary>
        </div>
      </main>
    </div>
  );
}
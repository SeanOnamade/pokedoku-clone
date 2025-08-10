import React from 'react';
import { Search, Filter, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface EmptyStateProps {
  searchQuery?: string;
  onClearSearch?: () => void;
  onClearFilters?: () => void;
}

export default function EmptyState({ searchQuery, onClearSearch, onClearFilters }: EmptyStateProps) {
  if (searchQuery) {
    return (
      <div className="text-center py-16">
        <div className="text-6xl mb-6">🔍</div>
        <h2 className="text-2xl font-bold mb-4" style={{ color: 'var(--text-primary)' }}>
          No Pokémon Found
        </h2>
        <p className="text-lg mb-6" style={{ color: 'var(--text-secondary)' }}>
          No Pokémon match your search for "{searchQuery}"
        </p>
        <div className="space-y-4">
          <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            Try:
            <ul className="mt-2 space-y-1">
              <li>• Checking your spelling</li>
              <li>• Using different keywords</li>
              <li>• Searching for partial names (e.g., "pika" for Pikachu)</li>
              <li>• Using filters for properties like "Legendary" or "Fire type"</li>
            </ul>
          </div>
          {onClearSearch && (
            <Button variant="outline" onClick={onClearSearch}>
              <RotateCcw className="w-4 h-4 mr-2" />
              Clear Search
            </Button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="text-center py-16">
      <div className="text-6xl mb-6">🎯</div>
      <h2 className="text-2xl font-bold mb-4" style={{ color: 'var(--text-primary)' }}>
        No Pokémon Match Your Filters
      </h2>
      <p className="text-lg mb-6" style={{ color: 'var(--text-secondary)' }}>
        Try adjusting your filters to see more results
      </p>
      <div className="space-y-4">
        <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>
          Suggestions:
          <ul className="mt-2 space-y-1">
            <li>• Remove some type filters</li>
            <li>• Try different generations or regions</li>
            <li>• Include more evolution stages</li>
            <li>• Clear special category filters</li>
          </ul>
        </div>
        {onClearFilters && (
          <Button variant="outline" onClick={onClearFilters}>
            <Filter className="w-4 h-4 mr-2" />
            Clear All Filters
          </Button>
        )}
      </div>
    </div>
  );
}

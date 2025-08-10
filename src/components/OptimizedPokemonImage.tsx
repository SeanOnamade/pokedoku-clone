'use client';

import { useState, useCallback } from 'react';
import Image from 'next/image';

interface OptimizedPokemonImageProps {
  src: string;
  alt: string;
  className?: string;
  priority?: boolean;
  sizes?: string;
  fallbackText?: string;
}

export default function OptimizedPokemonImage({
  src,
  alt,
  className = '',
  priority = false,
  sizes = '(max-width: 768px) 64px, 96px',
  fallbackText
}: OptimizedPokemonImageProps) {
  const [imageError, setImageError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const handleImageError = useCallback(() => {
    setImageError(true);
    setIsLoading(false);
  }, []);

  const handleImageLoad = useCallback(() => {
    setIsLoading(false);
  }, []);

  // Show fallback if image fails to load
  if (imageError) {
    return (
      <div className={`bg-gray-100 dark:bg-gray-700 rounded flex items-center justify-center ${className}`}>
        <span className="text-xs font-bold text-gray-600 dark:text-gray-300">
          {fallbackText || alt.charAt(0).toUpperCase()}
        </span>
      </div>
    );
  }

  return (
    <div className={`relative ${className}`}>
      {/* Loading placeholder */}
      {isLoading && (
        <div className="absolute inset-0 bg-gray-100 dark:bg-gray-700 rounded animate-pulse" />
      )}
      
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        className={`object-contain transition-opacity duration-200 ${
          isLoading ? 'opacity-0' : 'opacity-100'
        }`}
        onError={handleImageError}
        onLoad={handleImageLoad}
        // Performance optimizations
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        quality={85}
      />
    </div>
  );
}

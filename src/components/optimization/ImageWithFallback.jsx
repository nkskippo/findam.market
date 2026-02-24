import React, { useState } from 'react';
import { useConnectionSpeed } from './ConnectionAwareLoader';

/**
 * Optimized image component with connection-aware loading and fallbacks
 */
export default function ImageWithFallback({ 
  src, 
  thumbnail, 
  alt = '', 
  className = '',
  aspectRatio = '4/3',
  fallback = null 
}) {
  const [hasError, setHasError] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const { isSlow, imageQuality } = useConnectionSpeed();

  // Use thumbnail on slow connections
  const imageSrc = isSlow && thumbnail ? thumbnail : src;

  if (hasError || !src) {
    return (
      <div 
        className={`${className} bg-slate-100 flex items-center justify-center text-slate-300`}
        style={{ aspectRatio }}
      >
        {fallback || (
          <div className="text-center">
            <div className="text-4xl mb-2">📷</div>
            <span className="text-xs">No image</span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="relative" style={{ aspectRatio }}>
      {/* Skeleton loader */}
      {!isLoaded && (
        <div className="absolute inset-0 bg-slate-200 animate-pulse" />
      )}
      
      {/* Actual image */}
      <img
        src={imageSrc}
        alt={alt}
        className={`${className} ${!isLoaded ? 'opacity-0' : 'opacity-100'} transition-opacity duration-300`}
        loading="lazy"
        decoding="async"
        onLoad={() => setIsLoaded(true)}
        onError={() => setHasError(true)}
      />
    </div>
  );
}
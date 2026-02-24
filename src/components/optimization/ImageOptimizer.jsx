import React, { useState } from 'react';

export default function ImageOptimizer({ 
  src, 
  alt, 
  className = '',
  width,
  height,
  priority = false,
  onLoad,
  onError
}) {
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);

  const handleLoad = () => {
    setLoaded(true);
    if (onLoad) onLoad();
  };

  const handleError = () => {
    setError(true);
    if (onError) onError();
  };

  // Generate placeholder
  const placeholder = `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${width || 400} ${height || 300}'%3E%3Crect fill='%23f1f5f9' width='${width || 400}' height='${height || 300}'/%3E%3C/svg%3E`;

  if (error) {
    return (
      <div 
        className={`${className} bg-slate-100 flex items-center justify-center`}
        style={{ width, height }}
      >
        <span className="text-slate-400 text-xs">Image unavailable</span>
      </div>
    );
  }

  return (
    <>
      {!loaded && (
        <div 
          className={`${className} animate-pulse bg-slate-200`}
          style={{ width, height }}
        />
      )}
      <img
        src={src || placeholder}
        alt={alt}
        className={`${className} ${loaded ? 'opacity-100' : 'opacity-0'} transition-opacity duration-300`}
        width={width}
        height={height}
        loading={priority ? 'eager' : 'lazy'}
        onLoad={handleLoad}
        onError={handleError}
        style={{ display: loaded ? 'block' : 'none' }}
      />
    </>
  );
}
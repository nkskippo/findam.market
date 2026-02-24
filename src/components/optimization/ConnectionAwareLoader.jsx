import React, { useState, useEffect } from 'react';

/**
 * Detects connection speed and adapts image quality/loading strategy
 */
export function useConnectionSpeed() {
  const [connectionType, setConnectionType] = useState('4g');
  const [saveData, setSaveData] = useState(false);

  useEffect(() => {
    // Check if Network Information API is available
    const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    
    if (connection) {
      const updateConnection = () => {
        setConnectionType(connection.effectiveType || '4g');
        setSaveData(connection.saveData || false);
      };
      
      updateConnection();
      connection.addEventListener('change', updateConnection);
      
      return () => connection.removeEventListener('change', updateConnection);
    }
  }, []);

  const isSlow = connectionType === 'slow-2g' || connectionType === '2g' || connectionType === '3g' || saveData;
  
  return {
    connectionType,
    saveData,
    isSlow,
    imageQuality: isSlow ? 'low' : 'high',
    shouldLazyLoad: isSlow,
    maxImages: isSlow ? 20 : 50
  };
}

/**
 * Progressive image loader - shows low quality first, then high quality
 */
export function ProgressiveImage({ src, thumbnail, alt, className }) {
  const [currentSrc, setCurrentSrc] = useState(thumbnail || src);
  const [isLoading, setIsLoading] = useState(true);
  const { isSlow } = useConnectionSpeed();

  useEffect(() => {
    if (!thumbnail || isSlow) {
      setCurrentSrc(src);
      setIsLoading(false);
      return;
    }

    // Load high-res in background
    const img = new Image();
    img.src = src;
    img.onload = () => {
      setCurrentSrc(src);
      setIsLoading(false);
    };
    img.onerror = () => {
      setIsLoading(false);
    };
  }, [src, thumbnail, isSlow]);

  return (
    <div className="relative">
      <img
        src={currentSrc}
        alt={alt}
        className={`${className} ${isLoading ? 'blur-sm' : ''} transition-all duration-300`}
        loading="lazy"
      />
      {isLoading && (
        <div className="absolute inset-0 bg-slate-100 animate-pulse" />
      )}
    </div>
  );
}

/**
 * Adaptive image URL - returns thumbnail or full based on connection
 */
export function getAdaptiveImageUrl(imageUrl, { connectionType, isSlow }) {
  if (!imageUrl) return null;
  
  // If slow connection, try to use thumbnail version
  if (isSlow) {
    // Check if we have a thumbnail URL pattern
    if (imageUrl.includes('/upload/')) {
      // Supabase/Cloudflare - add transformation
      return imageUrl.replace('/upload/', '/upload/w_400,q_70,f_auto/');
    }
  }
  
  return imageUrl;
}

export default function ConnectionAwareLoader({ children }) {
  const connection = useConnectionSpeed();
  
  return (
    <div data-connection={connection.connectionType} data-slow={connection.isSlow}>
      {children}
    </div>
  );
}
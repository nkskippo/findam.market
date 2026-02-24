import React, { useState, useEffect, useRef } from 'react';

export default function LazyImage({ 
  src, 
  alt, 
  className = '', 
  placeholder = 'blur',
  aspectRatio = 'aspect-video',
  thumbnail = null // Optional thumbnail URL for faster load
}) {
  const [isLoading, setIsLoading] = useState(true);
  const [isInView, setIsInView] = useState(false);
  const [blurDataUrl, setBlurDataUrl] = useState('');
  const imgRef = useRef(null);

  // Generate blur placeholder on mount
  useEffect(() => {
    if (placeholder === 'blur' && src) {
      // Create a small blurred version of the image
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 10;
        canvas.height = 10;
        const ctx = canvas.getContext('2d');
        ctx.filter = 'blur(5px)';
        ctx.drawImage(img, 0, 0, 10, 10);
        setBlurDataUrl(canvas.toDataURL());
      };
      img.src = src;
    }
  }, [src, placeholder]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsInView(true);
          observer.disconnect();
        }
      },
      {
        rootMargin: '50px'
      }
    );

    if (imgRef.current) {
      observer.observe(imgRef.current);
    }

    return () => observer.disconnect();
  }, []);

  return (
    <div 
      ref={imgRef} 
      className={`relative ${aspectRatio} overflow-hidden ${className}`}
      style={{
        backgroundColor: '#f1f5f9',
        backgroundImage: thumbnail ? `url(${thumbnail})` : (blurDataUrl ? `url(${blurDataUrl})` : undefined),
        backgroundSize: 'cover',
        backgroundPosition: 'center'
      }}
    >
      {isInView && (
        <img
          src={thumbnail || src}
          alt={alt}
          loading="lazy"
          onLoad={() => {
            setIsLoading(false);
            // Load full-size image if thumbnail was shown
            if (thumbnail && src !== thumbnail) {
              const fullImg = new Image();
              fullImg.src = src;
            }
          }}
          className={`w-full h-full object-cover transition-opacity duration-300 ${
            isLoading ? 'opacity-0' : 'opacity-100'
          }`}
        />
      )}
    </div>
  );
}
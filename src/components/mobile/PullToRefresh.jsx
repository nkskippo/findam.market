import React, { useState, useEffect, useRef } from 'react';
import { RefreshCw } from 'lucide-react';

export default function PullToRefresh({ onRefresh, children }) {
  const [pulling, setPulling] = useState(false);
  const [pullDistance, setPullDistance] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const startY = useRef(0);
  const startX = useRef(0);
  const containerRef = useRef(null);
  const pullingRef = useRef(false);
  const pullDistanceRef = useRef(0);
  const refreshingRef = useRef(false);
  
  const threshold = 80;

  // Sync refs with state
  useEffect(() => {
    pullingRef.current = pulling;
    pullDistanceRef.current = pullDistance;
    refreshingRef.current = refreshing;
  }, [pulling, pullDistance, refreshing]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleTouchStart = (e) => {
      if (window.scrollY === 0 && !refreshingRef.current) {
        startY.current = e.touches[0].clientY;
        startX.current = e.touches[0].clientX;
      }
    };

    const handleTouchMove = (e) => {
      if (startY.current === 0 || refreshingRef.current) return;

      const currentY = e.touches[0].clientY;
      const currentX = e.touches[0].clientX;
      const deltaY = currentY - startY.current;
      const deltaX = currentX - startX.current;

      // Cancel if horizontal movement is greater than vertical
      if (Math.abs(deltaX) > Math.abs(deltaY)) {
        startY.current = 0;
        startX.current = 0;
        return;
      }

      if (deltaY > 0 && window.scrollY === 0) {
        setPulling(true);
        
        // Add resistance curve for natural feel
        const resistance = deltaY / 2.5;
        setPullDistance(Math.min(resistance, threshold * 1.3));
        
        if (deltaY > 10) {
          e.preventDefault();
        }
      }
    };

    const handleTouchEnd = async () => {
      const currentPullDistance = pullDistanceRef.current;
      
      if (currentPullDistance > threshold && !refreshingRef.current) {
        setRefreshing(true);
        setPullDistance(threshold);
        
        try {
          const startTime = Date.now();
          await onRefresh();
          const elapsed = Date.now() - startTime;
          
          // Minimum 600ms refresh duration for smooth UX
          if (elapsed < 600) {
            await new Promise(r => setTimeout(r, 600 - elapsed));
          }
        } catch (error) {
          console.error('Refresh error:', error);
        }
        
        setRefreshing(false);
      }
      
      setPulling(false);
      setPullDistance(0);
      startY.current = 0;
      startX.current = 0;
    };

    container.addEventListener('touchstart', handleTouchStart, { passive: true });
    container.addEventListener('touchmove', handleTouchMove, { passive: false });
    container.addEventListener('touchend', handleTouchEnd, { passive: true });

    return () => {
      container.removeEventListener('touchstart', handleTouchStart);
      container.removeEventListener('touchmove', handleTouchMove);
      container.removeEventListener('touchend', handleTouchEnd);
    };
  }, [onRefresh]);

  const rotation = Math.min((pullDistance / threshold) * 360, 360);
  const isReady = pullDistance > threshold;

  return (
    <div ref={containerRef} className="relative">
      {/* Pull indicator */}
      {(pulling || refreshing) && (
        <div 
          className="absolute top-0 left-0 right-0 flex items-center justify-center transition-all"
          style={{ 
            height: `${pullDistance}px`,
            opacity: pullDistance / threshold
          }}
        >
          <div className="bg-white dark:bg-slate-800 rounded-full p-2 shadow-lg">
            <RefreshCw 
              className={`w-5 h-5 transition-colors ${
                refreshing 
                  ? 'animate-spin text-emerald-600' 
                  : isReady 
                    ? 'text-emerald-700' 
                    : 'text-emerald-400'
              }`}
              style={{ 
                transform: refreshing ? 'none' : `rotate(${rotation}deg)`,
                transition: refreshing ? 'none' : 'transform 0.1s'
              }}
            />
          </div>
        </div>
      )}
      
      {/* Content */}
      <div 
        style={{ 
          transform: `translateY(${pullDistance}px)`,
          transition: pulling ? 'none' : 'transform 0.3s ease-out'
        }}
      >
        {children}
      </div>
    </div>
  );
}
import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

// Global scroll storage per page (persists across component unmounts)
const globalScrollPositions = new Map();

// Pages that should preserve scroll (feed/listing pages only)
const PRESERVE_SCROLL_PAGES = ['Home', 'Listings', 'Properties', 'Vehicles', 'Jobs', 'ShopsDirectory'];

/**
 * Hook to save and restore scroll position ONLY for feed/listing pages.
 * Detail pages always start at top.
 */
export function useScrollMemory(pageName) {
  const location = useLocation();
  const shouldPreserve = PRESERVE_SCROLL_PAGES.includes(pageName);
  
  // Restore scroll only for feed pages
  useEffect(() => {
    const timer = setTimeout(() => {
      if (shouldPreserve) {
        const savedPosition = globalScrollPositions.get(pageName) || 0;
        window.scrollTo(0, savedPosition);
      } else {
        // Always reset scroll for detail pages
        window.scrollTo(0, 0);
      }
    }, 50);

    return () => clearTimeout(timer);
  }, [pageName, location.pathname, shouldPreserve]);

  // Save scroll position only for feed pages
  useEffect(() => {
    if (!shouldPreserve) return;

    const saveScroll = throttle(() => {
      globalScrollPositions.set(pageName, window.scrollY);
    }, 300);

    window.addEventListener('scroll', saveScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', saveScroll);
      // Final save on unmount
      globalScrollPositions.set(pageName, window.scrollY);
    };
  }, [pageName, shouldPreserve]);

  return useRef(null);
}

// Throttle helper
function throttle(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}
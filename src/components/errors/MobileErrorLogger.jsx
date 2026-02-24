import { useEffect } from 'react';

export default function MobileErrorLogger() {
  useEffect(() => {
    // Detect if mobile
    const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
    
    if (isMobile) {
      console.log('[Mobile Debug] Device detected as mobile');
      
      // Log route changes
      const logRouteChange = () => {
        console.log('[Mobile Debug] Route changed:', window.location.href);
        console.log('[Mobile Debug] Query params:', window.location.search);
      };
      
      // Listen for navigation
      window.addEventListener('popstate', logRouteChange);
      
      // Override console.error to track mobile errors
      const originalError = console.error;
      console.error = (...args) => {
        originalError(...args);
        console.log('[Mobile Debug] Error captured:', ...args);
      };
      
      // Log initial load
      logRouteChange();
      
      return () => {
        window.removeEventListener('popstate', logRouteChange);
        console.error = originalError;
      };
    }
  }, []);
  
  return null;
}
import { useEffect } from 'react';

export default function PerformanceMonitor() {
  useEffect(() => {
    // Monitor page load performance
    if (typeof window !== 'undefined' && window.performance) {
      const perfData = window.performance.timing;
      const pageLoadTime = perfData.loadEventEnd - perfData.navigationStart;
      
      if (pageLoadTime > 0) {
        console.log('[Performance] Page Load Time:', pageLoadTime + 'ms');
        
        // Log slow pages
        if (pageLoadTime > 3000) {
          console.warn('[Performance] Slow page load detected:', {
            loadTime: pageLoadTime,
            page: window.location.pathname,
            dns: perfData.domainLookupEnd - perfData.domainLookupStart,
            tcp: perfData.connectEnd - perfData.connectStart,
            request: perfData.responseEnd - perfData.requestStart,
            dom: perfData.domComplete - perfData.domLoading
          });
        }
      }
    }

    // Monitor JavaScript errors
    const handleError = (event) => {
      console.error('[Error Monitor]', {
        message: event.message,
        source: event.filename,
        line: event.lineno,
        column: event.colno,
        error: event.error?.stack,
        timestamp: new Date().toISOString(),
        url: window.location.href,
        userAgent: navigator.userAgent
      });
    };

    // Monitor unhandled promise rejections
    const handleRejection = (event) => {
      console.error('[Unhandled Rejection]', {
        reason: event.reason,
        promise: event.promise,
        timestamp: new Date().toISOString(),
        url: window.location.href
      });
    };

    window.addEventListener('error', handleError);
    window.addEventListener('unhandledrejection', handleRejection);

    return () => {
      window.removeEventListener('error', handleError);
      window.removeEventListener('unhandledrejection', handleRejection);
    };
  }, []);

  return null;
}
import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { AlertCircle, CheckCircle, Wifi, WifiOff } from 'lucide-react';
import { toast } from 'sonner';

export default function HealthCheck() {
  const [online, setOnline] = useState(navigator.onLine);
  const [apiHealthy, setApiHealthy] = useState(true);
  const [lastCheck, setLastCheck] = useState(null);
  const [failureCount, setFailureCount] = useState(0);

  useEffect(() => {
    const handleOnline = () => {
      setOnline(true);
      setFailureCount(0);
      checkHealth();
    };
    const handleOffline = () => {
      setOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Check health every 10 minutes (less aggressive)
    checkHealth();
    const interval = setInterval(checkHealth, 10 * 60 * 1000);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      clearInterval(interval);
    };
  }, []);

  const checkHealth = async () => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000); // 5s timeout
      
      // Lightweight health check with timeout
      await Promise.race([
        base44.entities.Ad.filter({ status: 'active' }, '-created_date', 1),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Health check timeout')), 5000)
        )
      ]);
      
      clearTimeout(timeoutId);
      
      // Reset failure count on success
      if (failureCount > 0) {
        setFailureCount(0);
        setApiHealthy(true);
      }
      setLastCheck(new Date());
    } catch (error) {
      console.warn('[Health Check] Failed:', error.message);
      
      // Only show warning after 2 consecutive failures to avoid false positives
      const newFailureCount = failureCount + 1;
      setFailureCount(newFailureCount);
      
      if (newFailureCount >= 2) {
        setApiHealthy(false);
      }
      setLastCheck(new Date());
    }
  };

  // Don't show anything - let offline indicator handle it
  return null;
}
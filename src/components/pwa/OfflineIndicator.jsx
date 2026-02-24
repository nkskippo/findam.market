import React, { useState, useEffect } from 'react';
import { WifiOff, Wifi, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import offlineStorage from './OfflineStorage';

export default function OfflineIndicator() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [showOffline, setShowOffline] = useState(false);
  const [showReconnected, setShowReconnected] = useState(false);
  const [cachedItemsCount, setCachedItemsCount] = useState(0);

  useEffect(() => {
    // Check cached items count
    offlineStorage.init().then(() => {
      offlineStorage.getAds().then(ads => setCachedItemsCount(ads.length));
    });

    const handleOnline = () => {
      setIsOnline(true);
      setShowOffline(false);
      setShowReconnected(true);

      // Auto-hide reconnected message after 3 seconds
      setTimeout(() => setShowReconnected(false), 3000);

      // Sync any pending data
      window.dispatchEvent(new CustomEvent('app-online'));
    };

    const handleOffline = () => {
      setIsOnline(false);
      setShowOffline(true);
      setShowReconnected(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (showReconnected) {
    return (
      <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 animate-in slide-in-from-top-2">
        <div className="bg-emerald-600 text-white px-4 py-2 rounded-full shadow-lg flex items-center gap-2">
          <Wifi className="w-4 h-4" />
          <span className="text-sm font-medium">Back online! Syncing...</span>
        </div>
      </div>
    );
  }

  if (!showOffline) return null;

  return (
    <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 animate-in slide-in-from-top-2">
      <div className="bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-3 max-w-sm">
        <div className="p-2 bg-red-500/20 rounded-full">
          <WifiOff className="w-4 h-4" />
        </div>
        <div className="flex-1">
          <p className="text-sm font-medium">You're offline</p>
          {cachedItemsCount > 0 && (
            <p className="text-xs text-slate-400">
              {cachedItemsCount} items cached for offline viewing
            </p>
          )}
        </div>
        <Download className="w-4 h-4 text-slate-400" />
      </div>
    </div>
  );
}
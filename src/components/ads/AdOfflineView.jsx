import React, { useEffect, useState } from 'react';
import { useOfflineStorage } from '@/components/pwa/OfflineStorage';
import { Wifi, WifiOff } from 'lucide-react';
import CompactAdCard from './CompactAdCard';

export default function AdOfflineView() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [cachedAds, setCachedAds] = useState([]);
  const { getAds, isInitialized } = useOfflineStorage();

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    if (!isOnline && isInitialized) {
      loadCachedAds();
    }
  }, [isOnline, isInitialized]);

  const loadCachedAds = async () => {
    try {
      const ads = await getAds(20);
      setCachedAds(ads);
    } catch (error) {
      console.error('Failed to load cached ads:', error);
    }
  };

  if (isOnline || cachedAds.length === 0) {
    return null;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6">
        <div className="flex items-center gap-3">
          <WifiOff className="w-5 h-5 text-amber-600" />
          <div>
            <h3 className="font-semibold text-amber-900">You're Offline</h3>
            <p className="text-sm text-amber-700">
              Showing recently viewed ads from cache. Some features may be limited.
            </p>
          </div>
        </div>
      </div>

      <h2 className="text-xl font-bold text-slate-800 mb-4">
        Recently Viewed Ads (Offline)
      </h2>
      
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {cachedAds.map((ad) => (
          <CompactAdCard key={ad.id} ad={ad} />
        ))}
      </div>
    </div>
  );
}
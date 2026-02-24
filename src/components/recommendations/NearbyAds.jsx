import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import AdCard from '@/components/ads/AdCard';
import { Button } from '@/components/ui/button';
import { MapPin, ChevronRight } from 'lucide-react';

export default function NearbyAds({ user, limit = 8 }) {
  const [userCity, setUserCity] = useState('');

  useEffect(() => {
    // Get user's location from profile or localStorage
    const loadUserCity = async () => {
      try {
        if (user?.city) {
          setUserCity(user.city);
        } else {
          const savedCity = localStorage.getItem('user_city');
          if (savedCity) setUserCity(savedCity);
        }
      } catch (e) {
        const savedCity = localStorage.getItem('user_city');
        if (savedCity) setUserCity(savedCity);
      }
    };
    loadUserCity();
  }, [user]);

  const { data: nearbyAds = [], isLoading } = useQuery({
    queryKey: ['nearby-ads', userCity],
    queryFn: async () => {
      if (!userCity) return [];
      
      const ads = await base44.entities.Ad.filter({ 
        status: 'active',
        city: userCity 
      }, '-created_date', 50);

      // Sort by recency and featured status
      return ads
        .sort((a, b) => {
          // Featured ads first
          if (a.is_featured && !b.is_featured) return -1;
          if (!a.is_featured && b.is_featured) return 1;
          // Then by date
          return new Date(b.created_date) - new Date(a.created_date);
        })
        .slice(0, limit);
    },
    enabled: !!userCity,
    staleTime: 1000 * 60 * 3 // Cache for 3 minutes
  });

  if (!userCity || isLoading || nearbyAds.length === 0) {
    return null;
  }

  return (
    <section className="max-w-7xl mx-auto px-4 py-16 bg-slate-50 -mx-4 px-4 md:mx-0 md:rounded-3xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-2xl md:text-3xl font-bold text-slate-800 flex items-center gap-2">
            <MapPin className="w-6 h-6 text-emerald-500" />
            Nearby in {userCity}
          </h2>
          <p className="text-slate-500 mt-1">Latest ads from your area</p>
        </div>
        <Link to={createPageUrl('Listings') + `?city=${userCity}`}>
          <Button variant="ghost" className="text-emerald-600 hover:text-emerald-700">
            View all <ChevronRight className="w-4 h-4 ml-1" />
          </Button>
        </Link>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {nearbyAds.map((ad) => (
          <AdCard key={ad.id} ad={ad} />
        ))}
      </div>
    </section>
  );
}
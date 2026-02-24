import React, { useState, useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { createPageUrl } from '@/utils';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import VendorCard from './VendorCard';

export default function TopVendorShops({ user }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const autoplayRef = useRef(null);
  const carouselRef = useRef(null);
  const [cardsPerView, setCardsPerView] = useState(4);

  // Fetch all ads to calculate vendor scores
  const { data: allAds = [] } = useQuery({
    queryKey: ['ads-for-vendor-scoring'],
    queryFn: async () => {
      try {
        const ads = await base44.entities.Ad.list();
        return ads || [];
      } catch (error) {
        console.error('Error fetching ads for vendor scoring:', error);
        return [];
      }
    },
    staleTime: 60 * 60 * 1000, // 1 hour
  });

  // Calculate vendor scores
  const { data: topVendors = [] } = useQuery({
    queryKey: ['top-vendors', allAds.length],
    queryFn: async () => {
      if (allAds.length === 0) return [];

      // Group ads by seller_id and calculate metrics
      const vendorMap = {};
      
      allAds.forEach(ad => {
        if (ad.seller_id) {
          if (!vendorMap[ad.seller_id]) {
            vendorMap[ad.seller_id] = {
              seller_id: ad.seller_id,
              seller_name: ad.seller_name,
              total_posts: 0,
              whatsapp_clicks: 0,
              views: 0,
              score: 0
            };
          }
          vendorMap[ad.seller_id].total_posts += 1;
          vendorMap[ad.seller_id].whatsapp_clicks += ad.whatsapp_clicks || 0;
          vendorMap[ad.seller_id].views += ad.views || 0;
        }
      });

      // Calculate scores and sort
      const vendors = Object.values(vendorMap)
        .map(vendor => ({
          ...vendor,
          score: (vendor.total_posts * 1) + (vendor.whatsapp_clicks * 3) + (vendor.views * 0.5)
        }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 10);

      return vendors;
    },
    enabled: allAds.length > 0,
  });

  // Fetch vendor profiles to get logos
  const { data: vendorProfiles = {} } = useQuery({
    queryKey: ['vendor-profiles', topVendors.map(v => v.seller_id)],
    queryFn: async () => {
      if (topVendors.length === 0) return {};
      
      try {
        const profiles = {};
        for (const vendor of topVendors) {
          const userProfile = await base44.entities.User.get(vendor.seller_id);
          profiles[vendor.seller_id] = userProfile;
        }
        return profiles;
      } catch (error) {
        console.error('Error fetching vendor profiles:', error);
        return {};
      }
    },
    enabled: topVendors.length > 0,
  });

  // Get vendor data with profile info combined
  const vendorsWithProfiles = topVendors.map(vendor => ({
    ...vendor,
    id: vendor.seller_id,
    item_count: vendor.total_posts,
    whatsapp_clicks: vendor.whatsapp_clicks,
    ...vendorProfiles[vendor.seller_id]
  }));

  // Detect responsive card count
  useEffect(() => {
    const handleResize = () => {
      const width = window.innerWidth;
      setCardsPerView(width < 768 ? 2 : 4);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Autoplay carousel
  useEffect(() => {
    if (isHovered || topVendors.length === 0) return;

    autoplayRef.current = setInterval(() => {
      setCurrentIndex(prev => (prev + 1) % topVendors.length);
    }, 4000);

    return () => {
      if (autoplayRef.current) clearInterval(autoplayRef.current);
    };
  }, [isHovered, topVendors.length]);

  const handleNext = () => {
    setCurrentIndex(prev => (prev + 1) % topVendors.length);
  };

  const handlePrev = () => {
    setCurrentIndex(prev => (prev - 1 + topVendors.length) % topVendors.length);
  };

  if (topVendors.length === 0) return null;

  return (
    <section className="py-8">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-slate-50">
            🔥 Top Vendor Shops
          </h2>
          <div className="flex gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={handlePrev}
              className="rounded-full hover:bg-slate-100 dark:hover:bg-slate-700"
            >
              <ChevronLeft className="w-5 h-5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleNext}
              className="rounded-full hover:bg-slate-100 dark:hover:bg-slate-700"
            >
              <ChevronRight className="w-5 h-5" />
            </Button>
          </div>
        </div>

        <div
          ref={carouselRef}
          className="overflow-hidden"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          <div 
            className="flex gap-4 transition-transform duration-300"
            style={{
              transform: `translateX(-${(currentIndex * 100) / cardsPerView}%)`
            }}
          >
            {/* User's own shop (if logged in and has shop) */}
            {user && user.shop_name && (
              <div className={`flex-shrink-0 ${cardsPerView === 2 ? 'w-1/2' : 'w-1/4'}`}>
                <div className="relative">
                  <div className="absolute -top-2 left-1/2 -translate-x-1/2 bg-blue-500 text-white px-3 py-1 rounded-full text-xs font-bold z-10">
                    Your Shop
                  </div>
                  <VendorCard vendor={user} />
                </div>
              </div>
            )}

            {/* Top vendor shops */}
            {vendorsWithProfiles.map((vendor, index) => {
              const isTrending = index < 3;

              return (
                <div
                  key={vendor.id}
                  className={`flex-shrink-0 ${cardsPerView === 2 ? 'w-1/2' : 'w-1/4'}`}
                >
                  <div className="relative">
                    {isTrending && (
                      <div className="absolute -top-2 left-1/2 -translate-x-1/2 bg-red-500 text-white px-3 py-1 rounded-full text-xs font-bold z-10 flex items-center gap-1">
                        🔥 Trending
                      </div>
                    )}
                    <VendorCard vendor={vendor} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
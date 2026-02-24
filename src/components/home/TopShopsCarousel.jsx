import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { createPageUrl } from '@/utils';
import { Link } from 'react-router-dom';
import { ShieldCheck, Store } from 'lucide-react';

export default function TopShopsCarousel({ user }) {
  const [touchStart, setTouchStart] = useState(0);
  const [touchEnd, setTouchEnd] = useState(0);

  // Fetch all ads to calculate vendor scores
  const { data: allAds = [] } = useQuery({
    queryKey: ['ads-for-shop-scoring'],
    queryFn: async () => {
      try {
        const ads = await base44.entities.Ad.list();
        return ads || [];
      } catch (error) {
        console.error('Error fetching ads for shop scoring:', error);
        return [];
      }
    },
    staleTime: 60 * 60 * 1000, // 1 hour
  });

  // Calculate top vendor shops (ranked + new shops)
  const { data: topShops = [], data: newShops = [] } = useQuery({
    queryKey: ['top-shops', allAds.length],
    queryFn: async () => {
      if (allAds.length === 0) return [];

      // Group ads by seller_id and calculate metrics
      const vendorMap = {};
      
      allAds.forEach(ad => {
        // Skip invalid seller IDs
        if (ad.seller_id && ad.seller_id !== 'admin_posted' && ad.status === 'active') {
          if (!vendorMap[ad.seller_id]) {
            vendorMap[ad.seller_id] = {
              seller_id: ad.seller_id,
              seller_name: ad.seller_name,
              total_posts: 0,
              whatsapp_clicks: 0,
              has_image: false,
              score: 0
            };
          }
          vendorMap[ad.seller_id].total_posts += 1;
          vendorMap[ad.seller_id].whatsapp_clicks += ad.whatsapp_clicks || 0;
          
          // Check if this ad has an image
          if (ad.image_thumbnails?.thumb?.[0] || ad.images?.[0] || ad.media?.[0]?.url) {
            vendorMap[ad.seller_id].has_image = true;
          }
        }
      });

      // Filter eligible shops (post_count >= 3 OR whatsapp_clicks >= 5, AND has image)
      const eligibleVendors = Object.values(vendorMap)
        .filter(vendor => {
          const meetsActivityThreshold = vendor.total_posts >= 3 || vendor.whatsapp_clicks >= 5;
          return meetsActivityThreshold && vendor.has_image;
        })
        .map(vendor => ({
          ...vendor,
          score: (vendor.total_posts * 1) + (vendor.whatsapp_clicks * 3),
          isNew: false
        }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 15);

      // If less than 12 eligible, fill with new shops (post_count 1-2, not ranked)
      let filledShops = eligibleVendors;
      if (eligibleVendors.length < 12) {
        const newShopsData = Object.values(vendorMap)
          .filter(vendor => {
            const meetsActivityThreshold = vendor.total_posts >= 3 || vendor.whatsapp_clicks >= 5;
            const notAlreadyIncluded = !eligibleVendors.some(e => e.seller_id === vendor.seller_id);
            return !meetsActivityThreshold && vendor.has_image && notAlreadyIncluded;
          })
          .map(vendor => ({
            ...vendor,
            score: 0,
            isNew: true
          }))
          .slice(0, 15 - eligibleVendors.length); // Fill remaining slots

        filledShops = [...eligibleVendors, ...newShopsData];
      }

      return filledShops;
    },
    enabled: allAds.length > 0,
  });

  // Get latest active ad for each top shop (from existing allAds)
  const shopsWithListings = topShops.map(shop => {
    const sellerAds = allAds
      .filter(ad => ad.seller_id === shop.seller_id && ad.status === 'active')
      .sort((a, b) => new Date(b.created_date) - new Date(a.created_date));
    
    const latestAd = sellerAds[0];

    return {
      ...shop,
      latestAd: latestAd,
      displayImage: latestAd?.image_thumbnails?.thumb?.[0] || 
                    latestAd?.images?.[0] ||
                    latestAd?.media?.[0]?.url
    };
  });

  // Separate ranked and new shops for visual distinction
  const rankedShops = shopsWithListings.filter(s => !s.isNew);
  const newShopsSection = shopsWithListings.filter(s => s.isNew);

  // Fetch vendor profiles for logos and verification (batch query)
  const { data: vendorProfiles = {} } = useQuery({
    queryKey: ['shop-profiles', topShops.map(s => s.seller_id).join(',')],
    queryFn: async () => {
      if (topShops.length === 0) return {};
      
      try {
        const profiles = {};
        // Filter out invalid seller IDs (admin_posted, etc.)
        const validSellerIds = topShops
          .map(s => s.seller_id)
          .filter(id => id && id !== 'admin_posted' && id.match(/^[a-f0-9-]{36}$/i));
        
        if (validSellerIds.length === 0) return {};
        
        // Batch fetch all users at once with $in
        const users = await base44.entities.User.filter({ id: { $in: validSellerIds } });
        users.forEach(user => {
          if (user) profiles[user.id] = user;
        });
        
        return profiles;
      } catch (error) {
        console.error('[TopShopsCarousel] Error fetching shop profiles:', error);
        return {};
      }
    },
    enabled: topShops.length > 0,
    retry: 1
  });

  // Combine shops with profiles and listings
  const finalShops = shopsWithListings.map(shop => ({
    ...shop,
    ...vendorProfiles[shop.seller_id]
  }));

  // Touch handlers for mobile swipe
  const handleTouchStart = (e) => setTouchStart(e.targetTouches[0].clientX);
  const handleTouchEnd = (e) => setTouchEnd(e.changedTouches[0].clientX);

  if (topShops.length === 0) return null;

  return (
    <section className="bg-white border-b border-slate-100">
      <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        {/* Top Ranked Shops */}
        {rankedShops.length > 0 && (
          <div>
            <h2 className="text-lg md:text-xl font-bold text-slate-900 mb-4">
              ⭐ Top Shops
            </h2>

            <div
              className="flex gap-4 overflow-x-auto scrollbar-hide pb-2"
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
            >
              {/* User's own shop first (if logged in and has shop) */}
              {user && user.shop_name && (
                <Link to={createPageUrl('UserProfile') + `?id=${user.id}`}>
                  <div className="flex-shrink-0">
                    <div className="relative group cursor-pointer">
                      <div className="w-24 h-24 md:w-28 md:h-28 rounded-full overflow-hidden border-2 border-blue-500 bg-blue-50 flex items-center justify-center shadow-md hover:shadow-lg transition-shadow">
                        {user.shop_logo || user.profile_picture ? (
                          <img
                            src={user.shop_logo || user.profile_picture}
                            alt={user.shop_name}
                            className="w-full h-full object-cover"
                            loading="lazy"
                            decoding="async"
                          />
                        ) : (
                          <Store className="w-10 h-10 md:w-12 md:h-12 text-blue-600" />
                        )}
                        <div className="absolute -top-1 -right-1 bg-blue-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                          You
                        </div>
                      </div>
                      <p className="text-center text-xs md:text-sm font-semibold text-slate-900 mt-2 line-clamp-1 w-24 md:w-28">
                        {user.shop_name}
                      </p>
                    </div>
                  </div>
                </Link>
              )}

              {/* Ranked Shops */}
              {rankedShops.map((shop) => (
                <Link
                  key={shop.seller_id}
                  to={createPageUrl('UserProfile') + `?id=${shop.seller_id}`}
                >
                  <div className="flex-shrink-0">
                    <div className="relative group cursor-pointer">
                      <div className="w-24 h-24 md:w-28 md:h-28 rounded-full overflow-hidden border-2 border-slate-200 bg-slate-100 flex items-center justify-center shadow-md hover:shadow-lg transition-shadow group-hover:border-emerald-500">
                        {shop.displayImage ? (
                          <img
                            src={shop.displayImage}
                            alt={shop.seller_name}
                            className="w-full h-full object-cover"
                            loading="lazy"
                            decoding="async"
                          />
                        ) : shop.shop_logo ? (
                          <img
                            src={shop.shop_logo}
                            alt={shop.seller_name}
                            className="w-full h-full object-cover"
                            loading="lazy"
                            decoding="async"
                          />
                        ) : (
                          <Store className="w-10 h-10 md:w-12 md:h-12 text-slate-400" />
                        )}

                        {shop.is_verified && (
                          <div className="absolute -bottom-1 -right-1 bg-emerald-600 text-white rounded-full p-1 border-2 border-white">
                            <ShieldCheck className="w-3.5 h-3.5 md:w-4 md:h-4" />
                          </div>
                        )}
                      </div>
                      <p className="text-center text-xs md:text-sm font-semibold text-slate-900 mt-2 line-clamp-1 w-24 md:w-28">
                        {shop.seller_name}
                      </p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* New Shops Section (if filling remaining slots) */}
        {newShopsSection.length > 0 && (
          <div>
            <h3 className="text-base md:text-lg font-bold text-slate-900 mb-4">
              🆕 New Shops
            </h3>

            <div
              className="flex gap-4 overflow-x-auto scrollbar-hide pb-2"
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
            >
              {newShopsSection.map((shop) => (
                <Link
                  key={shop.seller_id}
                  to={createPageUrl('UserProfile') + `?id=${shop.seller_id}`}
                >
                  <div className="flex-shrink-0">
                    <div className="relative group cursor-pointer">
                      <div className="w-24 h-24 md:w-28 md:h-28 rounded-full overflow-hidden border-2 border-amber-200 bg-amber-50 flex items-center justify-center shadow-md hover:shadow-lg transition-shadow group-hover:border-amber-400">
                        {shop.displayImage ? (
                          <img
                            src={shop.displayImage}
                            alt={shop.seller_name}
                            className="w-full h-full object-cover"
                            loading="lazy"
                            decoding="async"
                          />
                        ) : shop.shop_logo ? (
                          <img
                            src={shop.shop_logo}
                            alt={shop.seller_name}
                            className="w-full h-full object-cover"
                            loading="lazy"
                            decoding="async"
                          />
                        ) : (
                          <Store className="w-10 h-10 md:w-12 md:h-12 text-amber-400" />
                        )}

                        {shop.is_verified && (
                          <div className="absolute -bottom-1 -right-1 bg-emerald-600 text-white rounded-full p-1 border-2 border-white">
                            <ShieldCheck className="w-3.5 h-3.5 md:w-4 md:h-4" />
                          </div>
                        )}
                      </div>
                      <p className="text-center text-xs md:text-sm font-semibold text-slate-900 mt-2 line-clamp-1 w-24 md:w-28">
                        {shop.seller_name}
                      </p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
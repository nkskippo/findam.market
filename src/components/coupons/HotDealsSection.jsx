import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getHotDeals } from '@/components/utils/couponHelper';
import { Flame } from 'lucide-react';
import { Skeleton } from '@/components/ui/Skeleton';
import AdCard from '@/components/ads/AdCard';
import { base44 } from '@/api/base44Client';

export default function HotDealsSection() {
  const [adsMap, setAdsMap] = useState({});

  // Fetch hot deals
  const { data: hotCoupons = [], isLoading } = useQuery({
    queryKey: ['hotDeals'],
    queryFn: () => getHotDeals(10),
    staleTime: 60 * 60 * 1000, // 1 hour
  });

  // Fetch all ads for hot deals
  useEffect(() => {
    if (hotCoupons.length === 0) return;

    const fetchAds = async () => {
      try {
        const productIds = hotCoupons
          .filter((c) => c.applies_to === 'products' && c.product_ids?.length)
          .flatMap((c) => c.product_ids);

        if (productIds.length === 0) return;

        // Remove duplicates
        const uniqueIds = [...new Set(productIds)];

        const ads = await Promise.all(
          uniqueIds.map((id) => 
            base44.entities.Ad.read(id).catch(() => null)
          )
        );

        const map = {};
        ads.forEach((ad) => {
          if (ad) map[ad.id] = ad;
        });

        setAdsMap(map);
      } catch (error) {
        console.error('Failed to fetch hot deal ads:', error);
      }
    };

    fetchAds();
  }, [hotCoupons]);

  if (isLoading) {
    return (
      <div className="mb-12">
        <div className="flex items-center gap-2 mb-4">
          <Flame className="w-5 h-5 text-red-500" />
          <h2 className="text-2xl font-bold">Hot Deals This Week</h2>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {[...Array(6)].map((_, i) => (
            <Skeleton key={i} className="h-48" />
          ))}
        </div>
      </div>
    );
  }

  if (hotCoupons.length === 0) {
    return null;
  }

  // Flatten: get one ad per coupon if applies_to=products, else skip
  const dealsWithAds = hotCoupons
    .filter(
      (c) =>
        c.applies_to === 'products' &&
        c.product_ids?.length > 0 &&
        adsMap[c.product_ids[0]]
    )
    .slice(0, 8);

  if (dealsWithAds.length === 0) {
    return null;
  }

  return (
    <div className="mb-12">
      <div className="flex items-center gap-2 mb-4">
        <Flame className="w-5 h-5 text-red-500" />
        <h2 className="text-2xl font-bold text-slate-900">Hot Deals This Week</h2>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
        {dealsWithAds.map((coupon) => {
          const ad = adsMap[coupon.product_ids[0]];
          if (!ad) return null;

          return (
            <div key={coupon.id} className="relative">
              <AdCard
                ad={ad}
                coupon={coupon}
                variant="standard"
                showWhatsApp={true}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
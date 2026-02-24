import React, { useMemo, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Store, MapPin, Star, ShieldCheck, ArrowRight, MessageCircle } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';

export default function VendorCard({ vendor }) {
  const queryClient = useQueryClient();
  const prefetchedRef = useRef(false);

  const shopName = vendor.shop_name || vendor.full_name || 'Vendor Shop';
  const location = vendor.city || 'Cameroon';
  const itemCount = Number(vendor.item_count || 0);
  const trustScore = vendor.trust_score || 0;
  const whatsappClicks = Number(vendor.whatsapp_clicks || 0);

  const shopUrl = useMemo(
    () => createPageUrl('VendorShop') + `?id=${vendor.id}`,
    [vendor.id]
  );

  const prefetchShop = useCallback(() => {
    if (!vendor?.id || prefetchedRef.current) return;
    prefetchedRef.current = true;

    queryClient.prefetchQuery({
      queryKey: ['vendor', vendor.id],
      queryFn: async () => {
        const res = await base44.entities.User.filter({ id: vendor.id });
        return res?.[0] || null;
      },
      staleTime: 5 * 60 * 1000
    });
  }, [vendor?.id, queryClient]);

  return (
    <Link
      to={shopUrl}
      onMouseEnter={prefetchShop}
      onPointerDown={prefetchShop}
      onFocus={prefetchShop}
      className="flex-shrink-0 min-w-[260px] w-[80vw] md:w-full bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 group border border-slate-100 hover:-translate-y-1"
    >
      {/* Banner */}
      <div className="relative h-36 md:h-40 bg-gradient-to-br from-emerald-500 to-emerald-600 overflow-hidden">
        {vendor.shop_banner && (
          <img
            src={vendor.shop_banner}
            alt=""
            className="w-full h-full object-cover"
            loading="lazy"
            decoding="async"
          />
        )}
        {/* Overlay for visual hierarchy */}
        <div className="absolute inset-0 bg-black/5" />
      </div>

      <div className="relative px-5 pb-5">
        {/* Profile Image - Centered, overlapping banner */}
        <div className="flex justify-center -translate-y-12 mb-3">
          <div className="w-20 h-20 md:w-24 md:h-24 rounded-2xl border-4 border-white bg-white shadow-lg overflow-hidden">
            {vendor.shop_logo ? (
              <img
                src={vendor.shop_logo}
                alt={shopName}
                className="w-full h-full object-cover"
                loading="lazy"
                decoding="async"
              />
            ) : (
              <div className="w-full h-full bg-emerald-100 flex items-center justify-center">
                <Store className="w-8 h-8 md:w-10 md:h-10 text-emerald-600" />
              </div>
            )}
          </div>
        </div>

        <div className="pt-1">
          {/* Shop Name + Verified */}
          <div className="text-center mb-3">
            <div className="flex items-center justify-center gap-1.5 mb-1">
              <h3 className="font-bold text-base md:text-lg text-slate-900 line-clamp-1 group-hover:text-emerald-600 transition-colors">
                {shopName}
              </h3>
              {vendor.is_verified && (
                <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              )}
            </div>

            {/* Location */}
            <div className="flex items-center justify-center gap-1.5 text-sm text-emerald-600 font-medium mb-2">
              <MapPin className="w-3.5 h-3.5" />
              {location}
            </div>
          </div>

          {vendor.shop_description && (
            <p className="text-xs md:text-sm text-slate-600 mb-3 line-clamp-2 leading-relaxed text-center">
              {vendor.shop_description}
            </p>
          )}

          {/* Stats Row */}
          <div className="grid grid-cols-2 gap-3 mb-4 pb-4 border-b border-slate-100">
            {/* Total Posts */}
            <div className="text-center">
              <p className="text-lg md:text-xl font-bold text-slate-900">{itemCount}</p>
              <p className="text-xs text-slate-500 font-medium">
                {itemCount === 1 ? 'Post' : 'Posts'}
              </p>
            </div>

            {/* WhatsApp Clicks */}
            <div className="text-center">
              <p className="text-lg md:text-xl font-bold text-emerald-600 flex items-center justify-center gap-1">
                {whatsappClicks > 999 ? `${(whatsappClicks / 1000).toFixed(1)}K` : whatsappClicks}
              </p>
              <p className="text-xs text-slate-500 font-medium flex items-center justify-center gap-1">
                <MessageCircle className="w-3 h-3" />
                Contacts
              </p>
            </div>
          </div>

          {/* CTA Button */}
          <Button 
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-medium group/btn"
            size="sm"
          >
            Visit Shop
            <ArrowRight className="w-4 h-4 ml-1 group-hover/btn:translate-x-1 transition-transform" />
          </Button>
        </div>
      </div>
    </Link>
  );
}
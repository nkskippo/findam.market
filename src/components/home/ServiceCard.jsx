import React, { useMemo, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { MapPin, MessageCircle, Star, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';

export default function ServiceCard({ ad }) {
  const queryClient = useQueryClient();
  const prefetchedRef = useRef(false);

  // Optimized image selection (prefer thumbnail)
  const profileImage = useMemo(() => {
    return (
      ad.image_thumbnails?.thumb?.[0] ||
      ad.media?.find(m => m.type === 'image')?.url ||
      ad.images?.[0] ||
      null
    );
  }, [ad]);

  const locationText = ad.service_coverage_area || ad.city || 'Cameroon';

  // Prefetch details for faster loading
  const prefetchAd = useCallback(() => {
    if (!ad?.id || prefetchedRef.current) return;
    prefetchedRef.current = true;

    queryClient.prefetchQuery({
      queryKey: ['ad', ad.id],
      queryFn: async () => {
        const res = await base44.entities.Ad.filter({ id: ad.id });
        return res?.[0] || null;
      },
      staleTime: 5 * 60 * 1000
    });
  }, [ad?.id, queryClient]);

  const handleWhatsApp = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();

    let phone = ad.whatsapp?.replace(/\D/g, '') || '';
    if (phone.startsWith('00237')) phone = phone.substring(2);
    if (phone.length === 9) phone = '237' + phone;

    if (!phone || phone.length < 11) return;

    const listingUrl = `${window.location.origin}${createPageUrl('AdDetails')}?id=${ad.id}`;

    const message = encodeURIComponent(
      `Hello 👋 I'm interested in your service on FindAm:\n\n` +
      `• ${ad.service_business_name || ad.title}\n` +
      `• Category: ${ad.service_subcategory?.replace(/_/g, ' ') || 'Service'}\n` +
      `• Location: ${locationText}\n` +
      `• Link: ${listingUrl}\n\n` +
      `Are you available?`
    );

    window.open(`https://wa.me/${phone}?text=${message}`, '_blank');
  }, [ad, locationText]);

  const detailsUrl = useMemo(
    () => createPageUrl('AdDetails') + `?id=${ad.id}`,
    [ad.id]
  );

  return (
    <div className="flex-shrink-0 w-[85vw] md:w-72 bg-white rounded-xl overflow-hidden border border-slate-200 hover:shadow-lg transition-all group p-5">

      <Link
        to={detailsUrl}
        onMouseEnter={prefetchAd}
        onPointerDown={prefetchAd}
        onFocus={prefetchAd}
      >
        {/* Profile Section */}
        <div className="flex flex-col items-center mb-4">
          <div className="relative w-20 h-20 rounded-full overflow-hidden bg-slate-100 mb-3 ring-2 ring-emerald-100 group-hover:ring-emerald-300 transition-all">

            {profileImage ? (
              <img
                src={profileImage}
                alt={ad.service_business_name || ad.title}
                className="w-full h-full object-cover"
                loading="lazy"
                decoding="async"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-emerald-50">
                <User className="w-10 h-10 text-emerald-600" />
              </div>
            )}

            {/* Promo Badge */}
            {ad.service_deal_enabled && (
              <div className="absolute -top-1 -right-1 bg-emerald-600 text-white text-[9px] font-bold px-2 py-0.5 rounded-full shadow-sm">
                PROMO
              </div>
            )}
          </div>

          <h3 className="text-lg font-bold text-slate-900 text-center mb-1">
            {ad.service_business_name || ad.title}
          </h3>

          {ad.service_subcategory && (
            <span className="text-xs text-emerald-600 font-medium uppercase tracking-wide">
              {ad.service_subcategory.replace(/_/g, ' ')}
            </span>
          )}
        </div>

        {/* Deal Description */}
        {ad.service_deal_enabled && ad.service_deal_description && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 mb-3">
            <p className="text-xs text-emerald-700 font-medium text-center">
              {ad.service_deal_description}
            </p>
          </div>
        )}

        {/* Description */}
        <p className="text-sm text-slate-600 text-center mb-4 line-clamp-2 h-10 leading-5">
          {ad.description}
        </p>

        {/* Location */}
        <div className="flex items-center justify-center gap-1.5 text-sm text-slate-700 mb-3">
          <MapPin className="w-4 h-4 text-emerald-600" />
          <span className="font-medium">{locationText}</span>
        </div>

        {/* Experience */}
        {ad.service_years_experience && (
          <div className="text-center text-xs text-slate-500 mb-4">
            {ad.service_years_experience}+ years experience
          </div>
        )}
      </Link>

      {/* Action Buttons */}
      <div className="flex gap-2">
        <Button
          onClick={handleWhatsApp}
          className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg h-10"
        >
          <Star className="w-4 h-4 mr-1.5" />
          Book Now
        </Button>

        <Button
          onClick={handleWhatsApp}
          variant="outline"
          className="w-10 h-10 p-0 border-emerald-600 text-emerald-600 hover:bg-emerald-50"
        >
          <MessageCircle className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}
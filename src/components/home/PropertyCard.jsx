import React, { useMemo, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { MapPin, Bed, Bath, Square, MessageCircle } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';

function PropertyCard({ ad }) {
  const queryClient = useQueryClient();
  const prefetchedRef = useRef(false);

  // Prefer thumbnail for speed
  const displayImage = useMemo(() => {
    return (
      ad.image_thumbnails?.medium?.[0] ||
      ad.image_thumbnails?.thumb?.[0] ||
      ad.media?.find(m => m.type === 'image')?.url ||
      ad.images?.[0] ||
      '/placeholder.png'
    );
  }, [ad]);

  const locationText = `${ad.quarter ? ad.quarter + ', ' : ''}${ad.city || ad.town || 'Cameroon'}`;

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
      `Hello 👋 I'm interested in this property on FindAm:\n\n` +
      `• ${ad.title}\n` +
      `• Price: ${ad.price?.toLocaleString()} CFA/${ad.property_rental_period || 'month'}\n` +
      `• Location: ${locationText}\n` +
      `• Property ID: ${ad.id}\n` +
      `• Link: ${listingUrl}\n\n` +
      `Is it still available?`
    );

    // Optional tracking
    // base44.entities.Ad.increment(ad.id, { whatsapp_clicks: 1 }).catch(() => {});

    window.open(`https://wa.me/${phone}?text=${message}`, '_blank');
  }, [ad, locationText]);

  const detailsUrl = useMemo(
    () => createPageUrl('AdDetails') + `?id=${ad.id}`,
    [ad.id]
  );

  return (
    <div className="w-full h-80 bg-white rounded-lg overflow-hidden border border-slate-200 hover:shadow-md transition-all group flex flex-col">
      <Link
        to={detailsUrl}
        onMouseEnter={prefetchAd}
        onPointerDown={prefetchAd}
        onFocus={prefetchAd}
        className="flex flex-col flex-grow"
      >
        {/* Square Image */}
        <div className="relative w-full aspect-square bg-white flex-shrink-0">
          <img
            src={displayImage}
            alt={ad.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            loading="lazy"
            decoding="async"
            fetchPriority="low"
          />

          {ad.rent_deal_enabled && (
            <div className="absolute top-2 right-2 bg-emerald-600 text-white text-[10px] font-bold px-2 py-0.5 rounded shadow-sm pointer-events-none">
              {ad.rent_deal_type === 'reduced_rent' && '🟢 Discounted'}
              {ad.rent_deal_type === 'first_month_discount' && '🟢 Promo'}
              {ad.rent_deal_type === 'no_agent_fee' && '🟢 No Fee'}
              {ad.rent_deal_type === 'short_stay_promo' && '🟢 Special'}
            </div>
          )}

          {ad.is_featured && !ad.rent_deal_enabled && (
            <div className="absolute top-2 left-2 bg-amber-500 text-white text-xs font-bold px-2 py-0.5 rounded shadow-sm pointer-events-none">
              FEATURED
            </div>
          )}
        </div>

        <div className="flex-grow flex flex-col p-3 gap-1">
          {/* Price */}
          <div className="text-base font-bold text-slate-900">
            {ad.price?.toLocaleString()} <span className="text-xs">CFA</span>
            {ad.property_rental_period && (
              <span className="text-xs text-slate-500 font-normal">
                /{ad.property_rental_period}
              </span>
            )}
          </div>

          <h3 className="font-semibold text-slate-700 line-clamp-2 text-sm">
            {ad.title}
          </h3>

          {/* Property Details - Single row */}
          <div className="flex items-center gap-1 text-xs text-slate-600 bg-slate-50 rounded p-1">
            {ad.property_bedrooms && (
              <div className="flex items-center gap-0.5">
                <Bed className="w-3 h-3 text-slate-500" />
                <span>{ad.property_bedrooms}</span>
              </div>
            )}
            {ad.property_bathrooms && (
              <div className="flex items-center gap-0.5">
                <Bath className="w-3 h-3 text-slate-500" />
                <span>{ad.property_bathrooms}</span>
              </div>
            )}
            {ad.property_size && (
              <div className="flex items-center gap-0.5">
                <Square className="w-3 h-3 text-slate-500" />
                <span>{ad.property_size}m²</span>
              </div>
            )}
          </div>

          {/* Location */}
          <div className="flex items-center gap-1 text-xs font-medium text-slate-600 mt-auto">
            <MapPin className="w-3 h-3 text-emerald-600 flex-shrink-0" />
            <span className="line-clamp-1">{locationText}</span>
          </div>
        </div>
      </Link>

      <div className="px-3 pb-3 flex-shrink-0">
        <button
          onClick={handleWhatsApp}
          className="w-full bg-green-500 hover:bg-green-600 text-white text-xs font-semibold py-1.5 rounded flex items-center justify-center gap-1 transition-colors"
        >
          <MessageCircle className="w-3 h-3" />
          Contact
        </button>
      </div>
    </div>
  );
}

export default React.memo(PropertyCard);
import React, { useMemo, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { TrendingUp, MapPin, MessageCircle } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';

export default function TrendingCard({ ad }) {
  const queryClient = useQueryClient();
  const prefetchedRef = useRef(false);

  const firstMedia = ad.media?.[0];
  const isVideo = firstMedia?.type === 'video';

  // Prefer thumb for speed
  const displayImage = useMemo(() => {
    if (isVideo) {
      return (
        ad.video_thumbnail_url ||
        ad.image_thumbnails?.thumb?.[0] ||
        ad.media?.find(m => m.type === 'image')?.url ||
        ad.images?.[0] ||
        '/placeholder.png'
      );
    }
    return (
      ad.image_thumbnails?.thumb?.[0] ||
      ad.media?.find(m => m.type === 'image')?.url ||
      ad.images?.[0] ||
      firstMedia?.url ||
      '/placeholder.png'
    );
  }, [ad, firstMedia, isVideo]);

  const locationText = ad.quarter || ad.town || ad.city || 'Cameroon';

  const detailsUrl = useMemo(
    () => createPageUrl('AdDetails') + `?id=${ad.id}`,
    [ad.id]
  );

  // Prefetch for instant AdDetails loading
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

    const listingUrl = `${window.location.origin}${detailsUrl}`;

    const message = encodeURIComponent(
      `Hello 👋 I'm interested in this item on FindAm:\n\n` +
      `• ${ad.title}\n` +
      (ad.price ? `• Price: ${ad.price.toLocaleString()} CFA\n` : '') +
      `• Location: ${locationText}\n` +
      `• Listing ID: ${ad.id}\n` +
      `• Link: ${listingUrl}\n\n` +
      `Is it still available?`
    );

    // Optional tracking (do not block WhatsApp open)
    // base44.entities.Ad.increment(ad.id, { whatsapp_clicks: 1 }).catch(() => {});

    window.open(`https://wa.me/${phone}?text=${message}`, '_blank');
  }, [ad, detailsUrl, locationText]);

  return (
    <div className="w-full h-96 bg-white rounded-xl overflow-hidden border border-slate-200 hover:shadow-lg transition-all group flex flex-col">
      <Link
        to={detailsUrl}
        className="flex flex-col flex-grow"
        onMouseEnter={prefetchAd}
        onPointerDown={prefetchAd}
        onFocus={prefetchAd}
      >
        <div className="relative w-full aspect-square bg-slate-100 flex-shrink-0">
          <img
            src={displayImage}
            alt={ad.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            loading="lazy"
            decoding="async"
            fetchPriority="low"
          />

          {isVideo && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/20 pointer-events-none">
              <div className="w-12 h-12 rounded-full bg-white/90 flex items-center justify-center">
                <div className="w-0 h-0 border-l-[12px] border-l-slate-800 border-y-[8px] border-y-transparent ml-1" />
              </div>
            </div>
          )}

          <div className="absolute top-3 left-3 bg-orange-500 text-white text-xs font-bold px-2 py-1 rounded-full flex items-center gap-1 pointer-events-none">
            <TrendingUp className="w-3 h-3" />
            Trending
          </div>
        </div>

        <div className="flex-grow flex flex-col p-3 gap-1">
          <h3 className="font-semibold text-slate-800 line-clamp-2 text-sm group-hover:text-emerald-600 transition-colors">
            {ad.title}
          </h3>

          <div className="flex items-center justify-between">
            <span className="text-base font-bold text-emerald-600">
              {ad.price?.toLocaleString?.() || ad.price || 'Contact'} CFA
            </span>
            {ad.price_negotiable && (
              <span className="text-xs text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                Negotiable
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 text-xs text-slate-500 mt-auto">
            <MapPin className="w-3 h-3 flex-shrink-0" />
            <span className="line-clamp-1">{locationText}</span>
          </div>
        </div>
      </Link>

      <div className="px-3 pb-3 flex-shrink-0">
        <button
          onClick={handleWhatsApp}
          className="w-full bg-green-500 hover:bg-green-600 text-white text-sm font-semibold py-2 rounded-lg flex items-center justify-center gap-1 transition-colors"
        >
          <MessageCircle className="w-4 h-4" />
          WhatsApp
        </button>
      </div>
    </div>
  );
}
import React, { useCallback, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { MapPin, MessageCircle } from 'lucide-react';
import { getFirstImage } from '@/components/utils/imagePlaceholder';
import { useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';

function ProductCard({ ad }) {
  const queryClient = useQueryClient();
  const prefetchedRef = useRef(false);

  const firstMedia = ad.media?.[0];
  const isVideo = firstMedia?.type === 'video';

  // Prefer thumbnail for grids (speed)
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
      ad.image_thumbnails?.thumb?.[0] || // ✅ best for cards
      getFirstImage(ad) ||
      firstMedia?.url ||
      '/placeholder.png'
    );
  }, [ad, firstMedia, isVideo]);

  const locationText = ad.city || ad.town || ad.quarter || 'Cameroon';

  // Prefetch ad for instant loading (only once)
  const prefetchAd = useCallback(() => {
    if (!ad?.id) return;
    if (prefetchedRef.current) return;
    prefetchedRef.current = true;

    queryClient.prefetchQuery({
      queryKey: ['ad', ad.id],
      queryFn: async () => {
        // If Base44 has a get/read method, prefer it.
        // Fallback: filter by id and return first result.
        const res = await base44.entities.Ad.filter({ id: ad.id });
        return res?.[0] || null;
      },
      staleTime: 5 * 60 * 1000,
    });
  }, [ad?.id, queryClient]);

  const handleWhatsApp = useCallback(
    async (e) => {
      e.preventDefault();
      e.stopPropagation();

      // Clean phone
      let phone = ad.whatsapp?.replace(/\D/g, '') || '';
      if (phone.startsWith('00237')) phone = phone.substring(2);
      if (phone.length === 9) phone = '237' + phone;

      // Guard invalid phone
      if (!phone || phone.length < 11) {
        // Optional: toast.error("Seller WhatsApp not available");
        return;
      }

      const listingUrl = `${window.location.origin}${createPageUrl('AdDetails')}?id=${ad.id}`;

      const message = encodeURIComponent(
        `Hello 👋 I'm interested in this item on FindAm:\n\n` +
          `• ${ad.title}\n` +
          (ad.price ? `• Price: ${ad.price.toLocaleString()} CFA\n` : '') +
          `• Location: ${locationText}\n` +
          `• Listing ID: ${ad.id}\n` +
          `• Link: ${listingUrl}\n\n` +
          `Is it still available?`
      );

      // ✅ OPTIONAL: Track WhatsApp click (do not block WhatsApp open)
      // try { await base44.entities.Ad.increment(ad.id, { whatsapp_clicks: 1 }); } catch (err) {}

      window.open(`https://wa.me/${phone}?text=${message}`, '_blank');
    },
    [ad, locationText]
  );

  const adDetailsUrl = useMemo(
    () => createPageUrl('AdDetails') + `?id=${ad.id}`,
    [ad.id]
  );

  return (
    <div className="bg-white rounded-lg overflow-hidden border border-slate-200 hover:shadow-lg transition-all group flex flex-col">
      <Link
        to={adDetailsUrl}
        className="flex flex-col flex-grow"
        onMouseEnter={prefetchAd}
        onPointerDown={prefetchAd}
        onFocus={prefetchAd}
      >
      {/* Full-width Image */}
      <div className="relative w-full h-32 bg-slate-100 flex-shrink-0">
        <img
          src={displayImage}
          alt={ad.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          loading="lazy"
          decoding="async"
        />

        {isVideo && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/20 pointer-events-none">
            <div className="w-10 h-10 rounded-full bg-white/90 flex items-center justify-center">
              <div className="w-0 h-0 border-l-2 border-l-slate-800 border-y-[6px] border-y-transparent ml-0.5" />
            </div>
          </div>
        )}

        {/* Deal Badges */}
        {ad.deal_enabled && ad.deal_discount_percent ? (
          <div className="absolute top-1.5 right-1.5 bg-red-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded shadow-sm animate-pulse pointer-events-none">
            🔥 {ad.deal_discount_percent}%
          </div>
        ) : null}

        {!ad.deal_enabled && ad.product_condition === 'new' && !ad.urgency_label ? (
          <div className="absolute top-1.5 left-1.5 bg-blue-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded shadow-sm pointer-events-none">
            NEW
          </div>
        ) : null}

        {!ad.deal_enabled && ad.urgency_label === 'hot' ? (
          <div className="absolute top-1.5 left-1.5 bg-red-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded shadow-sm pointer-events-none">
            🔥
          </div>
        ) : null}
      </div>

      {/* Content */}
      <div className="p-3 space-y-1 flex-grow">
        <h3 className="text-sm font-semibold text-slate-800 line-clamp-2">
          {ad.title}
        </h3>

        <div className="text-base font-bold text-emerald-600">
          {ad.price?.toLocaleString?.() || ad.price || 'Contact'} CFA
        </div>

        <div className="flex items-center gap-1 text-xs text-slate-500">
          <MapPin className="w-3 h-3 flex-shrink-0" />
          <span className="line-clamp-1">{locationText}</span>
        </div>
      </div>
    </Link>

      {/* WhatsApp Button */}
      {ad.whatsapp && (
        <div className="px-3 pb-3">
          <button
            onClick={handleWhatsApp}
            className="w-full bg-[#25D366] hover:bg-[#20BD5A] text-white text-xs font-semibold py-1.5 rounded flex items-center justify-center gap-1 transition-colors"
          >
            <MessageCircle className="w-3 h-3" />
            WhatsApp
          </button>
        </div>
      )}
    </div>
  );
}

export default React.memo(ProductCard);
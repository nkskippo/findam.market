import React from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { MapPin, MessageCircle, Star, User } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function KidsCard({ ad }) {
  const firstMedia = ad.media?.[0];
  const isVideo = firstMedia?.type === 'video';

  const displayImage = isVideo
    ? (ad.video_thumbnail_url ||
       ad.media?.find(m => m.type === 'image')?.url ||
       ad.images?.[0] ||
       '/placeholder.png')
    : (ad.media?.find(m => m.type === 'image')?.url ||
       ad.images?.[0] ||
       firstMedia?.url ||
       '/placeholder.png');

  // 🔥 Proper detection (must rely on listing_type from DB)
  const isService = ad.listing_type === 'service';

  const locationText = ad.city || ad.town || 'Cameroon';

  const handleWhatsApp = (e) => {
    e.preventDefault();
    e.stopPropagation();

    let phone = ad.whatsapp?.replace(/\D/g, '') || '';

    if (phone.startsWith('00237')) phone = phone.substring(2);
    if (phone.length === 9) phone = '237' + phone;

    if (!phone || phone.length < 11) return;

    const listingUrl = `${window.location.origin}${createPageUrl('AdDetails')}?id=${ad.id}`;

    const message = encodeURIComponent(
      `Hello 👋 I'm interested in this on FindAm:\n\n` +
      `• ${ad.title}\n` +
      (ad.price ? `• Price: ${ad.price.toLocaleString()} CFA\n` : '') +
      `• Location: ${locationText}\n` +
      `• Listing ID: ${ad.id}\n` +
      `• Link: ${listingUrl}\n\n` +
      `Is it still available?`
    );

    window.open(`https://wa.me/${phone}?text=${message}`, '_blank');
  };

  // =============================
  // 👶 SERVICE STYLE (Schools, Daycare, Tutors)
  // =============================
  if (isService) {
    return (
      <div className="flex-shrink-0 w-[85vw] md:w-72 bg-gradient-to-br from-pink-50 to-purple-50 rounded-xl overflow-hidden border border-pink-200 hover:shadow-lg transition-all group p-5">

        <Link to={createPageUrl('AdDetails') + `?id=${ad.id}`}>
          <div className="text-center mb-3">
            <span className="inline-block bg-pink-100 text-pink-700 text-xs font-bold px-3 py-1 rounded-full">
              👶 KIDS & FAMILY
            </span>
          </div>

          <div className="flex flex-col items-center mb-4">
            <div className="w-20 h-20 rounded-full overflow-hidden bg-white mb-3 ring-2 ring-pink-200 group-hover:ring-pink-300 transition-all">
              {displayImage ? (
                <img
                  src={displayImage}
                  alt={ad.service_business_name || ad.title}
                  className="w-full h-full object-cover"
                  loading="lazy"
                  decoding="async"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-pink-50">
                  <User className="w-10 h-10 text-pink-600" />
                </div>
              )}
            </div>

            <h3 className="text-lg font-bold text-slate-900 text-center mb-1">
              {ad.service_business_name || ad.title}
            </h3>

            {ad.kids_subcategory && (
              <span className="text-xs text-purple-600 font-medium">
                {ad.kids_subcategory.replace(/_/g, ' ').toUpperCase()}
              </span>
            )}
          </div>

          <p className="text-sm text-slate-600 text-center mb-4 line-clamp-2 h-10 leading-5">
            {ad.description}
          </p>

          <div className="flex items-center justify-center gap-1.5 text-sm text-slate-700 mb-4">
            <MapPin className="w-4 h-4 text-pink-600 flex-shrink-0" />
            <span className="font-medium">{locationText}</span>
          </div>
        </Link>

        <Button
          onClick={handleWhatsApp}
          className="w-full bg-pink-600 hover:bg-pink-700 text-white font-semibold rounded-lg h-10 flex items-center justify-center gap-2"
        >
          <Star className="w-4 h-4" />
          Book on WhatsApp
        </Button>
      </div>
    );
  }

  // =============================
  // 🧸 PRODUCT STYLE (Toys, Clothes, Baby Items)
  // =============================
  return (
    <div className="flex-shrink-0 w-[45vw] md:w-48 bg-gradient-to-br from-blue-50 to-cyan-50 rounded-lg overflow-hidden border border-blue-200 hover:shadow-lg hover:scale-[1.02] transition-all duration-200 group">

      <Link to={createPageUrl('AdDetails') + `?id=${ad.id}`}>
        <div className="relative aspect-square bg-white">
          <img
            src={displayImage}
            alt={ad.title}
            className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
            loading="lazy"
            decoding="async"
          />

          <div className="absolute top-2 left-2 bg-blue-500 text-white text-xs font-bold px-2 py-1 rounded shadow-sm">
            👶 KIDS
          </div>

          {ad.urgency_label === 'new' && (
            <div className="absolute top-2 right-2 bg-green-500 text-white text-xs font-bold px-2 py-1 rounded shadow-sm">
              ✨ NEW
            </div>
          )}
        </div>

        <div className="p-3">
          <h3 className="text-sm text-slate-700 mb-2 line-clamp-2 h-10 leading-5">
            {ad.title}
          </h3>

          {ad.price && (
            <div className="text-xl font-bold text-slate-900 mb-2">
              {ad.price.toLocaleString()} <span className="text-sm">CFA</span>
            </div>
          )}

          <div className="flex items-center gap-1 text-xs text-slate-500">
            <MapPin className="w-3 h-3 flex-shrink-0" />
            <span className="truncate">{locationText}</span>
          </div>
        </div>
      </Link>
    </div>
  );
}
import React from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { MapPin, MessageCircle } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';

export default function DealCard({ ad }) {
  const firstMedia = ad.media?.[0];
  const isVideo = firstMedia?.type === 'video';
  
  const displayImage = isVideo
    ? (ad.video_thumbnail_url || ad.media?.find(m => m.type === 'image')?.url || ad.images?.[0] || '/placeholder.png')
    : (ad.image_thumbnails?.thumb?.[0] || ad.media?.find(m => m.type === 'image')?.url || ad.images?.[0] || firstMedia?.url || '/placeholder.png');
  
  const discountPercent = ad.original_price && ad.price && ad.original_price > ad.price
    ? Math.min(95, Math.max(1, Math.round(((ad.original_price - ad.price) / ad.original_price) * 100)))
    : 0;

  const locationText = ad.quarter || ad.town || ad.city || 'Cameroon';
  const dealTag = ad.deal_text || (ad.deal_type && ad.deal_type !== 'discount' ? ad.deal_type.replace(/_/g, ' ').toUpperCase() : '');

  const trackWhatsAppClick = useMutation({
    mutationFn: async () => base44.entities.Ad.update(ad.id, { 
      whatsapp_clicks: (ad.whatsapp_clicks || 0) + 1 
    })
  });

  const handleWhatsApp = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    let phone = ad.whatsapp?.replace(/\D/g, '') || '';
    if (phone.startsWith('00237')) phone = phone.substring(2);
    if (phone.length === 9) phone = '237' + phone;

    if (!phone || phone.length < 11) {
      toast.error("Seller WhatsApp number not available");
      return;
    }

    const listingUrl = `${window.location.origin}${createPageUrl('AdDetails')}?id=${ad.id}`;
    const message = encodeURIComponent(
      `Hello 👋 I'm interested in this item on FindAm:\n\n` +
      `• ${ad.title}\n` +
      `• Price: ${ad.price?.toLocaleString?.() || ad.price} CFA\n` +
      `• Location: ${locationText}\n` +
      `• Listing ID: ${ad.id}\n` +
      `• Link: ${listingUrl}\n\n` +
      `Is it still available?`
    );

    try {
      await trackWhatsAppClick.mutateAsync();
    } catch (err) {}

    window.open(`https://wa.me/${phone}?text=${message}`, '_blank');
  };

  return (
    <Link to={createPageUrl('AdDetails') + `?id=${ad.id}`} className="bg-white rounded-lg overflow-hidden border-2 border-red-200 hover:shadow-lg transition-all group relative block">
      {/* Deal badge */}
      {discountPercent > 0 ? (
        <div className="absolute top-1.5 left-1.5 bg-gradient-to-r from-red-600 to-orange-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-md z-10 shadow-lg pointer-events-none">
          -{discountPercent}%
        </div>
      ) : null}
    
      <div className="relative aspect-square bg-slate-100">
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
      </div>
      
      <div className="p-2 space-y-1">
        <h3 className="font-semibold text-slate-800 text-xs line-clamp-1">
          {ad.title}
        </h3>
        
        <div className="flex items-baseline gap-1">
          <span className="text-sm font-bold text-emerald-600">
            {ad.price?.toLocaleString()} CFA
          </span>
          {ad.original_price && ad.original_price > ad.price && (
            <span className="text-[10px] text-slate-400 line-through">
              {ad.original_price.toLocaleString()}
            </span>
          )}
        </div>
        
        <div className="flex items-center gap-1 text-[11px] text-slate-500">
          <MapPin className="w-2.5 h-2.5" />
          <span className="line-clamp-1">{locationText}</span>
        </div>
      </div>
    </Link>
  );
}
import React from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { MapPin, MessageCircle, Play } from 'lucide-react';
import LazyImage from '@/components/ui/LazyImage';
import { getFirstImage, PLACEHOLDER_IMAGE } from '@/components/utils/imagePlaceholder';
import { getVideoThumbnail, hasVideo } from '@/components/utils/videoThumbnail';
import SellerScoreBadge from '@/components/shop/SellerScoreBadge';

const formatPrice = (price) => {
  if (!price) return 'Contact';
  return new Intl.NumberFormat('fr-CM', {
    style: 'decimal',
    maximumFractionDigits: 0
  }).format(price) + ' CFA';
};

export default function CompactAdCard({ ad, sellerScore }) {
  const hasVid = hasVideo(ad);
  const displayImage = hasVid ? getVideoThumbnail(ad) : getFirstImage(ad);
  const whatsappLink = `https://wa.me/${ad.whatsapp.replace(/\s+/g, '')}?text=Hi, I'm interested in: ${ad.title}`;

  return (
    <div className="bg-white rounded-lg overflow-hidden border border-slate-200 hover:shadow-lg transition-shadow group">
      <Link to={createPageUrl('AdDetails') + `?id=${ad.id}`} className="block">
        {/* Image/Video Thumbnail */}
        <div className="relative aspect-square">
          <img 
            src={displayImage}
            alt={ad.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            loading="lazy"
          />
          {hasVid && (
            <div className="absolute inset-0 bg-black/20 flex items-center justify-center group-hover:bg-black/30 transition-colors pointer-events-none">
              <div className="w-12 h-12 bg-white/90 rounded-full flex items-center justify-center">
                <Play className="w-6 h-6 text-emerald-600 fill-current" />
              </div>
            </div>
          )}
          
          {/* Badges */}
          <div className="absolute top-2 left-2 flex flex-col gap-1 pointer-events-none">
            {ad.is_valentine && (
              <span className="text-[10px] font-bold bg-gradient-to-r from-pink-500 to-red-500 text-white px-2 py-0.5 rounded shadow-lg flex items-center gap-1">
                💝 VALENTINE
                {ad.valentine_discount && <span className="ml-0.5">-{ad.valentine_discount}%</span>}
              </span>
            )}
            {ad.plan === 'featured' && (
              <span className="text-[10px] font-bold bg-gradient-to-r from-yellow-400 to-orange-500 text-white px-2 py-0.5 rounded shadow-lg">
                ⭐ FEATURED
              </span>
            )}
            {ad.plan === 'standard' && (
              <span className="text-[10px] font-bold bg-blue-600 text-white px-2 py-0.5 rounded shadow-lg">
                STANDARD
              </span>
            )}
            {ad.urgency_label === 'new' && (
              <span className="text-[10px] font-bold bg-green-500 text-white px-2 py-0.5 rounded shadow-lg">
                NEW
              </span>
            )}
            {ad.urgency_label === 'hot' && (
              <span className="text-[10px] font-bold bg-red-500 text-white px-2 py-0.5 rounded shadow-lg">
                🔥 HOT
              </span>
            )}
            {ad.urgency_label === 'cheap' && (
              <span className="text-[10px] font-bold bg-purple-500 text-white px-2 py-0.5 rounded shadow-lg">
                💰 CHEAP
              </span>
            )}
            {ad.is_urgent && (
              <span className="text-[10px] font-bold bg-red-600 text-white px-2 py-0.5 rounded shadow-lg">
                ⚡ URGENT
              </span>
            )}
          </div>
        </div>

        {/* Content */}
        <div className="p-3">
          <h3 className="font-semibold text-xs text-slate-800 line-clamp-2 h-7 leading-3.5 mb-1 group-hover:text-emerald-600 transition-colors">
            {ad.title}
          </h3>
          
          <div className="text-emerald-600 font-bold text-sm mb-1">
            {formatPrice(ad.price)}
            {ad.price_negotiable && (
              <span className="text-[9px] text-slate-500 ml-1">(Neg.)</span>
            )}
          </div>

          <div className="flex items-center gap-0.5 text-slate-500 text-xs mb-1.5">
            <MapPin className="w-2.5 h-2.5 flex-shrink-0" />
            <span className="truncate">{ad.quarter || ad.town}, {ad.city}</span>
          </div>

          {/* Seller Trust Badge */}
          {sellerScore >= 75 && (
            <div className="mb-2">
              <SellerScoreBadge score={sellerScore} size="xs" />
            </div>
          )}
        </div>
      </Link>

      {/* WhatsApp CTA */}
      <div className="px-3 pb-3">
        <a
          href={whatsappLink}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-medium py-1.5 rounded transition-colors w-full"
          onClick={(e) => e.stopPropagation()}
        >
          <MessageCircle className="w-3 h-3" />
          WhatsApp
        </a>
      </div>
    </div>
  );
}
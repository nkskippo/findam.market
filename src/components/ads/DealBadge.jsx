import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Zap, Tag, Percent, Clock, Calendar } from 'lucide-react';
import { isPast } from 'date-fns';

const BADGE_CONFIG = {
  // BUY/SALE badges
  discount: { 
    bg: 'bg-red-500 text-white', 
    icon: Percent,
    getText: (ad) => ad.discount_percentage 
      ? `${ad.discount_percentage}% OFF` 
      : ad.deal_text || 'Discount'
  },
  flash_sale: { 
    bg: 'bg-orange-500 text-white animate-pulse', 
    icon: Zap,
    getText: (ad) => ad.deal_text || 'Flash Sale'
  },
  hot: { 
    bg: 'bg-red-600 text-white', 
    icon: Zap,
    getText: (ad) => ad.deal_text || 'Hot Deal'
  },
  new: { 
    bg: 'bg-emerald-500 text-white', 
    icon: Tag,
    getText: (ad) => ad.deal_text || 'New'
  },
  
  // RENT badges
  promo: { 
    bg: 'bg-purple-500 text-white', 
    icon: Tag,
    getText: (ad) => ad.deal_text || 'Promo'
  },
  discounted_rent: { 
    bg: 'bg-blue-500 text-white', 
    icon: Percent,
    getText: (ad) => ad.deal_text || 'Discounted Rent'
  },
  no_agent_fee: { 
    bg: 'bg-green-500 text-white', 
    icon: Tag,
    getText: (ad) => ad.deal_text || 'No Agent Fee'
  },
  new_listing: { 
    bg: 'bg-teal-500 text-white', 
    icon: Tag,
    getText: (ad) => ad.deal_text || 'New Listing'
  },
  
  // SERVICE badges
  free_consultation: { 
    bg: 'bg-indigo-500 text-white', 
    icon: Tag,
    getText: (ad) => ad.deal_text || 'Free Consultation'
  },
  limited_offer: { 
    bg: 'bg-amber-500 text-white', 
    icon: Clock,
    getText: (ad) => ad.deal_text || 'Limited Offer'
  },
  available_today: { 
    bg: 'bg-green-600 text-white', 
    icon: Zap,
    getText: (ad) => ad.deal_text || 'Available Today'
  },
  
  // JOB badges
  urgent_hiring: { 
    bg: 'bg-red-600 text-white animate-pulse', 
    icon: Zap,
    getText: (ad) => ad.deal_text || 'Urgent Hiring'
  },
  featured: { 
    bg: 'bg-yellow-500 text-white', 
    icon: Tag,
    getText: (ad) => ad.deal_text || 'Featured'
  }
};

export default function DealBadge({ ad, size = 'default' }) {
  if (!ad.is_deal || !ad.deal_type) return null;
  
  // Check if deal has expired
  if (ad.deal_end_date && isPast(new Date(ad.deal_end_date))) {
    return null;
  }
  
  const config = BADGE_CONFIG[ad.deal_type];
  if (!config) return null;
  
  const Icon = config.icon;
  const text = config.getText(ad);
  
  const sizeClasses = {
    small: 'text-[10px] px-2 py-0.5',
    default: 'text-xs px-2.5 py-1',
    large: 'text-sm px-3 py-1.5'
  };
  
  return (
    <Badge className={`${config.bg} ${sizeClasses[size]} font-semibold shadow-md border-0 flex items-center gap-1`}>
      <Icon className="w-3 h-3" />
      {text}
    </Badge>
  );
}
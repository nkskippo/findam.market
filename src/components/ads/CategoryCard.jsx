import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Clock, Star, MessageCircle, Briefcase, Home, Car, ShoppingBag, Store, Play } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { createPageUrl } from '@/utils';
import { formatDistanceToNow } from 'date-fns';
import { getFirstImage, PLACEHOLDER_IMAGE } from '@/components/utils/imagePlaceholder';
import { getVideoThumbnail, hasVideo } from '@/components/utils/videoThumbnail';

const formatPrice = (price) => {
  if (!price) return 'Contact for price';
  return new Intl.NumberFormat('fr-CM', {
    style: 'decimal',
    maximumFractionDigits: 0
  }).format(price) + ' CFA';
};

// Get the correct subcategory based on listing_type
const getSubcategoryLabel = (ad) => {
  if (!ad.listing_type) return null;
  
  switch (ad.listing_type) {
    case 'sale': return ad.sale_subcategory || ad.subcategory;
    case 'rent': return ad.rent_subcategory || ad.subcategory;
    case 'service': return ad.service_subcategory || ad.subcategory;
    case 'job': return ad.job_subcategory || ad.subcategory;
    case 'kids': return ad.kids_subcategory || ad.subcategory;
    default: return ad.subcategory;
  }
};

// Property Card Layout
export function PropertyCard({ ad }) {
  const hasVid = hasVideo(ad);
  const displayImage = hasVid ? getVideoThumbnail(ad) : getFirstImage(ad);
  const whatsappMessage = encodeURIComponent(`Hello, I saw your property "${ad.title}" on FindAm. Is this still available?`);
  const whatsappLink = `https://wa.me/${ad.whatsapp?.replace(/\D/g, '')}?text=${whatsappMessage}`;

  return (
    <div className="w-full h-80 bg-white rounded-lg overflow-hidden border border-slate-200 hover:shadow-md transition-all group flex flex-col">
      <Link to={createPageUrl('AdDetails') + `?id=${ad.id}`} className="flex flex-col flex-grow">
        <div className="relative w-full aspect-square bg-white flex-shrink-0">
          <img src={displayImage} alt={ad.title} className="w-full h-full object-cover" loading="lazy" />
          {hasVid && (
            <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
              <div className="w-12 h-12 bg-white/90 rounded-full flex items-center justify-center">
                <Play className="w-6 h-6 text-emerald-600 fill-current" />
              </div>
            </div>
          )}
          {ad.is_featured && (
            <Badge className="absolute top-2 left-2 bg-orange-500 text-white text-xs">
              <Star className="w-3 h-3 mr-1 fill-current" />
              Featured
            </Badge>
          )}
        </div>

        <div className="flex-grow flex flex-col p-2.5 gap-1">
          <h3 className="font-semibold text-slate-800 line-clamp-2 text-sm">{ad.title}</h3>
          <p className="text-base font-bold text-emerald-600">{formatPrice(ad.price)}</p>
          
          {/* Property Details - Compact */}
          <div className="flex items-center gap-1 text-xs text-slate-600 bg-slate-50 rounded p-1">
            {ad.property_bedrooms && <span>🛏️ {ad.property_bedrooms}</span>}
            {ad.property_bathrooms && <span>🚿 {ad.property_bathrooms}</span>}
            {ad.property_size && <span>📐 {ad.property_size}m²</span>}
          </div>

          <div className="flex items-center text-xs text-slate-500 mt-auto">
            <MapPin className="w-3 h-3 mr-1 flex-shrink-0" />
            <span className="line-clamp-1">{ad.quarter}, {ad.city}</span>
          </div>
        </div>
      </Link>

      {ad.whatsapp && (
        <div className="px-2.5 pb-2.5 flex-shrink-0">
          <a href={whatsappLink} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>
            <Button size="sm" className="w-full bg-green-500 hover:bg-green-600 text-white h-8 text-xs">
              <MessageCircle className="w-3 h-3 mr-1" />
              Contact
            </Button>
          </a>
        </div>
      )}
    </div>
  );
}

// Job Card Layout
export function JobCard({ ad }) {
  const whatsappMessage = encodeURIComponent(`Hello, I'm interested in the job "${ad.title}" on FindAm. Can I get more info?`);
  const whatsappLink = `https://wa.me/${ad.whatsapp?.replace(/\D/g, '')}?text=${whatsappMessage}`;

  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 hover:shadow-md transition-all">
      <Link to={createPageUrl('AdDetails') + `?id=${ad.id}`}>
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1">
            <h3 className="font-bold text-lg text-slate-800 mb-2">{ad.title}</h3>
            <p className="text-slate-600 mb-2">{ad.seller_name}</p>
            {ad.job_subcategory && (
              <Badge variant="secondary" className="text-xs">{ad.job_subcategory.replace(/_/g, ' ')}</Badge>
            )}
          </div>
          <Briefcase className="w-8 h-8 text-emerald-600 flex-shrink-0" />
        </div>

        {/* Job-specific details */}
        <div className="space-y-2 mb-4">
          {ad.job_type && (
            <Badge variant="secondary" className="mr-2">
              {ad.job_type.replace('-', ' ')}
            </Badge>
          )}
          {ad.job_salary_min && ad.job_salary_max && (
            <p className="text-lg font-semibold text-emerald-600">
              {formatPrice(ad.job_salary_min)} - {formatPrice(ad.job_salary_max)}
            </p>
          )}
          {ad.job_experience_required && (
            <p className="text-sm text-slate-600">Experience: {ad.job_experience_required}</p>
          )}
        </div>

        <p className="text-sm text-slate-600 line-clamp-2 mb-3">{ad.description}</p>

        <div className="flex items-center justify-between text-sm mb-4">
          <div className="flex items-center text-slate-500">
            <MapPin className="w-4 h-4 mr-1" />
            <span>{ad.city}</span>
          </div>
          <div className="flex items-center text-slate-400">
            <Clock className="w-3 h-3 mr-1" />
            {formatDistanceToNow(new Date(ad.created_date), { addSuffix: true })}
          </div>
        </div>
      </Link>

      {ad.whatsapp && (
        <a href={whatsappLink} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>
          <Button size="sm" className="w-full bg-green-500 hover:bg-green-600 text-white h-10">
            <MessageCircle className="w-4 h-4 mr-1" />
            WhatsApp
          </Button>
        </a>
      )}
    </div>
  );
}

// Vehicle Card Layout
export function VehicleCard({ ad }) {
  const hasVid = hasVideo(ad);
  const displayImage = hasVid ? getVideoThumbnail(ad) : getFirstImage(ad);
  const whatsappMessage = encodeURIComponent(`Hello, I'm interested in this ${ad.vehicle_year} ${ad.vehicle_make || 'vehicle'} on FindAm. Is it available?`);
  const whatsappLink = `https://wa.me/${ad.whatsapp?.replace(/\D/g, '')}?text=${whatsappMessage}`;

  return (
    <div className="bg-white rounded-2xl overflow-hidden shadow-sm border border-slate-100 hover:shadow-md transition-all">
      <Link to={createPageUrl('AdDetails') + `?id=${ad.id}`}>
        <div className="relative aspect-square bg-white flex items-center justify-center">
          <img src={displayImage} alt={ad.title} className="w-full h-full object-contain" loading="lazy" />
          {hasVid && (
            <div className="absolute inset-0 bg-black/20 flex items-center justify-center group-hover:bg-black/30 transition-colors">
              <div className="w-12 h-12 bg-white/90 rounded-full flex items-center justify-center">
                <Play className="w-6 h-6 text-emerald-600 fill-current" />
              </div>
            </div>
          )}
          {ad.vehicle_condition === 'new' && (
            <Badge className="absolute top-3 left-3 bg-blue-500 text-white">New</Badge>
          )}
        </div>
      </Link>
      <div className="p-4">
        <div className="flex items-start justify-between gap-2 mb-2">
          <h3 className="font-semibold text-slate-800 line-clamp-1 flex-1">{ad.title}</h3>
          {ad.vehicle_make && (
            <Badge variant="secondary" className="text-xs whitespace-nowrap">{ad.vehicle_make}</Badge>
          )}
        </div>
        
        {/* Vehicle-specific details */}
        <div className="flex flex-wrap gap-2 text-sm text-slate-600 mb-3">
          {ad.vehicle_year && <span>📅 {ad.vehicle_year}</span>}
          {ad.vehicle_mileage && <span>🛣️ {ad.vehicle_mileage.toLocaleString()} km</span>}
          {ad.vehicle_transmission && <span>⚙️ {ad.vehicle_transmission}</span>}
          {ad.vehicle_fuel && <span>⛽ {ad.vehicle_fuel}</span>}
        </div>

        <p className="text-2xl font-bold text-emerald-600 mb-2">{formatPrice(ad.price)}</p>
        
        <div className="flex items-center text-sm text-slate-500 mb-3">
          <MapPin className="w-4 h-4 mr-1" />
          <span className="truncate">{ad.city}</span>
        </div>

        {ad.whatsapp && (
          <a href={whatsappLink} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>
            <Button size="sm" className="w-full bg-green-500 hover:bg-green-600 text-white h-10">
              <MessageCircle className="w-4 h-4 mr-1" />
              WhatsApp
            </Button>
          </a>
        )}
      </div>
    </div>
  );
}

// Product/Service Card (default for cosmetics, electronics, fashion, services)
export function ProductCard({ ad, showShopLink = true, seller }) {
  const hasVid = hasVideo(ad);
  const displayImage = hasVid ? getVideoThumbnail(ad) : getFirstImage(ad);
  const shopCategories = ['services', 'cosmetics', 'electronics', 'fashion'];
  const hasShop = showShopLink && shopCategories.includes(ad.category) && seller?.shop_enabled;
  const whatsappMessage = encodeURIComponent(`Hello, I'm interested in "${ad.title}" on FindAm. Is this available?`);
  const whatsappLink = `https://wa.me/${ad.whatsapp?.replace(/\D/g, '')}?text=${whatsappMessage}`;

  return (
    <div className="bg-white rounded-2xl overflow-hidden shadow-sm border border-slate-100 hover:shadow-md transition-all">
      <Link to={createPageUrl('AdDetails') + `?id=${ad.id}`}>
        <div className="relative aspect-square bg-white flex items-center justify-center">
          <img src={displayImage} alt={ad.title} className="w-full h-full object-contain" loading="lazy" />
          {hasVid && (
            <div className="absolute inset-0 bg-black/20 flex items-center justify-center group-hover:bg-black/30 transition-colors">
              <div className="w-12 h-12 bg-white/90 rounded-full flex items-center justify-center">
                <Play className="w-6 h-6 text-emerald-600 fill-current" />
              </div>
            </div>
          )}
          {ad.product_condition === 'new' && (
            <Badge className="absolute top-3 left-3 bg-blue-500 text-white">New</Badge>
          )}
          {ad.is_featured && (
            <Badge className="absolute top-3 right-3 bg-orange-500 text-white">
              <Star className="w-3 h-3 mr-1 fill-current" />
              Featured
            </Badge>
          )}
        </div>
      </Link>
      <div className="p-4">
        <Link to={createPageUrl('AdDetails') + `?id=${ad.id}`}>
          <div className="flex items-start justify-between gap-2 mb-2">
            <h3 className="font-semibold text-slate-800 line-clamp-2 flex-1 hover:text-emerald-600 transition-colors">
              {ad.title}
            </h3>
            {getSubcategoryLabel(ad) && (
              <Badge variant="secondary" className="text-xs whitespace-nowrap">{getSubcategoryLabel(ad).replace(/_/g, ' ')}</Badge>
            )}
          </div>
        </Link>
        
        {hasShop && ad.seller_name && (
          <Link 
            to={createPageUrl('VendorShop') + `?seller=${ad.seller_id}`}
            className="text-xs text-emerald-600 hover:text-emerald-700 mb-2 inline-flex items-center gap-1"
          >
            <Store className="w-3 h-3" />
            {ad.seller_name}'s Shop
          </Link>
        )}
        
        {ad.product_brand && (
          <p className="text-sm text-slate-500 mb-2">{ad.product_brand}</p>
        )}
        <p className="text-xl font-bold text-emerald-600 mb-2">
          {formatPrice(ad.price)}
          {ad.price_negotiable && (
            <span className="text-xs font-normal text-slate-500 ml-2">Negotiable</span>
          )}
        </p>
        <div className="flex items-center text-sm text-slate-600 font-medium mb-3">
          <MapPin className="w-4 h-4 mr-1" />
          <span className="truncate">{ad.city}</span>
        </div>

        {ad.whatsapp && (
          <a href={whatsappLink} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>
            <Button size="sm" className="w-full bg-green-500 hover:bg-green-600 text-white h-10">
              <MessageCircle className="w-4 h-4 mr-1" />
              WhatsApp
            </Button>
          </a>
        )}
      </div>
    </div>
  );
}
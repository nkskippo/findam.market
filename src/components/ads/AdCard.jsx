import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Clock, Star, MessageCircle, Zap, ShieldCheck, Sparkles, Flame, Tag, Maximize2, Shield, ChevronLeft, ChevronRight, Smartphone, Laptop, Car, Sofa, Shirt, ShoppingCart, Package, Tag as TagIcon, Headphones, Tablet, Watch, Tv, Gamepad2, Camera, Printer, Wifi, PersonStanding, UtensilsCrossed, Wallet, Speaker, Wrench, Hammer, Leaf, Music, Paintbrush, Building2, Home, Trees, Camera as CameraIcon, Utensils, Baby, GraduationCap, Plug, Zap as ZapIcon, Sun, WashingMachine, Wind, FlameKindling, Microwave, CircleDot, Armchair, BedDouble, Table2, CookingPot, Refrigerator, Fan, PartyPopper } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { createPageUrl } from '@/utils';
import { formatRelativeTime } from '@/components/utils/timeUtils';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import LazyImage from '@/components/ui/LazyImage';
import RatingDisplay from '@/components/reviews/RatingDisplay';
import AdQuickView from './AdQuickView';
import BusinessAccountBadge from '@/components/profile/BusinessAccountBadge';
import { motion, AnimatePresence } from 'framer-motion';
import { PLACEHOLDER_IMAGE } from '@/components/utils/imagePlaceholder';
import { getActiveCouponForAd, formatDiscount, logCouponClick } from '@/components/utils/couponHelper';
import CouponBadge from '@/components/coupons/CouponBadge';

const formatPrice = (price) => {
  if (!price) return 'Contact for price';
  return new Intl.NumberFormat('fr-CM', {
    style: 'decimal',
    maximumFractionDigits: 0
  }).format(price) + ' CFA';
};

const SUBCATEGORY_BADGES = [
  // Electronics
  { match: ['phone', 'phones', 'iphone', 'samsung', 'android'], Icon: Smartphone, color: 'bg-blue-600' },
  { match: ['phone accessories', 'phone accessory', 'accessories', 'accessory', 'charger', 'case', 'screen protector'], Icon: Plug, color: 'bg-blue-500' },
  { match: ['laptop', 'laptops', 'macbook', 'hp', 'dell', 'lenovo'], Icon: Laptop, color: 'bg-indigo-600' },
  { match: ['desktop', 'computer', 'pc', 'tower'], Icon: Package, color: 'bg-indigo-500' },
  { match: ['tablet', 'ipad', 'tab'], Icon: Tablet, color: 'bg-slate-600' },
  { match: ['headset', 'earphone', 'headphone', 'earbuds', 'airpods'], Icon: Headphones, color: 'bg-purple-600' },
  { match: ['speaker', 'speakers', 'sound'], Icon: Speaker, color: 'bg-purple-500' },
  { match: ['smart watch', 'smartwatch', 'smart watches', 'smartwatches', 'watch', 'watches'], Icon: Watch, color: 'bg-cyan-600' },
  { match: ['tv', 'television', 'smart tv'], Icon: Tv, color: 'bg-slate-700' },
  { match: ['gaming console', 'console', 'playstation', 'xbox', 'nintendo'], Icon: Gamepad2, color: 'bg-red-600' },
  { match: ['camera', 'cameras', 'dslr'], Icon: Camera, color: 'bg-gray-700' },
  { match: ['printer', 'scanner'], Icon: Printer, color: 'bg-gray-600' },
  { match: ['computer accessories', 'mouse', 'keyboard'], Icon: Package, color: 'bg-indigo-400' },
  { match: ['networking', 'router', 'modem', 'wifi'], Icon: Wifi, color: 'bg-blue-700' },
  
  // Fashion
  { match: ['men\'s clothes', 'men clothes', 'shirt', 'pants', 'suit'], Icon: Shirt, color: 'bg-blue-700' },
  { match: ['men\'s shoes', 'men shoes', 'sneakers'], Icon: PersonStanding, color: 'bg-gray-700' },
  { match: ['men\'s watches', 'men watches'], Icon: Watch, color: 'bg-slate-600' },
  { match: ['men\'s bags', 'men bags', 'backpack'], Icon: Wallet, color: 'bg-amber-700' },
  { match: ['men\'s accessories', 'men accessories', 'belt', 'tie'], Icon: Package, color: 'bg-gray-600' },
  { match: ['women\'s clothes', 'women clothes', 'dress', 'skirt', 'blouse'], Icon: Shirt, color: 'bg-pink-600' },
  { match: ['women\'s shoes', 'women shoes', 'heels'], Icon: PersonStanding, color: 'bg-pink-500' },
  { match: ['women\'s bags', 'women bags', 'womens bags', 'handbag', 'purse'], Icon: Wallet, color: 'bg-pink-700' },
  { match: ['women\'s jewelry', 'women jewelry', 'womens jewelry', 'jewellery', 'necklace', 'bracelet', 'earrings'], Icon: Sparkles, color: 'bg-purple-600' },
  { match: ['women\'s accessories', 'women accessories', 'womens accessories', 'scarf'], Icon: Package, color: 'bg-pink-400' },
  { match: ['kids clothes', 'children clothes', 'baby wear'], Icon: Baby, color: 'bg-yellow-500' },
  { match: ['kids shoes', 'children shoes'], Icon: PersonStanding, color: 'bg-yellow-600' },
  
  // Beauty
  { match: ['skincare', 'skin care', 'cream', 'lotion', 'serum'], Icon: Sparkles, color: 'bg-pink-500' },
  { match: ['makeup', 'cosmetic', 'lipstick', 'foundation'], Icon: Sparkles, color: 'bg-rose-600' },
  { match: ['hair products', 'hair product', 'hair', 'shampoo', 'conditioner'], Icon: Sparkles, color: 'bg-purple-500' },
  { match: ['perfume', 'perfumes', 'cologne', 'fragrance', 'fragrances'], Icon: Sparkles, color: 'bg-violet-600' },
  { match: ['salon', 'barbing', 'equipment'], Icon: Paintbrush, color: 'bg-rose-700' },
  
  // Furniture & Appliances
  { match: ['sofa', 'couch'], Icon: Sofa, color: 'bg-amber-600' },
  { match: ['bed', 'beds', 'mattress'], Icon: BedDouble, color: 'bg-amber-700' },
  { match: ['table', 'tables', 'desk'], Icon: Table2, color: 'bg-orange-600' },
  { match: ['chair', 'chairs', 'seat'], Icon: Armchair, color: 'bg-orange-700' },
  { match: ['wardrobe', 'closet', 'cabinet'], Icon: Package, color: 'bg-brown-600' },
  { match: ['refrigerator', 'fridge'], Icon: Refrigerator, color: 'bg-cyan-600' },
  { match: ['freezer'], Icon: Refrigerator, color: 'bg-cyan-700' },
  { match: ['gas cooker', 'cooker'], Icon: CookingPot, color: 'bg-red-600' },
  { match: ['electric cooker', 'stove'], Icon: Plug, color: 'bg-red-500' },
  { match: ['microwave'], Icon: Microwave, color: 'bg-gray-600' },
  { match: ['blender'], Icon: CircleDot, color: 'bg-green-600' },
  { match: ['kettle'], Icon: CookingPot, color: 'bg-gray-700' },
  { match: ['air conditioner', 'ac'], Icon: Wind, color: 'bg-blue-500' },
  { match: ['fan', 'fans'], Icon: Fan, color: 'bg-blue-400' },
  { match: ['washing machine', 'washer'], Icon: WashingMachine, color: 'bg-cyan-600' },
  { match: ['dryer'], Icon: Wind, color: 'bg-cyan-500' },
  { match: ['iron', 'irons'], Icon: FlameKindling, color: 'bg-orange-500' },
  { match: ['generator'], Icon: ZapIcon, color: 'bg-yellow-600' },
  { match: ['solar panel', 'solar'], Icon: Sun, color: 'bg-yellow-500' },
  { match: ['inverter'], Icon: ZapIcon, color: 'bg-blue-600' },
  { match: ['water heater', 'heater'], Icon: FlameKindling, color: 'bg-red-600' },
  { match: ['home decor', 'decor', 'decoration', 'decorations'], Icon: Sparkles, color: 'bg-purple-500' },
  { match: ['curtain', 'curtains'], Icon: Package, color: 'bg-indigo-500' },
  { match: ['kitchen furniture', 'kitchen'], Icon: UtensilsCrossed, color: 'bg-orange-500' },
  { match: ['bedding', 'mattress'], Icon: BedDouble, color: 'bg-blue-400' },
  { match: ['cleaning supplies', 'cleaning'], Icon: Package, color: 'bg-green-500' },
  
  // Tools & Materials
  { match: ['power tools', 'drill'], Icon: Wrench, color: 'bg-red-700' },
  { match: ['hand tools', 'hammer', 'screwdriver'], Icon: Hammer, color: 'bg-orange-700' },
  { match: ['construction materials', 'cement', 'bricks'], Icon: Building2, color: 'bg-gray-700' },
  { match: ['electrical equipment', 'wire'], Icon: Plug, color: 'bg-yellow-600' },
  { match: ['plumbing supplies', 'pipe'], Icon: Wrench, color: 'bg-blue-700' },
  
  // Vehicles
  { match: ['car', 'cars', 'vehicle'], Icon: Car, color: 'bg-orange-600' },
  { match: ['motorcycle', 'bike', 'motor'], Icon: Car, color: 'bg-red-600' },
  { match: ['truck', 'trucks'], Icon: Car, color: 'bg-gray-700' },
  { match: ['vehicle parts', 'spare parts'], Icon: Wrench, color: 'bg-orange-500' },
  { match: ['car accessories', 'accessories'], Icon: Package, color: 'bg-orange-400' },
  
  // Agriculture
  { match: ['farm tools', 'tools'], Icon: Hammer, color: 'bg-green-700' },
  { match: ['seed', 'seeds'], Icon: Leaf, color: 'bg-green-600' },
  { match: ['fertilizer', 'fertilizers'], Icon: Leaf, color: 'bg-lime-600' },
  { match: ['livestock', 'animals'], Icon: Home, color: 'bg-amber-600' },
  { match: ['animal feed', 'feed'], Icon: Package, color: 'bg-green-500' },
  
  // Entertainment
  { match: ['video game', 'games'], Icon: Gamepad2, color: 'bg-purple-600' },
  { match: ['console', 'consoles'], Icon: Gamepad2, color: 'bg-purple-700' },
  { match: ['controller', 'controllers'], Icon: Gamepad2, color: 'bg-purple-500' },
  { match: ['musical instrument', 'instrument', 'guitar', 'piano'], Icon: Music, color: 'bg-indigo-600' },
  { match: ['event equipment', 'equipment'], Icon: Package, color: 'bg-violet-600' },
  
  // Food & Drinks
  { match: ['packaged food', 'food'], Icon: Package, color: 'bg-orange-500' },
  { match: ['drink', 'drinks', 'beverage'], Icon: Utensils, color: 'bg-blue-500' },
  { match: ['fresh produce', 'produce', 'vegetable', 'fruit'], Icon: Leaf, color: 'bg-green-600' },
  { match: ['snack', 'snacks'], Icon: Package, color: 'bg-yellow-600' },
  { match: ['restaurant', 'restaurant listings'], Icon: UtensilsCrossed, color: 'bg-red-600' },
  
  // Real Estate
  { match: ['houses for sale', 'house for sale'], Icon: Home, color: 'bg-blue-700' },
  { match: ['houses for rent', 'house for rent'], Icon: Home, color: 'bg-blue-600' },
  { match: ['apartment', 'apartments'], Icon: Building2, color: 'bg-indigo-600' },
  { match: ['land'], Icon: Trees, color: 'bg-green-700' },
  { match: ['commercial property', 'commercial'], Icon: Building2, color: 'bg-gray-700' },
  { match: ['short stay', 'airbnb'], Icon: Home, color: 'bg-pink-600' },
  
  // Services
  { match: ['plumbing'], Icon: Wrench, color: 'bg-blue-700' },
  { match: ['electrical'], Icon: Plug, color: 'bg-yellow-600' },
  { match: ['cleaning'], Icon: Package, color: 'bg-green-500' },
  { match: ['moving services', 'moving'], Icon: Package, color: 'bg-orange-600' },
  { match: ['painting'], Icon: Paintbrush, color: 'bg-purple-600' },
  { match: ['phone repair', 'repair'], Icon: Wrench, color: 'bg-blue-600' },
  { match: ['laptop repair'], Icon: Wrench, color: 'bg-indigo-600' },
  { match: ['cctv installation', 'cctv'], Icon: Camera, color: 'bg-gray-700' },
  { match: ['web design', 'website'], Icon: Package, color: 'bg-blue-500' },
  { match: ['graphic design', 'design'], Icon: Paintbrush, color: 'bg-purple-500' },
  { match: ['makeup artist', 'makeup'], Icon: Sparkles, color: 'bg-pink-600' },
  { match: ['hair stylist', 'stylist'], Icon: Sparkles, color: 'bg-purple-600' },
  { match: ['nail technician', 'nail'], Icon: Sparkles, color: 'bg-pink-500' },
  { match: ['dj'], Icon: Music, color: 'bg-purple-700' },
  { match: ['photographer', 'photography'], Icon: CameraIcon, color: 'bg-gray-600' },
  { match: ['videographer', 'videography'], Icon: CameraIcon, color: 'bg-gray-700' },
  { match: ['catering'], Icon: UtensilsCrossed, color: 'bg-orange-600' },
  
  // Kids
  { match: ['toys', 'toy', 'games'], Icon: PartyPopper, color: 'bg-yellow-500' },
  { match: ['school supplies', 'school'], Icon: GraduationCap, color: 'bg-blue-600' },
  { match: ['baby essentials', 'baby'], Icon: Baby, color: 'bg-pink-500' },
  { match: ['party supplies', 'party'], Icon: PartyPopper, color: 'bg-purple-600' },
  { match: ['kids furniture', 'furniture'], Icon: Armchair, color: 'bg-yellow-600' },
];

function getSubcategoryBadge(subcategory) {
  const s = (subcategory || '').toLowerCase().trim();
  if (!s) return { Icon: TagIcon, color: 'bg-slate-600' };

  const found = SUBCATEGORY_BADGES.find(b =>
    b.match.some(k => s.includes(k))
  );

  return found || { Icon: TagIcon, color: 'bg-slate-600' };
}

export default function AdCard({ ad, variant = 'standard', showWhatsApp = false, coupon = null }) {
  const queryClient = useQueryClient();
  const [showQuickView, setShowQuickView] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [touchStart, setTouchStart] = useState(0);
  const [touchEnd, setTouchEnd] = useState(0);
  const [activeCoupon, setActiveCoupon] = useState(coupon || null);
  const isBrowse = variant === 'browse';
  const isStandard = variant === 'standard';
  
  const subcategory = ad.subcategory || ad.sub_category || ad.subCategory || ad.subcategory_name || ad.category_name || '';
  const badge = getSubcategoryBadge(subcategory);
  
  // Fetch active coupon if not provided
  React.useEffect(() => {
    if (!coupon && !activeCoupon && ad.seller_id) {
      getActiveCouponForAd(ad.id, ad.seller_id).then(result => {
        console.log(`[AdCard] Coupon lookup for ad ${ad.id} from seller ${ad.seller_id}:`, result);
        setActiveCoupon(result);
      });
    }
  }, [ad.id, ad.seller_id, coupon, activeCoupon]);

  const whatsappMessage = activeCoupon
    ? encodeURIComponent(
        `Hello, I'm interested in "${ad.title}". I want to use coupon ${activeCoupon.code} for ${formatDiscount(activeCoupon)}. Is it still available? ${window.location.origin}${createPageUrl('AdDetails')}?id=${ad.id}`
      )
    : encodeURIComponent(
        `Hello, I saw your ad "${ad.title}" on FindAm. Is this still available?`
      );
  
  const whatsappLink = `https://wa.me/${ad.whatsapp?.replace(/\D/g, '')}?text=${whatsappMessage}`;

  // Prefetch ad details on click/hover for instant navigation
  const prefetchAd = React.useCallback(() => {
    queryClient.prefetchQuery({
      queryKey: ['ad', ad.id],
      queryFn: () => base44.entities.Ad.filter({ id: ad.id }).then(ads => ads[0] || null),
      staleTime: 5 * 60 * 1000
    });
  }, [ad.id, queryClient]);

  // Support both new media format and legacy images
  const media = ad.media?.length > 0 ? ad.media : 
    (ad.images?.length > 0 ? ad.images.map(url => ({ url, type: 'image' })) : []);

  // Swipe handlers
  const handleTouchStart = (e) => {
    setTouchStart(e.targetTouches[0].clientX);
  };

  const handleTouchMove = (e) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const handleTouchEnd = () => {
    if (!touchStart || !touchEnd) return;
    
    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > 50;
    const isRightSwipe = distance < -50;

    if (isLeftSwipe && currentImageIndex < media.length - 1) {
      setCurrentImageIndex(currentImageIndex + 1);
    }
    if (isRightSwipe && currentImageIndex > 0) {
      setCurrentImageIndex(currentImageIndex - 1);
    }

    setTouchStart(0);
    setTouchEnd(0);
  };

  const goToNext = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (currentImageIndex < media.length - 1) {
      setCurrentImageIndex(currentImageIndex + 1);
    }
  };

  const goToPrev = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (currentImageIndex > 0) {
      setCurrentImageIndex(currentImageIndex - 1);
    }
  };

  const goToImage = (index, e) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentImageIndex(index);
  };

  const { data: reviews = [] } = useQuery({
    queryKey: ['reviews', ad.id],
    queryFn: () => base44.entities.Review.filter({ ad_id: ad.id, status: 'approved' }),
    enabled: isBrowse && !!ad.id, // Only fetch for browse variant
    staleTime: 10 * 60 * 1000
  });

  const { data: seller } = useQuery({
    queryKey: ['seller', ad.seller_id],
    queryFn: async () => {
      const users = await base44.entities.User.filter({ id: ad.seller_id });
      return users[0] || null;
    },
    enabled: isBrowse && !!ad.seller_id, // Only fetch for browse variant
    staleTime: 10 * 60 * 1000
  });

  const averageRating = reviews.length > 0
    ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
    : 0;

  // For standard variant: use only first image, disable slider
  const displayMedia = isStandard && media.length > 0 ? [media[0]] : media;
  const showNavigation = isBrowse && media.length > 1;

  return (
    <>
      <div 
        className={`bg-white rounded-2xl overflow-hidden shadow-sm border border-slate-100 hover:shadow-md transition-all duration-300 h-full flex flex-col ${ad.is_featured ? 'ring-2 ring-orange-400' : ''}`}
        onMouseEnter={prefetchAd}
        onTouchStart={prefetchAd}
      >
        <Link 
          to={createPageUrl('AdDetails') + `?id=${ad.id}`}
          onClick={prefetchAd}
        >
          <div 
            className="relative aspect-[4/3] bg-slate-100 overflow-hidden rounded-t-2xl"
            onTouchStart={isBrowse ? handleTouchStart : undefined}
            onTouchMove={isBrowse ? handleTouchMove : undefined}
            onTouchEnd={isBrowse ? handleTouchEnd : undefined}
          >
            <AnimatePresence mode="wait">
               <motion.div
                 key={currentImageIndex}
                 initial={{ opacity: 0 }}
                 animate={{ opacity: 1 }}
                 exit={{ opacity: 0 }}
                 transition={{ duration: 0.2 }}
                 className="w-full h-full"
               >
                 {(() => {
                    const currentMedia = displayMedia[currentImageIndex];

                    if (!currentMedia || !currentMedia.url) {
                      return (
                        <img src={PLACEHOLDER_IMAGE} alt={ad.title} className="w-full h-full object-contain" />
                      );
                    }

                   if (currentMedia.type === 'video') {
                     const posterImage = displayMedia.find(m => m.type === 'image')?.url || ad.images?.[0];
                     return (
                       <video
                         src={currentMedia.url}
                         poster={posterImage}
                         className="w-full h-full object-contain"
                         muted
                       />
                     );
                   }

                   return (
                     <img
                       src={currentMedia.url}
                       alt={ad.title}
                       className="w-full h-full object-contain"
                       loading="lazy"
                     />
                   );
                 })()}
               </motion.div>
             </AnimatePresence>

             {/* Navigation arrows - browse only */}
             {showNavigation && (
               <>
                 <button
                   onClick={goToPrev}
                   className={`hidden md:flex absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-white/90 rounded-full items-center justify-center shadow-lg hover:bg-white z-10 transition-all ${
                     currentImageIndex === 0 ? 'opacity-50 cursor-not-allowed' : ''
                   }`}
                   disabled={currentImageIndex === 0}
                 >
                   <ChevronLeft className="w-4 h-4" />
                 </button>
                 <button
                   onClick={goToNext}
                   className={`hidden md:flex absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-white/90 rounded-full items-center justify-center shadow-lg hover:bg-white z-10 transition-all ${
                     currentImageIndex === displayMedia.length - 1 ? 'opacity-50 cursor-not-allowed' : ''
                   }`}
                   disabled={currentImageIndex === displayMedia.length - 1}
                 >
                   <ChevronRight className="w-4 h-4" />
                 </button>

                 {/* Navigation dots */}
                 <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1 z-10">
                   {displayMedia.map((_, index) => (
                     <button
                       key={index}
                       onClick={(e) => goToImage(index, e)}
                       className={`w-1.5 h-1.5 rounded-full transition-all ${
                         index === currentImageIndex 
                           ? 'bg-white w-4' 
                           : 'bg-white/60 hover:bg-white/80'
                       }`}
                       aria-label={`Go to image ${index + 1}`}
                     />
                   ))}
                 </div>
               </>
             )}
          
          <div className="absolute top-3 left-3 flex flex-col gap-2">
            {ad.is_featured && (
              <Badge className="bg-orange-500 text-white border-0 shadow-lg">
                <Star className="w-3 h-3 mr-1 fill-current" />
                Featured
              </Badge>
            )}
            {ad.is_urgent && (
              <Badge className="bg-red-500 text-white border-0 shadow-lg animate-pulse">
                <Zap className="w-3 h-3 mr-1 fill-current" />
                Urgent
              </Badge>
            )}
            {ad.urgency_label === 'new' && (
              <Badge className="bg-blue-500 text-white border-0 shadow-lg">
                <Sparkles className="w-3 h-3 mr-1 fill-current" />
                New
              </Badge>
            )}
            {ad.urgency_label === 'hot' && (
              <Badge className="bg-pink-500 text-white border-0 shadow-lg">
                <Flame className="w-3 h-3 mr-1 fill-current" />
                Hot
              </Badge>
            )}
            {ad.urgency_label === 'cheap' && (
              <Badge className="bg-green-500 text-white border-0 shadow-lg">
                <Tag className="w-3 h-3 mr-1 fill-current" />
                Cheap
              </Badge>
            )}
          </div>
          
          {/* Coupon Badge */}
          {activeCoupon && <CouponBadge coupon={activeCoupon} />}

          {isBrowse && (
            <Button
              size="icon"
              variant="ghost"
              className="absolute bottom-3 right-3 bg-white/90 backdrop-blur hover:bg-white shadow-lg"
              onClick={(e) => {
                e.preventDefault();
                setShowQuickView(true);
              }}
            >
              <Maximize2 className="w-4 h-4" />
            </Button>
          )}
        </div>
      </Link>

      {/* Standard variant: minimal content area */}
      {isStandard && (
        <div className="p-4 flex flex-col flex-1">
          <Link 
            to={createPageUrl('AdDetails') + `?id=${ad.id}`}
            onClick={prefetchAd}
          >
            <h3 className="font-semibold text-sm text-slate-800 line-clamp-2 min-h-[2.5rem] mb-2 hover:text-emerald-600 transition-colors">
              {ad.title}
            </h3>
          </Link>

          <p className="text-base font-bold text-emerald-600 mb-2">
            {formatPrice(ad.price)}
          </p>

          <div className="flex items-center justify-between text-xs text-slate-500 mb-3">
            <div className="flex items-center min-w-0">
              <MapPin className="w-3 h-3 mr-1 flex-shrink-0" />
              <span className="truncate">{ad.quarter || ad.city}</span>
            </div>

            {subcategory && (
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-white shadow ${badge.color} flex-shrink-0`}
                title={subcategory}
              >
                <badge.Icon className="w-3.5 h-3.5" />
              </div>
            )}
          </div>

          {showWhatsApp && ad.whatsapp && (
            <div className="mt-auto">
              <a
                href={whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                onClick={async (e) => {
                  e.stopPropagation();
                  if (activeCoupon) {
                    await logCouponClick(activeCoupon.id, ad.id, ad.seller_id);
                  }
                }}
              >
                <Button size="sm" className="w-full bg-green-500 hover:bg-green-600 text-white text-xs h-8">
                  <MessageCircle className="w-3 h-3 mr-1" />
                  WhatsApp
                </Button>
              </a>
            </div>
          )}
        </div>
      )}

      {/* Browse variant: full content */}
      {isBrowse && (
        <div className="p-5">
          <div className="flex items-center gap-2 mb-3 flex-wrap">
            <div className="flex items-center gap-2">
              {seller?.profile_picture ? (
                <img
                  src={seller.profile_picture}
                  alt={ad.seller_name}
                  className="w-7 h-7 rounded-full object-cover"
                />
              ) : (
                <div className="w-7 h-7 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
                  <span className="text-xs text-emerald-600 font-medium">{ad.seller_name?.[0]}</span>
                </div>
              )}
              <span className="text-sm md:text-base text-slate-600">{ad.seller_name}</span>
              {seller?.is_verified && (
                <ShieldCheck className="w-4 h-4 text-emerald-600" title="Verified Seller" />
              )}
            </div>
            {seller?.accountType && (
              <BusinessAccountBadge accountType={seller.accountType} showLabel={false} />
            )}
          </div>

          <Link 
            to={createPageUrl('AdDetails') + `?id=${ad.id}`}
            onClick={prefetchAd}
          >
            <h3 className="font-semibold text-base md:text-lg text-slate-800 line-clamp-2 mb-3 hover:text-emerald-600 transition-colors">
              {ad.title}
            </h3>
          </Link>

          <p className="text-lg md:text-xl font-bold text-emerald-600 mb-4">
            {formatPrice(ad.price)}
            {ad.price_negotiable && (
              <span className="text-xs md:text-sm font-normal text-slate-500 ml-2">Negotiable</span>
            )}
          </p>

          <div className="space-y-3 mb-4">
            <div className="flex items-center justify-between text-sm md:text-base text-slate-500">
              <div className="flex items-center min-w-0">
                <MapPin className="w-4 h-4 mr-2 flex-shrink-0" />
                <span className="truncate">{ad.quarter}, {ad.city}</span>
              </div>
              {subcategory && (
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-white shadow ${badge.color} flex-shrink-0`}
                  title={subcategory}
                >
                  <badge.Icon className="w-3.5 h-3.5" />
                </div>
              )}
            </div>
            <RatingDisplay rating={averageRating} reviewCount={reviews.length} size="small" />
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-slate-100 gap-3">
            <div className="flex items-center text-xs md:text-sm text-slate-400">
              <Clock className="w-4 h-4 mr-1 flex-shrink-0" />
              {formatRelativeTime(ad.created_date)}
            </div>

            <a
               href={whatsappLink}
               target="_blank"
               rel="noopener noreferrer"
               onClick={async (e) => {
                 e.stopPropagation();
                 if (activeCoupon) {
                   await logCouponClick(activeCoupon.id, ad.id, ad.seller_id);
                 }
               }}
             >
               <Button size="sm" className="bg-green-500 hover:bg-green-600 text-white rounded-full h-10 px-4 text-sm">
                 <MessageCircle className="w-4 h-4 mr-1" />
                 WhatsApp
               </Button>
             </a>
          </div>
        </div>
      )}
      </div>

      {isBrowse && (
        <AdQuickView 
          ad={ad} 
          open={showQuickView} 
          onOpenChange={setShowQuickView} 
        />
      )}
    </>
  );
}
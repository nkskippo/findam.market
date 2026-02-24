import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { createPageUrl } from '@/utils';
import { Store, MapPin, Star, MessageCircle, Grid, ShieldCheck, Share2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { PropertyCard, JobCard, VehicleCard, ProductCard } from '@/components/ads/CategoryCard';
import RatingDisplay from '@/components/reviews/RatingDisplay';
import { toast } from 'sonner';
import SafetyBanner from '@/components/safety/SafetyBanner';
import ServiceProviderProfile from '@/components/profile/ServiceProviderProfile';
import FindamScore from '@/components/shop/FindamScore';
import { calculateFindamScore } from '@/components/utils/scoreCalculation';
import { CACHE_TIMES } from '@/components/utils/cacheConfig';

const categoryLabels = {
  cosmetics: '💄 Cosmetics',
  electronics: '📱 Electronics',
  fashion: '👗 Fashion',
  furniture: '🛋️ Furniture',
  home_living: '🏠 Home & Living'
};

const isVendor = (u) => !!u?.shop_enabled || ['business_seller', 'service_provider', 'business_premium'].includes(u?.accountType);

export default function VendorShop() {
  const urlParams = new URLSearchParams(window.location.search);
  const sellerId = urlParams.get('seller') || urlParams.get('id');
  const navigate = useNavigate();
  const [viewer, setViewer] = useState(null);

  // Fetch current viewer
  useEffect(() => {
    const loadViewer = async () => {
      try {
        const currentUser = await base44.auth.me();
        setViewer(currentUser);
      } catch (e) {
        setViewer(null);
      }
    };
    loadViewer();
  }, []);

  // Fetch seller's ads with pagination (30 max for performance)
  const { data: ads = [], isLoading: adsLoading } = useQuery({
    queryKey: ['shop-ads', sellerId],
    queryFn: async () => {
      console.log('[Mobile Debug] Fetching ads for seller:', sellerId);
      const sellerAds = await base44.entities.Ad.filter(
        { seller_id: sellerId, status: 'active' },
        '-created_date',
        30
      );
      console.log('[Mobile Debug] Found ads:', sellerAds.length);
      return sellerAds;
    },
    enabled: !!sellerId,
    staleTime: 10 * 60 * 1000, // Cache for 10 minutes
    cacheTime: 30 * 60 * 1000 // Cache for 30 minutes
  });

  // Get seller info from User entity DIRECTLY by ID (faster)
  const { data: seller, isLoading: sellerLoading } = useQuery({
    queryKey: ['seller', sellerId],
    queryFn: async () => {
      console.log('Fetching seller with ID:', sellerId);
      
      // Direct filter by ID is much faster than listing all users
      const users = await base44.entities.User.filter({ id: sellerId });
      if (users && users.length > 0) {
        console.log('Found seller:', users[0].full_name);
        return users[0];
      }
      
      console.log('No seller found in User entity');
      return null;
    },
    enabled: !!sellerId,
    ...CACHE_TIMES.SHOP_VENDOR
  });

  const { data: reviews = [] } = useQuery({
    queryKey: ['seller-reviews', sellerId],
    queryFn: () => base44.entities.Review.filter(
      { seller_id: sellerId, status: 'approved' },
      '-created_date'
    ),
    enabled: !!sellerId,
    ...CACHE_TIMES.REVIEWS
  });

  // Fallback seller: build from ads if User entity doesn't have this seller
  const fallbackSeller = useMemo(() => {
    if (!seller && ads?.length > 0) {
      const firstAd = ads[0];
      console.log('Building fallback seller from ads');
      return {
        id: sellerId,
        full_name: firstAd.seller_name,
        shop_name: firstAd.seller_name,
        seller_name: firstAd.seller_name,
        city: firstAd.city,
        shop_enabled: true // Has listings = shop is active
      };
    }
    return seller;
  }, [seller, ads, sellerId]);

  // Filter PRODUCT ads only (no services) - DO NOT hardcode categories
  const shopAds = ads.filter(ad => 
    ad.listing_type === 'sale' || ad.listing_type === 'kids' || ad.listing_type === 'agriculture'
  );

  // Group by category
  const adsByCategory = shopAds.reduce((acc, ad) => {
    if (!acc[ad.category]) acc[ad.category] = [];
    acc[ad.category].push(ad);
    return acc;
  }, {});

  const averageRating = reviews.length > 0
    ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
    : 0;

  // Calculate FindAm Score
  const scoreResult = calculateFindamScore(fallbackSeller, reviews, ads);

  // Determine if viewer is owner and should see score tools
  const viewerIsOwner = viewer?.id === fallbackSeller?.id;
  const showScoreTools = viewerIsOwner && isVendor(viewer);

  const handleShare = async () => {
    const shareUrl = window.location.href;
    const shopName = fallbackSeller?.shop_name || fallbackSeller?.full_name || 'Shop';
    const shareText = `🚨 TODAY'S DEALS ARE LIVE!

New products. Fresh arrivals. Special discounts.

Don't miss out — tap the link now and check what's available today before it sells out.

🔥 Latest posts
🔥 Hot deals
🔥 Limited stock

Click to explore and contact the shop directly on WhatsApp.

${shareUrl}`;
    
    console.log('Share button clicked!', { shareUrl, shopName });
    
    try {
      // Try Web Share API first (mobile)
      if (navigator.share) {
        console.log('Trying Web Share API...');
        await navigator.share({ 
          title: `${shopName} - FindAm`, 
          text: shareText
        });
        toast.success('Shared successfully!');
        return;
      }
      
      // Try Clipboard API (modern browsers)
      if (navigator.clipboard && navigator.clipboard.writeText) {
        console.log('Trying Clipboard API...');
        await navigator.clipboard.writeText(shareText);
        toast.success('Share message copied to clipboard!');
        return;
      }
      
      // Fallback for older browsers
      console.log('Using fallback method...');
      const textArea = document.createElement('textarea');
      textArea.value = shareText;
      textArea.style.position = 'fixed';
      textArea.style.left = '-999999px';
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      
      const successful = document.execCommand('copy');
      document.body.removeChild(textArea);
      
      if (successful) {
        toast.success('Share message copied!');
      } else {
        toast.error('Please manually copy: ' + shareUrl);
      }
    } catch (error) {
      console.error('Share error:', error);
      if (error.name !== 'AbortError' && error.name !== 'NotAllowedError') {
        toast.error('Unable to share. Link: ' + shareUrl);
      }
    }
  };

  // Show loading until BOTH queries finish
  if (sellerLoading || adsLoading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <div className="h-48 md:h-56 bg-slate-200 animate-pulse" />
        <div className="max-w-7xl mx-auto px-4 py-8 space-y-6 animate-pulse">
          <div className="h-20 bg-slate-200 rounded-xl" />
          <div className="h-12 bg-slate-200 rounded-lg" />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="aspect-square bg-slate-200 rounded-lg" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Only show not found if both queries finished AND no fallback seller AND no ads
  if (!fallbackSeller && !sellerLoading && !adsLoading && ads.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <Store className="w-16 h-16 mx-auto mb-4 text-slate-300" />
        <h2 className="text-2xl font-bold text-slate-800 mb-4">Shop not found</h2>
        <Button onClick={() => navigate(createPageUrl('ShopsDirectory'))}>
          Browse All Shops
        </Button>
      </div>
    );
  }

  // Service providers get their own profile layout
  if (fallbackSeller?.account_type === 'service_provider') {
    const serviceListings = ads.filter(ad => ad.listing_type === 'service');
    return <ServiceProviderProfile provider={fallbackSeller} services={serviceListings} />;
  }

  // Only show "Shop Not Active" if seller explicitly disabled shop AND has no listings
  if (fallbackSeller?.account_type === 'business_seller' && fallbackSeller?.shop_enabled === false && shopAds.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <Store className="w-16 h-16 mx-auto mb-4 text-slate-300" />
        <h2 className="text-2xl font-bold text-slate-800 mb-4">Shop Not Active</h2>
        <p className="text-slate-600 mb-4">This seller hasn't activated their shop yet.</p>
        <Button onClick={() => navigate(createPageUrl('ShopsDirectory'))}>
          Browse All Shops
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Cover Banner */}
      <div className="relative h-48 md:h-56 overflow-hidden">
        {fallbackSeller.shop_banner ? (
          <img src={fallbackSeller.shop_banner} alt="" className="w-full h-full object-cover" />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-500 via-emerald-600 to-teal-600 flex items-center justify-center">
            <Store className="w-20 h-20 text-white/20" />
          </div>
        )}
      </div>

      {/* Shop Header */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 py-4">
          {/* Shop Identity */}
          <div className="flex items-start gap-3 mb-4">
            {/* Shop Name & Logo */}
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                {fallbackSeller.shop_logo && (
                  <img
                    src={fallbackSeller.shop_logo}
                    alt=""
                    className="w-8 h-8 rounded-lg object-cover flex-shrink-0"
                  />
                )}
                <h1 className="text-xl md:text-2xl font-bold text-slate-800 leading-tight">
                  {fallbackSeller.shop_name || fallbackSeller.full_name}
                </h1>
                {fallbackSeller.verification_status === 'approved' && fallbackSeller.verification_level === 2 && (
                  <div className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-blue-100 border border-blue-200">
                    <ShieldCheck className="w-4 h-4 text-blue-600" />
                    <span className="text-xs font-semibold text-blue-700">ID Verified</span>
                  </div>
                )}
                {fallbackSeller.verification_status === 'approved' && fallbackSeller.verification_level === 1 && (
                  <div className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-emerald-100 border border-emerald-200">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span className="text-xs font-semibold text-emerald-700">Verified</span>
                  </div>
                )}
              </div>
              
              {/* Location - Mandatory & Prominent */}
              {fallbackSeller.city ? (
                <div className="flex items-center gap-1.5 text-emerald-600 font-medium mb-2">
                  <MapPin className="w-4 h-4 flex-shrink-0" />
                  <span className="text-sm">Location: {fallbackSeller.city}</span>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 text-amber-600 font-medium mb-2">
                  <MapPin className="w-4 h-4 flex-shrink-0" />
                  <span className="text-sm">Location not set</span>
                </div>
              )}

              {/* Category & Stats */}
              <div className="flex items-center gap-3 text-xs text-slate-500">
                {fallbackSeller.shop_category && (
                  <span>{categoryLabels[fallbackSeller.shop_category]}</span>
                )}
                <span>•</span>
                <span>{shopAds.length} items</span>
                {reviews.length > 0 && (
                  <>
                    <span>•</span>
                    <RatingDisplay rating={averageRating} reviewCount={reviews.length} size="small" />
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Primary Actions - Prominent & Mobile-Optimized */}
          <div className="grid grid-cols-2 gap-3 mb-6">
            {fallbackSeller.whatsapp ? (
              <a
                href={`https://wa.me/${(() => {
                  const cleaned = fallbackSeller.whatsapp.replace(/\D/g, '');
                  return cleaned.length <= 9 ? `237${cleaned}` : cleaned;
                })()}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full"
              >
                <Button className="w-full bg-green-500 hover:bg-green-600 h-12 md:h-11 text-base font-semibold rounded-lg">
                  <MessageCircle className="w-5 h-5 mr-2" />
                  Chat on WhatsApp
                </Button>
              </a>
            ) : (
              <Button disabled className="w-full h-12 md:h-11 text-base rounded-lg">
                <MessageCircle className="w-5 h-5 mr-2" />
                WhatsApp Not Available
              </Button>
            )}
            <Button 
              onClick={(e) => {
                e.preventDefault();
                handleShare();
              }} 
              variant="outline"
              className="w-full h-12 md:h-11 text-base font-semibold rounded-lg"
              type="button"
            >
              <Share2 className="w-5 h-5 mr-2" />
              Share Shop
            </Button>
          </div>

          {/* About Section */}
          {fallbackSeller.shop_description && (
            <div className="mb-4">
              <p className="text-sm text-slate-600 line-clamp-3">
                {fallbackSeller.shop_description}
              </p>
            </div>
          )}

          {/* FindAm Score - Owner Only */}
          {showScoreTools && (
            <div className="mb-4">
              <FindamScore 
                score={scoreResult.score} 
                factors={scoreResult.factors} 
                seller={fallbackSeller}
                isOwner={true}
              />
            </div>
          )}

          {/* Safety Banner */}
          <SafetyBanner variant="compact" />
        </div>
      </div>

      {/* Shop Listings - 2 Column Grid */}
      <div className="max-w-7xl mx-auto px-4 py-6">
        {shopAds.length === 0 ? (
          <div className="text-center py-20">
            <Store className="w-16 h-16 mx-auto mb-4 text-slate-300" />
            <h3 className="text-lg font-medium text-slate-800 mb-2">No products yet</h3>
            <p className="text-slate-500">This shop hasn't listed any products.</p>
          </div>
        ) : (
          <div className="space-y-8">
            {Object.entries(adsByCategory).map(([category, categoryAds]) => (
              <div key={category}>
                <h2 className="text-lg md:text-xl font-bold text-slate-800 mb-4 flex items-center gap-2">
                  <span>{categoryLabels[category]}</span>
                  <span className="text-sm font-normal text-slate-500">({categoryAds.length})</span>
                </h2>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
                  {categoryAds.map((ad) => (
                    <ProductCard key={ad.id} ad={ad} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { formatDistanceToNow, format } from 'date-fns';
import {
  ChevronLeft, ChevronRight, MapPin, Clock, Eye, Phone,
  MessageCircle, Share2, Flag, Star, User, ArrowLeft,
  Calendar, Tag, CheckCircle, Navigation, Mail, Zap, ChevronRight as ArrowRight, Grid3X3, Play, Video, Edit
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import ReviewForm from '@/components/reviews/ReviewForm';
import ReviewList from '@/components/reviews/ReviewList';
import RatingDisplay from '@/components/reviews/RatingDisplay';
import SaveAdButton from '@/components/profile/SaveAdButton';
import CommentSection from '@/components/ads/CommentSection';
import ReviewSection from '@/components/reviews/ReviewSection';
import SEOHead from '@/components/seo/SEOHead';
import PriceInsights from '@/components/ads/PriceInsights';
import LazyImage from '@/components/ui/LazyImage';
import StickyActionBar from '@/components/mobile/StickyActionBar';
import { motion, AnimatePresence } from 'framer-motion';
import { getVideoUrl, getAllVideos, getVideoThumbnail } from '@/components/utils/videoThumbnail';
import { CACHE_TIMES } from '@/components/utils/cacheConfig';
import TrustDetails from '@/components/shop/TrustDetails';
import { calculateFindamScore } from '@/components/utils/scoreCalculation';

const formatPrice = (price) => {
  if (!price) return 'Contact for price';
  return new Intl.NumberFormat('fr-CM', {
    style: 'decimal',
    maximumFractionDigits: 0
  }).format(price) + ' CFA';
};

const categoryLabels = {
  property: '🏠 Property & Rentals',
  services: '🧑‍🔧 Services',
  jobs: '💼 Jobs',
  cosmetics: '💄 Cosmetics',
  agriculture: '🌾 Agriculture & Livestock'
};

// City coordinates
const cityCoordinates = {
  'Douala': [4.0511, 9.7679],
  'Yaoundé': [3.8480, 11.5021],
  'Bamenda': [5.9597, 10.1450],
  'Bafoussam': [5.4781, 10.4178],
  'Garoua': [9.3077, 13.3975],
  'Maroua': [10.5913, 14.3159],
  'Ngaoundéré': [7.3260, 13.5846],
  'Bertoua': [4.5770, 13.6839],
  'Limbe': [4.0234, 9.2006],
  'Buea': [4.1560, 9.2623],
  'Kribi': [2.9404, 9.9108],
  'Edea': [3.8000, 10.1333],
  'Kumba': [4.6364, 9.4469],
  'Nkongsamba': [4.9548, 9.9397]
};

export default function AdDetails() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  
  // Support both URL patterns: ?id=... and /AdDetails/:id
  const urlParams = new URLSearchParams(window.location.search);
  const pathSegments = window.location.pathname.split('/');
  const adId = urlParams.get('id') || pathSegments[pathSegments.length - 1] || null;
  
  // Clear scroll memory when viewing detail page
  useEffect(() => {
    return () => {
      sessionStorage.removeItem('scrollPos_Home');
      sessionStorage.removeItem('scrollPos_Listings');
    };
  }, []);
  
  const [currentImage, setCurrentImage] = useState(0);
  const [showReportDialog, setShowReportDialog] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportDescription, setReportDescription] = useState('');
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [touchStart, setTouchStart] = useState(0);
  const [touchEnd, setTouchEnd] = useState(0);

  useEffect(() => {
    if (adId) {
      loadUser();
    }
  }, [adId]);

  const loadUser = async () => {
    try {
      const u = await base44.auth.me();
      setCurrentUser(u);
    } catch (e) {
      setCurrentUser(null);
    }
  };

  const { data: ad, isLoading, isFetching, error } = useQuery({
    queryKey: ['ad', adId || 'no-id'],
    queryFn: async () => {
      const ads = await base44.entities.Ad.filter({ id: adId });
      
      if (ads.length === 0) return null;
      
      const foundAd = ads[0];
      
      // Increment views (non-blocking)
      base44.entities.Ad.update(adId, { views: (foundAd.views || 0) + 1 }).catch(() => {});
      
      // Track listing view for feedback popup
      const listingViews = parseInt(localStorage.getItem('listing_views_count') || '0');
      localStorage.setItem('listing_views_count', (listingViews + 1).toString());
      
      // Track view history (non-blocking)
      if (currentUser) {
        base44.entities.ViewHistory.filter({
          user_id: currentUser.id,
          ad_id: adId
        }).then(existing => {
          if (existing.length === 0) {
            return base44.entities.ViewHistory.create({
              user_id: currentUser.id,
              ad_id: adId,
              ad_title: foundAd.title,
              ad_image: foundAd.images?.[0] || '',
              ad_price: foundAd.price
            });
          }
        }).catch(() => {});
      }
      
      return foundAd;
    },
    enabled: !!adId,
    ...CACHE_TIMES.AD_DETAILS,
    retry: (failureCount, error) => {
      // Only retry on 429
      if (error?.message?.includes('429') || error?.message?.includes('Rate limit')) {
        return failureCount < 2;
      }
      return false;
    },
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 5000) // 1s, 2s, 4s
  });

  const { data: similarAds = [] } = useQuery({
    queryKey: ['similar-ads', ad?.category_id, ad?.listing_type, adId],
    queryFn: async () => {
      const query = { status: 'active', listing_type: ad.listing_type };
      if (ad.category_id) query.category_id = ad.category_id;
      else if (ad.direct_category) query.direct_category = ad.direct_category;
      
      const results = await base44.entities.Ad.filter(query, '-created_date', 8);
      return results.filter(a => a.id !== adId).slice(0, 4);
    },
    enabled: !!ad?.listing_type,
    staleTime: 10 * 60 * 1000
  });

  const { data: sellerAds = [] } = useQuery({
    queryKey: ['seller-ads', ad?.seller_id],
    queryFn: () => base44.entities.Ad.filter(
      { seller_id: ad.seller_id, status: 'active' },
      '-created_date',
      12
    ).then(ads => ads.filter(a => a.id !== adId)),
    enabled: !!ad?.seller_id,
    staleTime: 5 * 60 * 1000
  });

  const { data: reviews = [] } = useQuery({
    queryKey: ['reviews', adId],
    queryFn: () => base44.entities.Review.filter(
      { ad_id: adId, status: 'approved' },
      '-created_date'
    ),
    enabled: !!adId,
    ...CACHE_TIMES.REVIEWS
  });

  // Fetch seller/shop details
  const { data: seller } = useQuery({
    queryKey: ['seller', ad?.seller_id],
    queryFn: async () => {
      if (!ad?.seller_id) return null;
      // Skip if seller_id is 'admin_posted' or invalid
      if (ad.seller_id === 'admin_posted' || !ad.seller_id.match(/^[a-f0-9-]{36}$/i)) {
        return null;
      }
      try {
        const users = await base44.entities.User.filter({ id: ad.seller_id });
        return users[0] || null;
      } catch (err) {
        console.error('[AdDetails] Failed to fetch seller:', err);
        return null;
      }
    },
    enabled: !!ad?.seller_id,
    retry: false
  });

  // Fetch seller's all ads for score calculation
  const { data: sellerAdsForScore = [] } = useQuery({
    queryKey: ['seller-all-ads', ad?.seller_id],
    queryFn: async () => {
      if (!ad?.seller_id || ad.seller_id === 'admin_posted') return [];
      try {
        return await base44.entities.Ad.filter({ seller_id: ad.seller_id });
      } catch (err) {
        return [];
      }
    },
    enabled: !!ad?.seller_id && ad?.seller_id !== 'admin_posted',
    retry: false
  });

  // Calculate trust score
  const trustScore = seller ? calculateFindamScore(seller, reviews, sellerAdsForScore) : { score: 0, factors: {} };

  const averageRating = reviews.length > 0
    ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
    : 0;

  const submitReviewMutation = useMutation({
    mutationFn: async (reviewData) => {
      if (!currentUser) {
        base44.auth.redirectToLogin(window.location.href);
        return;
      }
      
      // Check if user already reviewed
      const existing = await base44.entities.Review.filter({
        ad_id: adId,
        reviewer_id: currentUser.id
      });
      
      if (existing.length > 0) {
        throw new Error('You have already reviewed this ad');
      }

      const review = await base44.entities.Review.create({
        ad_id: adId,
        seller_id: ad.seller_id,
        reviewer_id: currentUser.id,
        reviewer_name: currentUser.full_name,
        ...reviewData
      });

      // Notify seller
      base44.functions.invoke('notifyNewReview', { review_id: review.id });

      return review;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reviews', adId] });
      setShowReviewForm(false);
      toast.success('Review submitted successfully!');
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to submit review');
    }
  });

  // Format WhatsApp number properly
  const formatWhatsAppNumber = (phone) => {
    if (!phone) return '';
    let cleaned = phone.replace(/\D/g, '');
    if (cleaned.startsWith('00237')) cleaned = cleaned.substring(2);
    if (cleaned.length === 9) cleaned = '237' + cleaned;
    return cleaned;
  };
  
  // Dynamic WhatsApp message based on listing type
  const getWhatsAppMessage = () => {
    if (!ad) return '';
    
    const listingUrl = typeof window !== 'undefined' ? window.location.href : '';
    
    let message = 'Hello! I saw your listing on FindAm:\n\n';
    
    if (ad.listing_type === 'sale') {
      // BUY listings
      message += `📦 *${ad.title}*\n`;
      message += `💰 Price: ${formatPrice(ad.price)}\n`;
      message += `📍 Location: ${ad.quarter}, ${ad.city}\n`;
      message += `\n🔗 ${listingUrl}\n\n`;
      message += 'Is this still available?';
    } else if (ad.listing_type === 'rent') {
      // RENT listings
      message += `🏠 *${ad.title}*\n`;
      message += `💰 Rent: ${formatPrice(ad.price)}${ad.property_rental_period ? `/${ad.property_rental_period}` : ''}\n`;
      message += `📍 Location: ${ad.quarter}, ${ad.city}\n`;
      if (ad.property_bedrooms) message += `🛏️ ${ad.property_bedrooms} bed, ${ad.property_bathrooms || 0} bath\n`;
      message += `\n🔗 ${listingUrl}\n\n`;
      message += 'Is this property still available for rent?';
    } else if (ad.listing_type === 'service') {
      // SERVICES listings
      message += `🧰 *${ad.title}*\n`;
      if (ad.service_business_name) message += `🏢 ${ad.service_business_name}\n`;
      message += `📍 Location: ${ad.city}\n`;
      if (ad.service_years_experience) message += `⭐ ${ad.service_years_experience} years experience\n`;
      message += `\n🔗 ${listingUrl}\n\n`;
      message += 'I would like to inquire about your services.';
    } else if (ad.listing_type === 'job') {
      // JOBS listings
      message += `💼 *${ad.title}*\n`;
      message += `🏢 Company: ${ad.job_company_name || ad.seller_name}\n`;
      message += `📍 Location: ${ad.city}\n`;
      if (ad.job_type) message += `⏰ Type: ${ad.job_type.replace('-', ' ')}\n`;
      if (ad.job_salary_min || ad.job_salary_max) {
        message += `💰 Salary: ${formatPrice(ad.job_salary_min || ad.job_salary_max)}\n`;
      }
      message += `\n🔗 ${listingUrl}\n\n`;
      message += 'I would like to apply for this position.';
    } else {
      // Fallback for other types
      message += `*${ad.title}*\n`;
      message += `📍 ${ad.quarter}, ${ad.city}\n`;
      message += `\n🔗 ${listingUrl}\n\n`;
      message += 'Is this still available?';
    }
    
    return message;
  };
  
  const whatsappMessage = encodeURIComponent(getWhatsAppMessage());
  const whatsappLink = `https://wa.me/${formatWhatsAppNumber(ad?.whatsapp)}?text=${whatsappMessage}`;

  // Swipe handlers for mobile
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

    if (isLeftSwipe && currentImage < media.length - 1) {
      setCurrentImage(currentImage + 1);
    }
    if (isRightSwipe && currentImage > 0) {
      setCurrentImage(currentImage - 1);
    }

    setTouchStart(0);
    setTouchEnd(0);
  };

  const goToImage = (index) => {
    setCurrentImage(index);
  };

  const handleShare = async () => {
    if (navigator.share) {
      await navigator.share({
        title: ad.title,
        text: `Check out this ad on FindAm: ${ad.title}`,
        url: window.location.href
      });
    } else {
      await navigator.clipboard.writeText(window.location.href);
      toast.success('Link copied to clipboard!');
    }
  };

  const handleReport = async () => {
    await base44.entities.Report.create({
      ad_id: adId,
      reason: reportReason,
      description: reportDescription,
      reporter_id: currentUser?.id,
      reporter_email: currentUser?.email
    });
    setShowReportDialog(false);
    toast.success('Report submitted. We\'ll review it and notify you of the outcome.');
  };

  const handleGetDirections = () => {
    const coords = cityCoordinates[ad.city] || [3.8480, 11.5021];
    const url = `https://www.google.com/maps/dir/?api=1&destination=${coords[0]},${coords[1]}&destination_place_id=${encodeURIComponent(ad.quarter + ', ' + ad.city)}`;
    window.open(url, '_blank');
  };

  const handleSendMessage = async () => {
    try {
      if (!currentUser) {
        base44.auth.redirectToLogin(window.location.href);
        return;
      }

      if (currentUser.id === ad.seller_id) {
        toast.error('You cannot message yourself');
        return;
      }

      // Check if conversation exists
      const existingConvs = await base44.entities.Conversation.filter({
        ad_id: ad.id,
        buyer_id: currentUser.id
      });

      if (existingConvs.length > 0) {
        // Navigate to existing conversation
        navigate(createPageUrl('Messages') + `?conversation=${existingConvs[0].id}`);
      } else {
        // Create new conversation
        const conv = await base44.entities.Conversation.create({
          ad_id: ad.id,
          ad_title: ad.title,
          buyer_id: currentUser.id,
          buyer_name: currentUser.full_name,
          seller_id: ad.seller_id,
          seller_name: ad.seller_name,
          last_message: '',
          last_message_time: new Date().toISOString()
        });
        navigate(createPageUrl('Messages') + `?conversation=${conv.id}`);
      }
    } catch (error) {
      console.error('Error in handleSendMessage:', error);
      toast.error('Failed to start conversation');
    }
  };

  // Missing ID - show friendly message
  if (!adId) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <h2 className="text-2xl font-bold text-slate-800 mb-4">Missing Listing ID</h2>
        <p className="text-slate-500 mb-8">
          The listing link is incomplete. Please use a valid link.
        </p>
        <Link to={createPageUrl('Home')}>
          <Button>Go to Home</Button>
        </Link>
      </div>
    );
  }

  // Loading
  if (isLoading || isFetching) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="animate-pulse">
          <div className="h-8 w-32 bg-slate-200 rounded mb-6" />
          <div className="grid md:grid-cols-2 gap-8">
            <div className="aspect-[4/3] bg-slate-200 rounded-2xl" />
            <div className="space-y-4">
              <div className="h-8 bg-slate-200 rounded w-3/4" />
              <div className="h-6 bg-slate-200 rounded w-1/2" />
              <div className="h-24 bg-slate-200 rounded" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Rate limited - show retry message
  if (error?.message?.includes('429') || error?.message?.includes('Rate limit')) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <h2 className="text-2xl font-bold text-amber-600 mb-4">⏳ Rate Limited</h2>
        <p className="text-slate-600 mb-8">
          Too many requests. Retrying automatically...
        </p>
        <Button onClick={() => queryClient.invalidateQueries({ queryKey: ['ad', adId] })}>
          Retry Now
        </Button>
      </div>
    );
  }

  // Not found - only for real 404/empty results
  if (!ad && !isLoading && !isFetching) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <h2 className="text-2xl font-bold text-slate-800 mb-4">Ad not found</h2>
        <p className="text-slate-500 mb-8">
          This ad may have been removed or expired.
        </p>
        <Link to={createPageUrl('Listings')}>
          <Button>Browse all ads</Button>
        </Link>
      </div>
    );
  }

  // Support both new media format and legacy images
  const allMedia = ad.media?.length > 0 ? ad.media : 
    (ad.images?.length > 0 ? ad.images.map(url => ({ url, type: 'image' })) : []);
  
  // Filter valid media items
  let media = allMedia.filter(m => m?.url);
  
  // If no media but video thumbnail exists, show thumbnail as image
  if (media.length === 0 && ad.video_thumbnail_url) {
    media = [{ url: ad.video_thumbnail_url, type: 'image' }];
  }



  const seoTitle = `${ad.title} - ${ad.city} | FindAm Cameroon`;
  const seoDescription = `${ad.description.substring(0, 155)}... Buy in ${ad.city}, Cameroon. ${formatPrice(ad.price)}${ad.price_negotiable ? ' (Negotiable)' : ''}`;
  const seoKeywords = `${ad.title}, ${ad.category}, ${ad.city}, ${ad.quarter}, buy ${ad.category} Cameroon, ${ad.city} marketplace`;

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Product",
    "name": ad.title,
    "description": ad.description,
    "image": media.map(m => m.url),
    ...(ad.product_brand && {
      "brand": {
        "@type": "Brand",
        "name": ad.product_brand
      }
    }),
    "offers": {
      "@type": "Offer",
      "url": typeof window !== 'undefined' ? window.location.href : '',
      "price": ad.price || 0,
      "priceCurrency": "XAF",
      "priceValidUntil": ad.expires_at,
      "availability": ad.status === 'active' ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      "seller": {
        "@type": ad.account_type === 'business_seller' ? "Organization" : "Person",
        "name": ad.seller_name
      }
    },
    ...(reviews.length > 0 && {
      "aggregateRating": {
        "@type": "AggregateRating",
        "ratingValue": averageRating.toFixed(1),
        "reviewCount": reviews.length
      }
    })
  };

  const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
  const shareText = `Check out: ${ad.title} - ${formatPrice(ad.price)} in ${ad.city}`;

  const handleShareFacebook = () => {
    window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`, '_blank');
  };

  const handleShareWhatsApp = () => {
    window.open(`https://wa.me/?text=${encodeURIComponent(shareText + ' ' + shareUrl)}`, '_blank');
  };

  // Sticky action bar for mobile
  const stickyActions = [
    {
      label: currentUser && currentUser.id === ad.seller_id ? 'Edit Ad' : 'Chat on WhatsApp',
      icon: currentUser && currentUser.id === ad.seller_id ? Edit : MessageCircle,
      onClick: currentUser && currentUser.id === ad.seller_id 
        ? () => navigate(createPageUrl('EditAd') + `?id=${ad.id}`)
        : () => window.open(whatsappLink, '_blank'),
      variant: 'default'
    },
    {
      label: 'Share',
      icon: Share2,
      onClick: handleShare,
      variant: 'secondary'
    }
  ];

  return (
    <div className="min-h-screen bg-slate-50 md:bg-white pb-24 md:pb-0">
      <SEOHead
        title={seoTitle}
        description={seoDescription}
        keywords={seoKeywords}
        image={media?.[0]?.url || ad.images?.[0]}
        url={typeof window !== 'undefined' ? window.location.href : ''}
        type="product"
        structuredData={structuredData}
      />
      {/* Back button - Only on desktop */}
      <div className="hidden md:block max-w-7xl mx-auto px-4 py-8">
        <button 
          onClick={() => navigate(-1)} 
          className="flex items-center gap-2 text-slate-600 hover:text-slate-800 mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to listings
        </button>
      </div>

      <div className="md:max-w-7xl md:mx-auto md:px-4 md:pb-8 md:grid md:grid-cols-2 md:gap-8">
        {/* Media gallery (Photos & Videos) */}
        <div>
          <div 
            className="relative aspect-[4/3] md:aspect-[4/3] bg-slate-100 md:rounded-2xl overflow-hidden mb-0 md:mb-4"
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={currentImage}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="w-full h-full"
              >
                {media.length > 0 && media[currentImage] ? (
                  media[currentImage].type === 'video' ? (
                    <video
                      src={media[currentImage].url}
                      poster={ad.video_thumbnail_url || getVideoThumbnail(ad)}
                      controls
                      preload="none"
                      className="w-full h-full object-cover"
                      playsInline
                      controlsList="nodownload"
                    />
                  ) : (
                    <img
                      src={ad.image_thumbnails?.medium?.[currentImage] || media[currentImage].url}
                      alt={ad.title}
                      loading="eager"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        const fallback = '/placeholder.png';
                        if (e.target.src !== fallback) {
                          e.target.src = fallback;
                        } else {
                          e.target.style.display = 'none';
                          if (e.target.parentElement) {
                            e.target.parentElement.innerHTML = `
                              <div class="w-full h-full flex flex-col items-center justify-center text-slate-400 bg-slate-100">
                                <div class="text-5xl mb-2">📷</div>
                                <span class="text-sm">Image not available</span>
                              </div>
                            `;
                          }
                        }
                      }}
                    />
                  )
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-300">
                    <div className="text-center">
                      <div className="text-6xl mb-2">📷</div>
                      <span className="text-sm">No media available</span>
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>

            {media.length > 1 && (
              <>
                <button
                  onClick={() => setCurrentImage(i => i === 0 ? media.length - 1 : i - 1)}
                  className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/90 rounded-full flex items-center justify-center shadow-lg hover:bg-white z-10 transition-all"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  onClick={() => setCurrentImage(i => i === media.length - 1 ? 0 : i + 1)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/90 rounded-full flex items-center justify-center shadow-lg hover:bg-white z-10 transition-all"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>

                {/* Navigation dots */}
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 z-10">
                  {media.map((_, index) => (
                    <button
                      key={index}
                      onClick={() => goToImage(index)}
                      className={`w-2 h-2 rounded-full transition-all ${
                        index === currentImage 
                          ? 'bg-white w-6' 
                          : 'bg-white/50 hover:bg-white/75'
                      }`}
                      aria-label={`Go to image ${index + 1}`}
                    />
                  ))}
                </div>
              </>
            )}

            <div className="absolute top-4 left-4 flex flex-col gap-2">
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
            </div>
          </div>

          {/* Thumbnails */}
          {media.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-2 px-4 md:px-0 mt-2 md:mt-0">
              {media.map((item, index) => (
                <button
                  key={index}
                  onClick={() => setCurrentImage(index)}
                  className={`relative flex-shrink-0 w-16 h-16 md:w-20 md:h-20 rounded-lg md:rounded-xl overflow-hidden border-2 ${
                    index === currentImage ? 'border-emerald-500' : 'border-transparent'
                  }`}
                >
                  {item.type === 'video' ? (
                    <>
                      <img 
                        src={ad.video_thumbnail_url || getVideoThumbnail(ad)}
                        alt="Video thumbnail"
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                      <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                        <Play className="w-4 h-4 text-white" />
                      </div>
                    </>
                  ) : (
                    <img src={item.url} alt="" loading="lazy" className="w-full h-full object-cover" />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div className="bg-white md:bg-transparent px-4 md:px-0 py-4 md:py-0">
          <div className="flex items-start justify-between gap-4 mb-3 md:mb-4">
            <div className="flex-1 min-w-0">
              <Link 
                to={createPageUrl('Listings') + `?category=${ad.category}`}
                className="text-xs md:text-sm text-emerald-600 hover:underline mb-1 md:mb-2 inline-block"
              >
                {categoryLabels[ad.category]}
              </Link>
              <h1 className="text-xl md:text-2xl lg:text-3xl font-bold text-slate-800 leading-tight">{ad.title}</h1>
            </div>
          </div>

          <p className="text-2xl md:text-3xl font-bold text-emerald-600 mb-3 md:mb-4">
            {formatPrice(ad.price)}
            {ad.price_negotiable && (
              <span className="text-xs md:text-sm font-normal text-slate-500 ml-2">Negotiable</span>
            )}
          </p>

          {/* Meta info */}
          <div className="flex flex-wrap gap-3 md:gap-4 text-xs md:text-sm text-slate-500 mb-4 md:mb-6">
            <div className="flex items-center gap-1">
              <MapPin className="w-4 h-4" />
              {ad.quarter}, {ad.city}
            </div>
            <div className="flex items-center gap-1">
              <Clock className="w-4 h-4" />
              {(() => {
                try {
                  const createdDate = new Date(ad.created_date);
                  
                  // Validate date
                  if (isNaN(createdDate.getTime())) {
                    return 'Recently';
                  }

                  const now = new Date();
                  const diffMs = now - createdDate;
                  const diffSecs = Math.floor(diffMs / 1000);
                  const diffMins = Math.floor(diffMs / 60000);

                  // Handle future dates (clock skew)
                  if (diffMs < 0) return 'Just now';

                  // Less than 1 minute
                  if (diffSecs < 60) return 'Just now';
                  
                  // Less than 1 hour
                  if (diffMins < 60) return `${diffMins}m ago`;
                  
                  // Less than 24 hours
                  if (diffMins < 1440) {
                    const hours = Math.floor(diffMins / 60);
                    return `${hours}h ago`;
                  }

                  // More than 24 hours
                  return formatDistanceToNow(createdDate, { addSuffix: true });
                } catch (error) {
                  console.error('Date parsing error:', error);
                  return 'Recently';
                }
              })()}
            </div>
            <div className="flex items-center gap-1">
              <Eye className="w-4 h-4" />
              {ad.views || 0} views
            </div>
          </div>

          {/* Tags */}
          <div className="flex flex-wrap gap-2 mb-4 md:mb-6">
            {ad.product_condition && (
              <Badge variant="secondary" className="capitalize">
                {ad.product_condition === 'new' && '✨'}
                {ad.product_condition === 'used' && '📦'}
                {ad.product_condition === 'refurbished' && '🔧'}
                {' '}{ad.product_condition}
              </Badge>
            )}
            {ad.subcategory && (
              <Badge variant="secondary">
                <Tag className="w-3 h-3 mr-1" />
                {ad.subcategory}
              </Badge>
            )}
            {ad.plan && ad.plan !== 'free' && (
              <Badge className="bg-emerald-100 text-emerald-700">
                <CheckCircle className="w-3 h-3 mr-1" />
                {ad.plan.charAt(0).toUpperCase() + ad.plan.slice(1)} Ad
              </Badge>
            )}
          </div>

          {/* Trust Score Details */}
          {seller && trustScore.score >= 50 && (
            <div className="mb-4 md:mb-6">
              <TrustDetails seller={seller} score={trustScore.score} factors={trustScore.factors} />
            </div>
          )}

          {/* Price Insights */}
          {ad.price && (
            <div className="mb-4 md:mb-6">
              <PriceInsights ad={ad} />
            </div>
          )}

          {/* Description */}
          <div className="bg-slate-50 rounded-xl md:rounded-2xl p-4 md:p-6 mb-4 md:mb-6">
            <h3 className="font-semibold text-slate-800 mb-2 md:mb-3 text-sm md:text-base">Description</h3>
            <p className="text-slate-600 whitespace-pre-wrap text-sm md:text-base leading-relaxed">{ad.description}</p>
          </div>

          {/* Contact buttons */}
          <div className="space-y-2 md:space-y-3 mb-4 md:mb-6">
            {currentUser && (currentUser.id === ad.seller_id || currentUser.role === 'admin') && (
              <Button 
                onClick={() => navigate(createPageUrl('EditAd') + `?id=${ad.id}`)}
                className="w-full h-12 md:h-14 text-base md:text-lg bg-blue-600 hover:bg-blue-700 rounded-xl"
              >
                <Edit className="w-4 h-4 md:w-5 md:h-5 mr-2" />
                Edit Ad
              </Button>
            )}
            
            {/* WhatsApp Button - Always Prominent */}
            {ad.whatsapp ? (
              <a 
                href={whatsappLink} 
                target="_blank" 
                rel="noopener noreferrer" 
                className="block"
                onClick={async () => {
                  base44.analytics.track({
                    eventName: 'whatsapp_click',
                    properties: { ad_id: ad.id, category: ad.category }
                  });
                  await base44.entities.Ad.update(ad.id, { 
                    whatsapp_clicks: (ad.whatsapp_clicks || 0) + 1 
                  });
                  // Track WhatsApp click for feedback popup
                  const clicks = parseInt(localStorage.getItem('whatsapp_click_count') || '0');
                  localStorage.setItem('whatsapp_click_count', (clicks + 1).toString());
                }}
              >
                <Button className="w-full h-12 md:h-14 text-base md:text-lg bg-[#25D366] hover:bg-[#20BD5A] text-white rounded-xl shadow-md">
                  <MessageCircle className="w-5 h-5 md:w-6 md:h-6 mr-2" />
                  Chat on WhatsApp
                </Button>
              </a>
            ) : (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                <p className="text-sm text-amber-800">
                  ⚠️ WhatsApp not available. Use Send Message or Call button.
                </p>
              </div>
            )}
            
            {currentUser && currentUser.id !== ad.seller_id && (
              <Button 
                onClick={handleSendMessage}
                className="w-full h-12 md:h-14 text-base md:text-lg bg-emerald-600 hover:bg-emerald-700 rounded-xl"
              >
                <Mail className="w-4 h-4 md:w-5 md:h-5 mr-2" />
                Send Message
              </Button>
            )}
            
            {ad.phone && (
              <a 
                href={`tel:${ad.phone}`} 
                className="block"
                onClick={async () => {
                  base44.analytics.track({
                    eventName: 'phone_click',
                    properties: { ad_id: ad.id, category: ad.category }
                  });
                  await base44.entities.Ad.update(ad.id, { 
                    phone_clicks: (ad.phone_clicks || 0) + 1 
                  });
                }}
              >
                <Button variant="outline" className="w-full h-12 md:h-14 text-base md:text-lg rounded-xl">
                  <Phone className="w-4 h-4 md:w-5 md:h-5 mr-2" />
                  Call {ad.phone}
                </Button>
              </a>
            )}
            
            <Button 
              variant="outline" 
              className="w-full h-12 md:h-14 text-base md:text-lg rounded-xl"
              onClick={handleGetDirections}
            >
              <Navigation className="w-4 h-4 md:w-5 md:h-5 mr-2" />
              Get Directions
            </Button>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap gap-2 md:gap-3">
            <SaveAdButton ad={ad} currentUser={currentUser} />
            <div className="flex flex-wrap gap-2 md:gap-3 w-full">
              <Button variant="outline" onClick={handleShareWhatsApp} className="flex-1 min-w-[180px] h-10 md:h-auto text-sm md:text-base">
                <MessageCircle className="w-3 h-3 md:w-4 md:h-4 mr-1 md:mr-2" />
                <span className="hidden sm:inline">Share via </span>WhatsApp
              </Button>
              <Button variant="outline" onClick={handleShareFacebook} className="flex-1 min-w-[180px] h-10 md:h-auto text-sm md:text-base">
                <Share2 className="w-3 h-3 md:w-4 md:h-4 mr-1 md:mr-2" />
                <span className="hidden sm:inline">Share on </span>Facebook
              </Button>
              <Button 
                variant="outline" 
                onClick={() => setShowReportDialog(true)}
                className="text-red-600 hover:text-red-700 hover:bg-red-50 h-10 md:h-auto text-sm md:text-base min-w-[100px] flex-shrink-0"
              >
                <Flag className="w-3 h-3 md:w-4 md:h-4 mr-1 md:mr-2" />
                Report
              </Button>
            </div>
          </div>

          {/* Seller/Shop info */}
          {ad.seller_name && (
            <div className="mt-4 md:mt-6 bg-white border border-slate-200 rounded-xl md:rounded-2xl overflow-hidden">
              <div 
                className="p-4 md:p-6 hover:bg-slate-50 transition-colors cursor-pointer"
                onClick={() => {
                  if (seller?.account_type === 'service_provider') {
                    navigate(createPageUrl('VendorShop') + `?seller=${ad.seller_id}`);
                  } else if (seller?.shop_enabled && seller?.shop_name) {
                    navigate(createPageUrl('VendorShop') + `?seller=${ad.seller_id}`);
                  } else {
                    navigate(createPageUrl('UserProfile') + `?id=${ad.seller_id}`);
                  }
                }}
              >
                <div className="flex items-center gap-3 md:gap-4 mb-3 md:mb-4">
                  {/* Shop Logo or User Avatar */}
                  {seller?.shop_logo || seller?.profile_picture ? (
                    <img
                      src={seller?.shop_logo || seller?.profile_picture}
                      alt={ad.seller_name}
                      className="w-12 h-12 md:w-14 md:h-14 rounded-full object-cover flex-shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 md:w-14 md:h-14 rounded-full bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center flex-shrink-0">
                      <User className="w-6 h-6 md:w-7 md:h-7 text-white" />
                    </div>
                  )}
                  
                  <div className="flex-1 min-w-0">
                    {/* Header based on account type */}
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-slate-800 text-base md:text-lg truncate">
                        {seller?.account_type === 'service_provider' ? (seller?.shop_name || ad.seller_name) : (seller?.shop_name || ad.seller_name)}
                      </p>
                      {seller?.is_verified && (
                        <span title="Verified" className="text-emerald-600 text-xs">✓</span>
                      )}
                    </div>
                    
                    {/* Subtitle based on account type */}
                    <p className="text-xs md:text-sm text-slate-500">
                      {seller?.account_type === 'service_provider' 
                        ? 'Service Provider'
                        : seller?.shop_enabled 
                          ? seller?.city || 'Shop'
                          : `Member since ${format(new Date(ad.created_date), 'MMM yyyy')}`
                      }
                    </p>
                    
                    {/* Rating display */}
                    {reviews.length > 0 && (
                      <div className="mt-1">
                        <RatingDisplay rating={averageRating} reviewCount={reviews.length} />
                      </div>
                    )}
                  </div>
                  <ChevronRight className="w-5 h-5 text-slate-400 flex-shrink-0" />
                </div>
                
                {/* CTA Button based on account type */}
                <Button 
                  variant="outline" 
                  className="w-full border-emerald-200 text-emerald-700 hover:bg-emerald-50 h-10 md:h-auto text-sm md:text-base"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (seller?.account_type === 'service_provider') {
                      navigate(createPageUrl('VendorShop') + `?seller=${ad.seller_id}`);
                    } else if (seller?.shop_enabled && seller?.shop_name) {
                      navigate(createPageUrl('VendorShop') + `?seller=${ad.seller_id}`);
                    } else {
                      navigate(createPageUrl('UserProfile') + `?id=${ad.seller_id}`);
                    }
                  }}
                >
                  {seller?.account_type === 'service_provider' ? (
                    <>
                      <User className="w-3 h-3 md:w-4 md:h-4 mr-2" />
                      View Profile
                    </>
                  ) : seller?.shop_enabled && seller?.shop_name ? (
                    <>
                      <Grid3X3 className="w-3 h-3 md:w-4 md:h-4 mr-2" />
                      View Shop ({sellerAds.length} items)
                    </>
                  ) : (
                    <>
                      <User className="w-3 h-3 md:w-4 md:h-4 mr-2" />
                      View Profile
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Reviews Section */}
      <section className="mt-8 md:mt-16 px-4 md:px-0 md:max-w-7xl md:mx-auto">
        <ReviewSection 
          sellerId={ad.seller_id} 
          adId={ad.id} 
          currentUser={currentUser} 
        />
      </section>

      {/* More Products from this Shop */}
      {sellerAds.length > 0 && (
        <section className="mt-8 md:mt-16 px-4 md:px-0 md:max-w-7xl md:mx-auto">
          <div className="flex items-center justify-between mb-4 md:mb-6">
            <h2 className="text-lg md:text-2xl font-bold text-slate-800">More products from this shop</h2>
            <Button 
              variant="ghost"
              onClick={async () => {
                try {
                  const seller = await base44.entities.User.filter({ id: ad.seller_id });
                  if (seller[0]?.shop_enabled && seller[0]?.shop_name) {
                    navigate(createPageUrl('VendorShop') + `?seller=${ad.seller_id}`);
                  } else {
                    navigate(createPageUrl('UserProfile') + `?id=${ad.seller_id}`);
                  }
                } catch {
                  navigate(createPageUrl('UserProfile') + `?id=${ad.seller_id}`);
                }
              }}
              className="text-emerald-600 hover:text-emerald-700 text-sm md:text-base h-8 md:h-auto"
            >
              View All
              <ArrowRight className="w-3 h-3 md:w-4 md:h-4 ml-1 md:ml-2" />
            </Button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-6">
            {sellerAds.slice(0, 4).map((sellerAd) => (
              <Link key={sellerAd.id} to={createPageUrl('AdDetails') + `?id=${sellerAd.id}`}>
                <div className="bg-white rounded-2xl overflow-hidden shadow-sm border border-slate-100 hover:shadow-md transition-all">
                  <div className="aspect-[4/3] bg-slate-100 relative">
                    {(sellerAd.images?.[0] || sellerAd.media?.[0]?.url) ? (
                      <img src={sellerAd.images?.[0] || sellerAd.media?.[0]?.url} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-300">No image</div>
                    )}
                    {sellerAd.is_urgent && (
                      <Badge className="absolute top-2 right-2 bg-red-500 text-white text-xs">
                        Urgent
                      </Badge>
                    )}
                  </div>
                  <div className="p-4">
                    <h3 className="font-medium text-slate-800 line-clamp-2 mb-2">{sellerAd.title}</h3>
                    <p className="text-emerald-600 font-semibold">{formatPrice(sellerAd.price)}</p>
                    <p className="text-xs text-slate-500 mt-1">{sellerAd.city}</p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Comments Section */}
      <section className="mt-8 md:mt-16 px-4 md:px-0 md:max-w-7xl md:mx-auto">
        <CommentSection adId={ad.id} currentUser={currentUser} />
      </section>

      {/* Old Reviews Section (kept for backward compatibility) */}
      <section className="mt-16" style={{ display: 'none' }}>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-slate-800">Reviews & Ratings</h2>
            <RatingDisplay rating={averageRating} reviewCount={reviews.length} size="large" />
          </div>
          {currentUser && currentUser.id !== ad.seller_id && (
            <Button
              onClick={() => setShowReviewForm(!showReviewForm)}
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              <Star className="w-4 h-4 mr-2" />
              Write Review
            </Button>
          )}
        </div>

        {showReviewForm && (
          <div className="bg-white rounded-2xl border border-slate-100 p-6 mb-6">
            <h3 className="font-semibold text-slate-800 mb-4">Share Your Experience</h3>
            <ReviewForm
              onSubmit={(data) => submitReviewMutation.mutate(data)}
              isLoading={submitReviewMutation.isPending}
            />
          </div>
        )}

        <div className="bg-white rounded-2xl border border-slate-100 p-6">
          <ReviewList reviews={reviews} />
        </div>
      </section>

      {/* Similar ads */}
      {similarAds.length > 0 && (
        <section className="mt-8 md:mt-16 px-4 md:px-0 md:max-w-7xl md:mx-auto mb-20 md:mb-0">
          <h2 className="text-lg md:text-2xl font-bold text-slate-800 mb-4 md:mb-6">Similar Ads</h2>
          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-6">
            {similarAds.map((similarAd) => (
              <Link key={similarAd.id} to={createPageUrl('AdDetails') + `?id=${similarAd.id}`}>
                <div className="bg-white rounded-2xl overflow-hidden shadow-sm border border-slate-100 hover:shadow-md transition-all">
                  <div className="aspect-[4/3] bg-slate-100">
                    {(similarAd.images?.[0] || similarAd.media?.[0]?.url) ? (
                      <img src={similarAd.images?.[0] || similarAd.media?.[0]?.url} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-300">No image</div>
                    )}
                  </div>
                  <div className="p-4">
                    <h3 className="font-medium text-slate-800 line-clamp-1">{similarAd.title}</h3>
                    <p className="text-emerald-600 font-semibold">{formatPrice(similarAd.price)}</p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Report dialog */}
      <Dialog open={showReportDialog} onOpenChange={setShowReportDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Report this ad</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              {['spam', 'fake', 'inappropriate', 'sold', 'other'].map((reason) => (
                <button
                  key={reason}
                  onClick={() => setReportReason(reason)}
                  className={`p-3 rounded-xl border text-sm capitalize ${
                    reportReason === reason
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {reason}
                </button>
              ))}
            </div>
            <Textarea
              placeholder="Additional details (optional)"
              value={reportDescription}
              onChange={(e) => setReportDescription(e.target.value)}
            />
            <Button 
              onClick={handleReport} 
              className="w-full"
              disabled={!reportReason}
            >
              Submit Report
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Sticky Action Bar for Mobile */}
      <StickyActionBar actions={stickyActions} />
    </div>
  );
}
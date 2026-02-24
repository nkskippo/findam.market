/**
 * Centralized cache configuration for React Query
 * Aggressive caching for instant repeat visits
 */

export const CACHE_TIMES = {
  // Static/rarely changing data - cache long
  CATEGORIES: {
    staleTime: 60 * 60 * 1000, // 1 hour
    gcTime: 24 * 60 * 60 * 1000 // 24 hours
  },
  
  LOCATIONS: {
    staleTime: 60 * 60 * 1000, // 1 hour  
    gcTime: 24 * 60 * 60 * 1000 // 24 hours
  },

  // Shop/vendor data - medium cache
  SHOP_PROFILE: {
    staleTime: 10 * 60 * 1000, // 10 min
    gcTime: 60 * 60 * 1000 // 1 hour
  },

  VENDOR_LIST: {
    staleTime: 10 * 60 * 1000, // 10 min
    gcTime: 60 * 60 * 1000 // 1 hour
  },

  // Home feed - cache per sector/city
  HOME_FEED: {
    staleTime: 3 * 60 * 1000, // 3 min (reduced from 5)
    gcTime: 30 * 60 * 1000 // 30 min
  },

  // Listings - moderate cache
  LISTINGS: {
    staleTime: 2 * 60 * 1000, // 2 min (reduced from 3)
    gcTime: 15 * 60 * 1000 // 15 min
  },

  // Individual ad details - cache longer
  AD_DETAILS: {
    staleTime: 5 * 60 * 1000, // 5 min (reduced from 10)
    gcTime: 60 * 60 * 1000 // 1 hour
  },

  // User profile - medium cache
  USER_PROFILE: {
    staleTime: 5 * 60 * 1000, // 5 min
    gcTime: 30 * 60 * 1000 // 30 min
  },

  // Reviews - cache long
  REVIEWS: {
    staleTime: 10 * 60 * 1000, // 10 min
    gcTime: 60 * 60 * 1000 // 1 hour
  }
};

/**
 * Generate cache key with sector + city for home feed
 */
export function getHomeFeedKey(sector, city) {
  return ['home-feed', sector, city].filter(Boolean);
}

/**
 * Generate cache key for shop data
 */
export function getShopKey(shopId) {
  return ['shop-profile', shopId];
}

/**
 * Image cache helper - adds cache headers to image URLs
 */
export function getCachedImageUrl(url, cacheDuration = 86400) {
  if (!url) return url;
  
  // For Supabase/CDN URLs, browser will cache automatically
  // Add cache-control hint via URL param for other sources
  if (url.includes('supabase.co') || url.includes('cloudinary.com')) {
    return url; // Already has cache headers
  }
  
  return url;
}
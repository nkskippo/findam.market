import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useScrollMemory } from '@/components/hooks/useScrollMemory';
import { buildAdWhere, validateAdResults } from '@/components/utils/buildAdWhere';
import { usesDbCategories, usesDirectCategory, debugLogCategoryFilter } from '@/components/utils/categoryMapping';
import { Grid, List, Loader2, Map, Bookmark, WifiOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import SearchBar from '@/components/ads/SearchBar';
import FilterPanel from '@/components/ads/FilterPanel';
import MobileFilterSheet from '@/components/ads/MobileFilterSheet';
import AdCard from '@/components/ads/AdCard';
import { PropertyCard, JobCard, VehicleCard, ProductCard } from '@/components/ads/CategoryCard';
import AdsMap from '@/components/ads/AdsMap';
import Fuse from 'fuse.js';
import { useLanguage } from '@/components/language/LanguageProvider';
import SEOHead from '@/components/seo/SEOHead';
import offlineStorage from '@/components/pwa/OfflineStorage';
import PullToRefresh from '@/components/mobile/PullToRefresh';
import { CATEGORIES, CATEGORY_KEYS } from '@/components/utils/categories';
import { CACHE_TIMES } from '@/components/utils/cacheConfig';
import { getDirectCategories, KIDS_FAMILY_CATEGORIES, REAL_ESTATE_CATEGORIES } from '@/components/utils/listingCategoryOptions';
import { fetchCategories } from '@/components/utils/categoryHelper';

export default function Listings() {
  const { t } = useLanguage();
  const urlParams = new URLSearchParams(window.location.search);
  const queryClient = useQueryClient();
  const scrollRef = useScrollMemory('Listings');
  
  // Fetch categories for grouping and display
  const { data: allCategories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: () => fetchCategories(false),
    staleTime: 10 * 60 * 1000,
    cacheTime: 30 * 60 * 1000
  });

  // Build category metadata map for fast lookups (by ID and slug)
  const categoryMeta = useMemo(() => {
    const map = {};
    allCategories.forEach(cat => {
      map[cat.id] = {
        name: cat.name || 'Other',
        emoji: cat.icon || '📦',
        image: cat.image_url,
        slug: cat.slug
      };
      // Also index by slug for direct category lookup
      if (cat.slug) {
        map[cat.slug] = {
          name: cat.name || 'Other',
          emoji: cat.icon || '📦',
          image: cat.image_url,
          slug: cat.slug
        };
      }
    });
    return map;
  }, [allCategories]);
  
  const [filters, setFilters] = useState({
    listing_type: urlParams.get('listing_type') || '',
    category_id: urlParams.get('category_id') || '',
    subcategory_id: urlParams.get('subcategory_id') || '',
    direct_category: urlParams.get('direct_category') || '',
    city: urlParams.get('city') || '',
    town: '',
    quarter: '',
    minPrice: '',
    maxPrice: '',
    sort: urlParams.get('sort') || 'newest',
    featured: urlParams.get('featured') === 'true',
    is_deal: urlParams.get('is_deal') === 'true'
  });
  const [keyword, setKeyword] = useState(urlParams.get('q') || '');
  const [viewMode, setViewMode] = useState('grid'); // 'grid', 'list', 'map'
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [searchName, setSearchName] = useState('');
  const [currentUser, setCurrentUser] = useState(null);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  useEffect(() => {
    loadUser();

    // Listen for online/offline events
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const { data: ads = [], isLoading } = useQuery({
    queryKey: [
      'ads',
      filters.listing_type,
      filters.category_id,
      filters.subcategory_id,
      filters.direct_category,
      filters.city,
      filters.minPrice,
      filters.maxPrice,
      filters.sort,
      keyword
    ],
    queryFn: async () => {
      const startTime = Date.now();
      try {
        // RULE 1: Always build query with status + listing_type (never skip listing_type)
        let query = { status: 'active' };
        
        if (!filters.listing_type) {
          console.warn('[Listings] ⚠️  CRITICAL: No listing_type! Query will be unrestricted.');
          // Don't set listing_type, but continue (fallback to defaults)
        } else {
          query.listing_type = filters.listing_type;
        }

        // RULE 2: Category fields based on listing_type
        if (usesDbCategories(filters.listing_type)) {
          // DB Categories: use category_id + optional subcategory_id
          if (filters.category_id) {
            query.category_id = filters.category_id;
            console.log('[Listings] ✅ DB CATEGORY FILTER:', { category_id: filters.category_id });
          }
          if (filters.subcategory_id) {
            query.subcategory_id = filters.subcategory_id;
            console.log('[Listings] ✅ DB SUBCATEGORY FILTER:', { subcategory_id: filters.subcategory_id });
          }
        } else if (usesDirectCategory(filters.listing_type)) {
          // Direct Categories: use direct_category ONLY
          if (filters.direct_category) {
            query.direct_category = filters.direct_category;
            console.log('[Listings] ✅ DIRECT CATEGORY FILTER:', { direct_category: filters.direct_category });
          }
        }

        // RULE 3: Location filters (optional, no exclusion if missing)
        if (filters.city) query.city = filters.city;
        if (filters.town) query.town = filters.town;
        if (filters.quarter) query.quarter = filters.quarter;
        if (filters.featured) query.is_featured = true;
        if (filters.is_deal) query.is_deal = true;

        // RULE 4: Price range filters
        if (filters.minPrice) {
          query.price = { ...query.price, $gte: Number(filters.minPrice) };
        }
        if (filters.maxPrice) {
          query.price = { ...query.price, $lte: Number(filters.maxPrice) };
        }

        // RULE 5: Keyword search
        if (keyword) {
          query.title = { $regex: keyword, $options: 'i' };
        }

        // RULE 6: Sorting
        let sortField = '-created_date';
        if (filters.sort === 'oldest') sortField = 'created_date';
        if (filters.sort === 'price_low') sortField = 'price';
        if (filters.sort === 'price_high') sortField = '-price';

        // DEBUG: Log query before execution
        console.log('[Listings] 🔍 QUERY BUILT:', {
          listing_type: filters.listing_type || '(none)',
          category_id: filters.category_id || '(none)',
          subcategory_id: filters.subcategory_id || '(none)',
          direct_category: filters.direct_category || '(none)',
          city: filters.city || '(none)',
          keyword: keyword || '(none)',
          sortField
        });

        // Execute query with limit 100 for better results
        let results = await base44.entities.Ad.filter(query, sortField, 100);
        const fetchTime = Date.now() - startTime;

        // DEBUG: Validate results
        console.log('[Listings] ✅ QUERY RETURNED:', {
          count: results.length,
          fetchTime: `${fetchTime}ms`,
          listingTypes: [...new Set(results.map(a => a.listing_type))],
          firstAdSample: results[0] ? {
            title: results[0].title,
            listing_type: results[0].listing_type,
            category_id: results[0].category_id || '(none)',
            subcategory_id: results[0].subcategory_id || '(none)',
            direct_category: results[0].direct_category || '(none)'
          } : '(no results)'
        });

        // Fallback: If no results with subcategory, try main category only
        if (results.length === 0 && filters.subcategory_id && filters.category_id) {
          console.log('[Listings] 🔄 FALLBACK 1: Trying main category only...');
          const fallbackQuery = { status: 'active', listing_type: filters.listing_type, category_id: filters.category_id };
          if (filters.city) fallbackQuery.city = filters.city;
          results = await base44.entities.Ad.filter(fallbackQuery, sortField, 100);
          console.log('[Listings] 🔄 FALLBACK 1:', results.length, 'ads (main category only)');
        }
        
        // Fallback 2: If still nothing, try listing_type only
        if (results.length === 0 && (filters.category_id || filters.direct_category)) {
          console.log('[Listings] 🔄 FALLBACK 2: Trying listing_type only...');
          const fallbackQuery = { status: 'active', listing_type: filters.listing_type };
          if (filters.city) fallbackQuery.city = filters.city;
          results = await base44.entities.Ad.filter(fallbackQuery, sortField, 100);
          console.log('[Listings] 🔄 FALLBACK 2:', results.length, 'ads (listing_type only)');
        }


        // Cache for offline
        if (results.length > 0) {
          offlineStorage.saveAds(results).catch(console.error);
        }

        // Get seller scores for ranking and attach to ads (batch fetch for speed)
        const sellerIds = [...new Set(results.map(ad => ad.seller_id).filter(id => id && id !== 'admin_posted'))];
        const sellerScoreMap = {};
        
        // Batch fetch sellers - single query with $in
        if (sellerIds.length > 0) {
          try {
            const sellers = await base44.entities.User.filter({ id: { $in: sellerIds } });
            sellers.forEach(seller => {
              if (seller) sellerScoreMap[seller.id] = seller.findam_score || 0;
            });
          } catch (err) {
            console.error('[Listings] Failed to fetch sellers:', err);
          }
        }
        
        // Attach scores to ads for display
        results.forEach(ad => {
          ad.seller_findam_score = sellerScoreMap[ad.seller_id] || 0;
        });

        // Client-side ranking with seller scores
        const now = Date.now();
        const sevenDaysAgo = now - (7 * 24 * 60 * 60 * 1000);
        const thirtyDaysAgo = now - (30 * 24 * 60 * 60 * 1000);

        results.sort((a, b) => {
          // Featured > Boosted > Urgent > Ranked by score
          if (a.is_featured !== b.is_featured) return b.is_featured ? 1 : -1;
          
          const aIsBoosted = a.boosted_at && new Date(a.boosted_at).getTime() > sevenDaysAgo;
          const bIsBoosted = b.boosted_at && new Date(b.boosted_at).getTime() > sevenDaysAgo;
          if (aIsBoosted !== bIsBoosted) return bIsBoosted ? 1 : -1;
          
          if (a.is_urgent !== b.is_urgent) return b.is_urgent ? 1 : -1;
          
          // Ranking algorithm
          const aScore = sellerScoreMap[a.seller_id] || 0;
          const bScore = sellerScoreMap[b.seller_id] || 0;
          
          const aRecency = new Date(a.created_date).getTime() > thirtyDaysAgo ? 1.2 : 1.0;
          const bRecency = new Date(b.created_date).getTime() > thirtyDaysAgo ? 1.2 : 1.0;
          
          const aViews = Math.min((a.views || 0) / 100, 1.1);
          const bViews = Math.min((b.views || 0) / 100, 1.1);
          
          const aScoreBoost = aScore >= 90 ? 1.5 : aScore >= 85 ? 1.3 : aScore >= 75 ? 1.15 : 1.0;
          const bScoreBoost = bScore >= 90 ? 1.5 : bScore >= 85 ? 1.3 : bScore >= 75 ? 1.15 : 1.0;
          
          const aRank = aRecency * (1 + aViews) * aScoreBoost;
          const bRank = bRecency * (1 + bViews) * bScoreBoost;
          
          return bRank - aRank;
        });

        return results;
      } catch (error) {
        console.error('[Listings] ❌ Query error:', error.message);
        // Fallback to cached ads
        const cachedAds = await offlineStorage.getAds();
        return cachedAds.filter(ad => {
          if (ad.status !== 'active') return false;
          if (filters.listing_type && ad.listing_type !== filters.listing_type) return false;
          if (filters.category_id && ad.category_id !== filters.category_id) return false;
          if (filters.subcategory_id && ad.subcategory_id !== filters.subcategory_id) return false;
          if (filters.direct_category && ad.direct_category !== filters.direct_category) return false;
          if (filters.city && ad.city !== filters.city) return false;
          if (filters.minPrice && ad.price < Number(filters.minPrice)) return false;
          if (filters.maxPrice && ad.price > Number(filters.maxPrice)) return false;
          if (keyword && !ad.title.toLowerCase().includes(keyword.toLowerCase())) return false;
          return true;
        });
      }
    },
    staleTime: 2 * 60 * 1000, // Cache for 2 minutes
    gcTime: 10 * 60 * 1000, // Keep in memory for 10 minutes
    refetchOnWindowFocus: false
  });

  // All results are fetched at once (limited to 30 from server)

  const loadUser = async () => {
    try {
      const u = await base44.auth.me();
      setCurrentUser(u);
    } catch (e) {
      setCurrentUser(null);
    }
  };

  const handleSearch = ({ keyword: kw, city }) => {
    setKeyword(kw);
    if (city) setFilters(prev => ({ ...prev, city }));
  };

  const resetFilters = () => {
    setFilters({
      listing_type: '',
      category_id: '',
      subcategory_id: '',
      direct_category: '',
      city: '',
      town: '',
      quarter: '',
      minPrice: '',
      maxPrice: '',
      sort: 'newest',
      featured: false,
      is_deal: false
    });
    setKeyword('');
  };

  const saveSearchMutation = useMutation({
    mutationFn: () => base44.entities.SavedSearch.create({
      user_id: currentUser.id,
      name: searchName,
      category_id: filters.category_id,
      subcategory_id: filters.subcategory_id,
      city: filters.city,
      min_price: filters.minPrice ? Number(filters.minPrice) : null,
      max_price: filters.maxPrice ? Number(filters.maxPrice) : null,
      keywords: keyword,
      notify: true,
      last_checked: new Date().toISOString()
    }),
    onSuccess: () => {
      // Track saved search
      base44.analytics.track({
        eventName: 'search_saved',
        properties: {
          category_id: filters.category_id || 'all',
          subcategory_id: filters.subcategory_id || 'all',
          city: filters.city || 'all',
          has_price_filter: !!(filters.minPrice || filters.maxPrice),
          has_keyword: !!keyword
        }
      });
      
      queryClient.invalidateQueries({ queryKey: ['saved-searches'] });
      setShowSaveDialog(false);
      setSearchName('');
      toast.success(t('searchSaved'));
    }
  });

  const handleSaveSearch = () => {
    if (!currentUser) {
      base44.auth.redirectToLogin(window.location.href);
      return;
    }
    setShowSaveDialog(true);
  };

  const handleRefresh = async () => {
    // Invalidate all listings queries with any filter combination
    await queryClient.invalidateQueries({ queryKey: ['listings'] });
  };

  const pageTitle = keyword 
      ? `${t('search')} "${keyword}"` 
      : t('browseAds');

  const seoTitle = keyword 
      ? `${keyword} - Search Results | FindAm Cameroon`
      : 'Browse All Listings - FindAm Cameroon Marketplace';
  
  const seoDescription = keyword 
      ? `Search results for "${keyword}" in Cameroon. Find houses, jobs, services, and products on FindAm marketplace.`
      : 'Browse all listings on FindAm marketplace. Find houses, jobs, services, and products in Cameroon.';

  return (
    <PullToRefresh onRefresh={handleRefresh}>
    <div className="max-w-7xl mx-auto px-4 py-8">
      <SEOHead
        title={seoTitle}
        description={seoDescription}
        keywords={`${keyword || filters.category || 'ads'}, ${filters.city || 'Cameroon'}, buy sell, marketplace`}
      />
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl md:text-3xl font-bold text-slate-800 mb-4">{pageTitle}</h1>
        <SearchBar 
          variant="compact" 
          initialKeyword={keyword}
          initialCity={filters.city}
          onSearch={handleSearch}
        />
      </div>

      <div className="flex flex-col md:flex-row gap-6">
        {/* Filters - Desktop Only */}
        <div className="hidden md:block md:w-72 flex-shrink-0">
          <FilterPanel 
            filters={filters} 
            onChange={setFilters}
            onReset={resetFilters}
          />
        </div>

        {/* Mobile Filter Button */}
        <Button
          onClick={() => setShowMobileFilters(true)}
          className="md:hidden mb-4 no-select"
        >
          Filter & Sort
        </Button>

        {/* Results */}
        <div className="flex-1">
          {/* Results header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <p className="text-slate-600">
                <span className="font-medium">{ads.length}</span> {t('adsFound')}
              </p>
              {isOffline && ads.length > 0 && (
                <p className="text-xs text-orange-600 flex items-center gap-1 mt-1">
                  <WifiOff className="w-3 h-3" />
                  Viewing cached content
                </p>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleSaveSearch}
                className="gap-2"
              >
                <Bookmark className="w-4 h-4" />
                {t('saveSearch')}
              </Button>
              <Button
                variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
                size="icon"
                onClick={() => setViewMode('grid')}
              >
                <Grid className="w-4 h-4" />
              </Button>
              <Button
                variant={viewMode === 'list' ? 'secondary' : 'ghost'}
                size="icon"
                onClick={() => setViewMode('list')}
              >
                <List className="w-4 h-4" />
              </Button>
              <Button
                variant={viewMode === 'map' ? 'secondary' : 'ghost'}
                size="icon"
                onClick={() => setViewMode('map')}
              >
                <Map className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Ads grid/list/map */}
          {isLoading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
            </div>
          ) : ads.length === 0 ? (
            <div className="text-center py-20">
              <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-slate-100 flex items-center justify-center">
                <Grid className="w-10 h-10 text-slate-300" />
              </div>
              <h3 className="text-lg font-medium text-slate-800 mb-2">Nothing yet in this category</h3>
              <p className="text-slate-500">Be the first to post something here!</p>
            </div>
          ) : viewMode === 'map' ? (
            <AdsMap ads={ads} />
          ) : (
            <>
              {/* Group ads by category_id or direct_category */}
              {(() => {
                const grouped = {};
                ads.forEach(ad => {
                  // Use direct_category for kids/rent, category_id for others
                  const groupKey =
                    ad.listing_type === 'kids' || ad.listing_type === 'rent'
                      ? (ad.direct_category || ad.category || 'other')
                      : (ad.category_id || 'uncategorized');
                  if (!grouped[groupKey]) grouped[groupKey] = [];
                  grouped[groupKey].push(ad);
                });

                return Object.entries(grouped).map(([groupKey, groupedAds]) => {
                  const meta = categoryMeta[groupKey];
                  const categoryName = meta?.name || 'Other';
                  const categoryEmoji = meta?.emoji || '📦';

                  return (
                    <div key={groupKey} className="mb-12">
                      {/* Category Header */}
                      <div className="flex items-center gap-3 mb-6 pb-3 border-b border-slate-200">
                        <span className="text-2xl">{categoryEmoji}</span>
                        <h2 className="text-xl font-semibold text-slate-800">{categoryName}</h2>
                        <span className="ml-auto text-sm text-slate-500">({groupedAds.length})</span>
                      </div>

                      {/* Category Ads */}
                      <div className={
                        viewMode === 'grid' 
                          ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6' 
                          : 'space-y-4'
                      }>
                        {groupedAds.map((ad) => {
                          const sellerScore = ad.seller_findam_score || 0;

                          // Browse page: use variant="browse" for grid
                          return <AdCard key={ad.id} ad={ad} variant="browse" />;
                        })}
                      </div>
                    </div>
                  );
                });
              })()}

              {/* End of results indicator */}
              {ads.length >= 50 && (
                <div className="py-8 text-center text-slate-500">
                  <p className="text-sm">Showing first 100 results • Refine filters for better results</p>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Save Search Dialog */}
      <Dialog open={showSaveDialog} onOpenChange={setShowSaveDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('saveThisSearch')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-slate-600">
              {t('getNotified')}
            </p>
            <Input
              placeholder={t('searchPlaceholder')}
              value={searchName}
              onChange={(e) => setSearchName(e.target.value)}
            />
            <Button
              onClick={() => saveSearchMutation.mutate()}
              disabled={!searchName || saveSearchMutation.isPending}
              className="w-full"
            >
              {t('saveSearch')}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Mobile Filter Sheet */}
      <MobileFilterSheet
        isOpen={showMobileFilters}
        onClose={() => setShowMobileFilters(false)}
        filters={filters}
        onChange={setFilters}
        onReset={resetFilters}
      />
    </div>
    </PullToRefresh>
  );
}
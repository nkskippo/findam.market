import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Filter, Grid3X3, List } from 'lucide-react';
import { Button } from '@/components/ui/button';
import SearchBar from '@/components/ads/SearchBar';
import FilterPanel from '@/components/ads/FilterPanel';
import AdCard from '@/components/ads/AdCard';
import CompactAdCard from '@/components/ads/CompactAdCard';
import MobileFilterSheet from '@/components/ads/MobileFilterSheet';
import { AdCardSkeleton } from '@/components/ui/Skeleton';
import SEOHead from '@/components/seo/SEOHead';
import PullToRefresh from '@/components/mobile/PullToRefresh';
import { useLanguage } from '@/components/language/LanguageProvider';

export default function Buy() {
  const { t } = useLanguage();
  const location = useLocation();
  const queryClient = useQueryClient();
  const searchParams = new URLSearchParams(location.search);
  
  const [viewMode, setViewMode] = useState('grid');
  const [showFilters, setShowFilters] = useState(false);
  
  // Get filters from URL
  const filters = {
    subcategory: searchParams.get('subcategory') || '',
    city: searchParams.get('city') || '',
    min_price: searchParams.get('min_price') || '',
    max_price: searchParams.get('max_price') || '',
    keywords: searchParams.get('keywords') || '',
    is_deal: searchParams.get('is_deal') === 'true',
    sort: searchParams.get('sort') || '-created_date'
  };

  // Fetch ads for BUY category only
  const { data: ads = [], isLoading } = useQuery({
    queryKey: ['buy-ads', filters],
    queryFn: async () => {
      let query = { status: 'active', listing_type: 'sale' };
      
      // Exclude agriculture from buy
      const allAds = await base44.entities.Ad.filter(query, filters.sort, 500);
      let filtered = allAds.filter(ad => ad.category !== 'agriculture');
      
      // Apply filters
      if (filters.subcategory) {
        filtered = filtered.filter(ad => ad.subcategory === filters.subcategory);
      }
      if (filters.city) {
        filtered = filtered.filter(ad => ad.city === filters.city);
      }
      if (filters.min_price) {
        filtered = filtered.filter(ad => ad.price >= parseFloat(filters.min_price));
      }
      if (filters.max_price) {
        filtered = filtered.filter(ad => ad.price <= parseFloat(filters.max_price));
      }
      if (filters.keywords) {
        const kw = filters.keywords.toLowerCase();
        filtered = filtered.filter(ad => 
          ad.title?.toLowerCase().includes(kw) || 
          ad.description?.toLowerCase().includes(kw)
        );
      }
      if (filters.is_deal) {
        filtered = filtered.filter(ad => ad.is_deal === true);
      }
      
      return filtered;
    },
    staleTime: 2 * 60 * 1000
  });

  const handleRefresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ['buy-ads'] });
  };

  return (
    <PullToRefresh onRefresh={handleRefresh}>
      <div className="min-h-screen bg-slate-50">
        <SEOHead
          title="Buy & Sell in Cameroon - Electronics, Fashion, Furniture | FindAm"
          description="Browse products for sale in Cameroon. Shop electronics, fashion, furniture, cosmetics and more from trusted sellers in Douala, Yaoundé, Bamenda."
          keywords="buy sell Cameroon, products for sale, online shopping Cameroon, electronics, fashion, furniture"
          url={window.location.href}
        />

        {/* Header */}
        <div className="bg-white border-b sticky top-14 md:top-16 z-30">
          <div className="max-w-7xl mx-auto px-4 py-4">
            <h1 className="text-2xl font-bold text-slate-900 mb-4">🛍️ Buy Products</h1>
            <SearchBar variant="compact" sector="sale" />
            
            <div className="flex items-center justify-between mt-4">
              <p className="text-sm text-slate-600">
                {isLoading ? 'Loading...' : `${ads.length} ${t('adsFound')}`}
              </p>
              
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowFilters(true)}
                  className="md:hidden"
                >
                  <Filter className="w-4 h-4 mr-2" />
                  {t('filters')}
                </Button>
                
                <div className="hidden md:flex border rounded-lg">
                  <Button
                    variant={viewMode === 'grid' ? 'default' : 'ghost'}
                    size="sm"
                    onClick={() => setViewMode('grid')}
                  >
                    <Grid3X3 className="w-4 h-4" />
                  </Button>
                  <Button
                    variant={viewMode === 'list' ? 'default' : 'ghost'}
                    size="sm"
                    onClick={() => setViewMode('list')}
                  >
                    <List className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex gap-6">
            {/* Desktop Filters */}
            <aside className="hidden md:block w-64 flex-shrink-0">
              <FilterPanel listingType="sale" />
            </aside>

            {/* Results */}
            <main className="flex-1">
              {isLoading ? (
                <div className={viewMode === 'grid' ? 'grid grid-cols-2 md:grid-cols-3 gap-4' : 'space-y-4'}>
                  {[...Array(6)].map((_, i) => <AdCardSkeleton key={i} />)}
                </div>
              ) : ads.length === 0 ? (
                <div className="text-center py-16">
                  <p className="text-lg text-slate-600">{t('noAdsFound')}</p>
                  <p className="text-sm text-slate-500 mt-2">{t('tryAdjusting')}</p>
                </div>
              ) : (
                <div className={viewMode === 'grid' ? 'grid grid-cols-2 md:grid-cols-3 gap-4' : 'space-y-4'}>
                  {ads.map(ad => 
                    viewMode === 'grid' ? 
                      <AdCard key={ad.id} ad={ad} /> : 
                      <CompactAdCard key={ad.id} ad={ad} />
                  )}
                </div>
              )}
            </main>
          </div>
        </div>

        {/* Mobile Filter Sheet */}
        <MobileFilterSheet
          isOpen={showFilters}
          onClose={() => setShowFilters(false)}
          listingType="sale"
        />
      </div>
    </PullToRefresh>
  );
}
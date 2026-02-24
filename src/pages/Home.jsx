import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { useScrollMemory } from '@/components/hooks/useScrollMemory';
import { Plus, Store, Sparkles } from 'lucide-react';
import { AdCardSkeleton } from '@/components/ui/Skeleton';
import { Skeleton } from '@/components/ui/Skeleton';
import { CACHE_TIMES, getHomeFeedKey } from '@/components/utils/cacheConfig';
import { Button } from '@/components/ui/button';
import SearchBar from '@/components/ads/SearchBar';
import { useLanguage } from '@/components/language/LanguageProvider';
import SEOHead from '@/components/seo/SEOHead';
import SafetyBanner from '@/components/safety/SafetyBanner';
import PullToRefresh from '@/components/mobile/PullToRefresh';
import InternalLinks from '@/components/seo/InternalLinks';
import { useQueryClient } from '@tanstack/react-query';
import { useUserLocation, sortAdsByProximity } from '@/components/location/LocationDetector';
import LocationSelector from '@/components/location/LocationSelector';
import HorizontalSection from '@/components/home/HorizontalSection';
import PropertyCard from '@/components/home/PropertyCard';
import JobCard from '@/components/home/JobCard';
import VendorCard from '@/components/home/VendorCard';
import CompactAdCard from '@/components/ads/CompactAdCard';
import ProductCard from '@/components/home/ProductCard';
import AdCard from '@/components/ads/AdCard';
import HomeInstallBanner from '@/components/pwa/HomeInstallBanner';
import TopShopsCarousel from '@/components/home/TopShopsCarousel';
import SubcategorySection from '@/components/home/SubcategorySection';
import { fetchCategories, getMainCategories, getSubcategories } from '@/components/utils/categoryHelper';
import LazySection from '@/components/optimization/LazySection';
import HotDealsSection from '@/components/coupons/HotDealsSection';

const mainCategories = [
  { id: 'sale', label: '🛍️ BUY', type: 'sale' },
  { id: 'rent', label: '🏠 RENT', type: 'rent' },
  { id: 'service', label: '🧰 SERVICES', type: 'service' },
  { id: 'job', label: '💼 JOBS', type: 'job' },
  { id: 'kids', label: '👨‍👩‍👧 KIDS', type: 'kids' },
  { id: 'agriculture', label: '🌾 FARM', type: 'agriculture' }
];

// Helper to format price safely
const formatPrice = (price) => {
  if (!price || price === 0) return 'Contact for price';
  return new Intl.NumberFormat('fr-CM', {
    style: 'decimal',
    maximumFractionDigits: 0
  }).format(price) + ' CFA';
};

export default function Home() {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [activeCategory, setActiveCategory] = useState('sale');
  const { location, isDetecting, setManualLocation, detectLocation } = useUserLocation();
  const scrollRef = useScrollMemory('Home');

  // Fetch all categories
  const { data: allCategories = [] } = useQuery({
    queryKey: ['all-categories'],
    queryFn: () => fetchCategories(true),
    staleTime: 60 * 60 * 1000
  });

  useEffect(() => {
    const loadUser = async () => {
      try {
        const currentUser = await base44.auth.me();
        setUser(currentUser);
      } catch (e) {
        setUser(null);
      }
    };
    loadUser();
  }, []);

  // Fetch ads based on active category (cached per sector + city) - Optimized for performance
   const { data: categoryAds = [], isLoading, error } = useQuery({
     queryKey: getHomeFeedKey(activeCategory, location?.city),
     queryFn: async () => {
       const startTime = Date.now();
       try {
         // For agriculture, filter by category='agriculture' ONLY
         // For other categories, exclude agriculture posts completely
         let ads;
         if (activeCategory === 'agriculture') {
           ads = await base44.entities.Ad.filter({ 
             status: 'active', 
             category: 'agriculture' 
           }, '-created_date', 80);
         } else {
           // Get all active ads for this listing_type, then filter out agriculture
           const allAds = await base44.entities.Ad.filter({ 
             status: 'active', 
             listing_type: activeCategory 
           }, '-created_date', 80);
           ads = allAds.filter(ad => ad.category !== 'agriculture');
         }
         
         const fetchTime = Date.now() - startTime;
         console.log(`[Home] ✅ Fetched ${ads.length} ads in ${fetchTime}ms`);

         return location ? sortAdsByProximity(ads, location) : ads;
       } catch (err) {
         console.error('[Home] ❌ Fetch failed:', err);
         return [];
       }
     },
     ...CACHE_TIMES.HOME_FEED,
     retry: 2,
     retryDelay: 500
   });

  // Nearby ads from active category - LIMITED TO 8 FOR SPEED
  const nearbyAds = location?.city 
    ? categoryAds.filter(ad => ad.city === location.city).slice(0, 8)
    : [];

  // Deals from active category - LIMITED TO 10 FOR SPEED
  const today = new Date().toISOString();
  const dealAds = categoryAds.filter(ad => 
    ad.is_deal === true && 
    (!ad.deal_end_date || ad.deal_end_date >= today)
  ).slice(0, 10);

  // Helper function to filter by category slug - Maps slug to category_id, then filters ads
  const filterByCategory = (slug) => {
    const category = allCategories.find(c => c.slug === slug && !c.parent_id);
    if (!category?.id) {
      // Silently return empty array - no warning spam
      return [];
    }
    const filtered = categoryAds.filter(ad => ad.category_id === category.id);
    return filtered;
  };

  // Category-specific sections - LIMITED TO 8 FOR SPEED
  const electronicsAds = activeCategory === 'sale' 
    ? filterByCategory('electronics').slice(0, 8)
    : [];

  const fashionAds = activeCategory === 'sale'
    ? filterByCategory('fashion').slice(0, 8)
    : [];

  const furnitureAds = activeCategory === 'sale'
    ? filterByCategory('furniture').slice(0, 8)
    : [];

  const homeLivingAds = activeCategory === 'sale'
    ? filterByCategory('home_living').slice(0, 12)
    : [];

  const cosmeticsAds = activeCategory === 'sale'
    ? filterByCategory('beauty_cosmetics').slice(0, 8)
    : [];

  const propertyAds = activeCategory === 'rent'
    ? filterByCategory('real_estate').slice(0, 8)
    : [];

  const vehicleAds = (activeCategory === 'sale' || activeCategory === 'rent')
    ? filterByCategory('vehicles').slice(0, 8)
    : [];
  
  const jobAds = activeCategory === 'job'
    ? categoryAds.slice(0, 8)
    : [];
  
  const servicesAds = activeCategory === 'service'
    ? categoryAds.slice(0, 8)
    : [];
  
  const kidsAds = activeCategory === 'kids'
    ? categoryAds.slice(0, 8)
    : [];
  
  const agricultureAds = activeCategory === 'agriculture'
    ? categoryAds.filter(ad => ad.category === 'agriculture').slice(0, 10)
    : [];



  const handleRefresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ['home-feed'] });
  };

  const handleCategoryChange = (categoryId) => {
    setActiveCategory(categoryId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Featured subcategories by listing type
  const featuredSubcategories = {
    sale: ['phones', 'laptops', 'womens_clothes', 'womens_shoes', 'fresh_produce'],
    rent: ['apartments', 'houses_rent'],
    service: ['phone_repair', 'makeup_artist'],
    job: [],
    kids: [],
    agriculture: []
  };

  // Get featured subs for current category
  // CRITICAL: Category.type uses 'buy', not 'sale'
  const categoryTypeMap = {
    'sale': 'buy',
    'service': 'services',
    'job': 'jobs',
    'rent': 'real_estate',
    'kids': 'kids',
    'agriculture': 'agriculture'
  };
  
  const currentFeaturedSubs = featuredSubcategories[activeCategory] || [];
  const categoryType = categoryTypeMap[activeCategory] || activeCategory;
  const mainCat = getMainCategories(allCategories, categoryType).find(c => c.type === categoryType);
  
  const selectedSubcategories = currentFeaturedSubs
    .map(slug => allCategories.find(c => c.slug === slug && c.parent_id === mainCat?.id))
    .filter(Boolean);

  // Debug: Log subcategory info
  useEffect(() => {
    if (selectedSubcategories.length === 0 && currentFeaturedSubs.length > 0) {
      console.warn('[Home] ⚠️ Subcategories configured but not found in database:', {
        activeCategory,
        featuredSlugs: currentFeaturedSubs,
        mainCategoryId: mainCat?.id,
        mainCategoryName: mainCat?.name,
        availableCategories: allCategories.filter(c => c.parent_id === mainCat?.id).map(c => ({ id: c.id, slug: c.slug, name: c.name }))
      });
    } else if (selectedSubcategories.length > 0) {
      console.log('[Home] ✓ Found subcategories:', selectedSubcategories.map(s => ({ id: s.id, name: s.name, slug: s.slug })));
    }
  }, [selectedSubcategories, currentFeaturedSubs, activeCategory, mainCat, allCategories]);

  return (
    <PullToRefresh onRefresh={handleRefresh}>
    <div className="bg-slate-50 dark:bg-slate-900">
      {/* DEBUG: Confirm component mounted */}
      <div className="hidden">Subcategory sections mounted ✅</div>
      {/* PWA Install Banner */}
      <HomeInstallBanner />

      <SEOHead
        title="FindAm - Buy, Sell & Find Anything in Cameroon | Free Online Marketplace"
        description="FindAm is Cameroon's #1 online marketplace. Buy & sell houses, find jobs, hire services, shop cosmetics, vehicles & more in Douala, Yaoundé, Bamenda. Free ads!"
        keywords="buy sell Cameroon, online marketplace Cameroon, houses for rent Cameroon, jobs in Cameroon, Douala marketplace, Yaoundé classifieds"
        url={window.location.origin}
        type="website"
      />

      {/* Hero */}
      <section className="bg-gradient-to-r from-emerald-600 to-teal-500 py-3 md:py-12 text-center">
        <div className="max-w-7xl mx-auto px-4 md:px-6">
          {/* Location Selector */}
          <div className="flex justify-center mb-3 md:mb-6">
            <LocationSelector 
              location={location} 
              onLocationChange={setManualLocation}
              onDetectLocation={detectLocation}
            />
          </div>
          
          {/* Hero Content - Centered Container */}
          <div className="max-w-4xl mx-auto">
            <h1 className="text-2xl md:text-5xl font-bold text-white mb-2 md:mb-4 leading-tight">
              Cameroon's Marketplace. Simplified.
            </h1>
            <p className="text-sm md:text-xl text-emerald-50 mb-4 md:mb-8">
              Post products, browse shops, and contact sellers directly on WhatsApp.
            </p>
            
            {/* Action Buttons - Centered */}
            <div className="flex flex-wrap items-center justify-center gap-2 md:gap-4 mb-3 md:mb-6">
              <Link to={createPageUrl('Browse')}>
                <Button size="sm" className="md:size-lg bg-white text-emerald-700 hover:bg-emerald-50 font-semibold rounded-full text-xs md:text-base">
                  Browse Listings
                </Button>
              </Link>
              <Link to={createPageUrl('PostAd')}>
                <Button size="sm" className="md:size-lg bg-emerald-500 hover:bg-emerald-600 text-white font-semibold rounded-full text-xs md:text-base">
                  <Plus className="w-4 h-4 md:w-5 md:h-5 mr-1 md:mr-2" />
                  Post an Item
                </Button>
              </Link>
              <Link to={createPageUrl('ShopsDirectory')}>
                <Button size="sm" variant="outline" className="md:size-lg bg-transparent border-2 border-white text-white hover:bg-white/10 font-semibold rounded-full text-xs md:text-base">
                  <Store className="w-4 h-4 md:w-5 md:h-5 mr-1 md:mr-2" />
                  Explore Shops
                </Button>
              </Link>
            </div>
          </div>
          
          {location && !isDetecting && (
            <p className="text-emerald-50 text-xs mb-2 md:mb-4">
              📍 {t('showingNear')} {location.city}, {location.region}
            </p>
          )}
          
          {/* Search Bar - Centered */}
          <div className="max-w-2xl mx-auto">
            <SearchBar variant="compact" sector={activeCategory} />
          </div>
        </div>
      </section>

      {/* Main Category Buttons */}
      <section className="sticky top-14 md:top-16 z-40 bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex gap-2 overflow-x-auto py-3 scrollbar-hide">
            {mainCategories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => handleCategoryChange(cat.type)}
                className={`px-4 py-2 rounded-full whitespace-nowrap font-medium text-sm transition-all ${
                  activeCategory === cat.type
                    ? 'bg-emerald-600 text-white shadow-md'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Top Shops Carousel */}
      <TopShopsCarousel user={user} />

      <div className="max-w-7xl mx-auto px-4 py-6 space-y-12">

        {isLoading ? (
          <div className="space-y-8">
            <div className="space-y-4">
              <Skeleton className="h-6 w-32" />
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[...Array(8)].map((_, i) => <AdCardSkeleton key={i} />)}
              </div>
            </div>
          </div>
        ) : categoryAds.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-lg md:text-xl text-slate-600 mb-6">No listings yet in this category</p>
            <Link to={createPageUrl('PostAd')}>
              <Button className="bg-emerald-600 hover:bg-emerald-700">
                <Plus className="w-4 h-4 mr-2" />
                Post First Item
              </Button>
            </Link>
          </div>
        ) : (
          <>
            {/* New Today in City */}
            {location?.city && (() => {
              const today = new Date();
              const todayStr = today.toISOString().split('T')[0]; // YYYY-MM-DD
              
              const newToday = categoryAds.filter(ad => {
                const adDateStr = new Date(ad.created_date).toISOString().split('T')[0];
                return ad.city === location.city && adDateStr === todayStr;
              });
              
              return newToday.length > 0 && (
                <HorizontalSection
                  title={`✨ New Today in ${location.city}`}
                  subtitle="Fresh listings from your city"
                  viewAllLink={`${createPageUrl('Listings')}?city=${location.city}&listing_type=${activeCategory}&sort=latest`}
                  bgColor="bg-gradient-to-br from-blue-50 to-indigo-50"
                >
                  {newToday.slice(0, 8).map((ad) => (
                    activeCategory === 'job' ? <JobCard key={ad.id} ad={ad} /> :
                    activeCategory === 'rent' ? <PropertyCard key={ad.id} ad={ad} /> :
                    <ProductCard key={ad.id} ad={ad} />
                  ))}
                </HorizontalSection>
              );
            })()}

            {/* Coupon Hot Deals Section */}
            {activeCategory === 'sale' && <HotDealsSection />}

            {/* Hot Deals - First Priority */}
            {dealAds.length > 0 && (
              <HorizontalSection
                title="🔥 Hot Deals"
                subtitle="Limited time offers"
                viewAllLink={`${createPageUrl('Listings')}?is_deal=true&listing_type=${activeCategory}&sort=latest`}
                bgColor="bg-gradient-to-br from-red-50 to-orange-50"
              >
                {dealAds.map((ad) => (
                  activeCategory === 'job' ? <JobCard key={ad.id} ad={ad} /> :
                  activeCategory === 'rent' ? <PropertyCard key={ad.id} ad={ad} /> :
                  <ProductCard key={ad.id} ad={ad} />
                ))}
              </HorizontalSection>
            )}

            {/* Latest Listings - LIMITED TO 8 FOR SPEED */}
            {categoryAds.length > 0 ? (
              <HorizontalSection
                title="✨ Latest Listings"
                subtitle="Just posted"
                viewAllLink={`${createPageUrl('Listings')}?listing_type=${activeCategory}&sort=latest`}
              >
                {categoryAds.slice(0, 8).map((ad) => (
                  activeCategory === 'job' ? <JobCard key={ad.id} ad={ad} /> :
                  activeCategory === 'rent' ? <PropertyCard key={ad.id} ad={ad} /> :
                  <ProductCard key={ad.id} ad={ad} />
                ))}
              </HorizontalSection>
            ) : !isLoadingAds && (
              <div className="text-center py-12 px-4">
                <div className="text-6xl mb-4">📭</div>
                <h3 className="text-xl font-semibold text-slate-800 mb-2">No listings yet</h3>
                <p className="text-slate-500 mb-6">Be the first to post in this category!</p>
                <Link to={createPageUrl('PostAd')}>
                  <Button className="bg-emerald-600 hover:bg-emerald-700">
                    <Plus className="w-4 h-4 mr-2" />
                    Post Free Ad
                  </Button>
                </Link>
              </div>
            )}

            {/* Nearby Posts */}
            {nearbyAds.length > 0 && (
              <HorizontalSection
                title={t('nearYou')}
                subtitle={`${nearbyAds.length} listings in ${location?.city}`}
                icon="📍"
                viewAllLink={`${createPageUrl('Listings')}?listing_type=${activeCategory}`}
                viewAllText={t('seeAll')}
              >
                {nearbyAds.map((ad) => (
                  activeCategory === 'job' ? <JobCard key={ad.id} ad={ad} /> :
                  activeCategory === 'rent' ? <PropertyCard key={ad.id} ad={ad} /> :
                  <ProductCard key={ad.id} ad={ad} />
                ))}
              </HorizontalSection>
            )}

            {/* Trending This Week */}
            {(() => {
              const sevenDaysAgo = new Date();
              sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
              
              const trending = categoryAds
                .filter(ad => 
                  ad.status === 'active' && 
                  new Date(ad.created_date) >= sevenDaysAgo
                )
                .sort((a, b) => (b.whatsapp_clicks || 0) - (a.whatsapp_clicks || 0))
                .slice(0, 8);
              
              return trending.length > 0 && (
                <HorizontalSection
                  title="📈 Trending This Week"
                  subtitle="Most contacted by buyers"
                  viewAllLink={`${createPageUrl('Listings')}?listing_type=${activeCategory}&sort=popular`}
                  bgColor="bg-gradient-to-br from-purple-50 to-pink-50"
                >
                  {trending.map((ad) => (
                    activeCategory === 'job' ? <JobCard key={ad.id} ad={ad} /> :
                    activeCategory === 'rent' ? <PropertyCard key={ad.id} ad={ad} /> :
                    <ProductCard key={ad.id} ad={ad} />
                  ))}
                </HorizontalSection>
              );
            })()}</>
        )}

        {/* Subcategory Sections - DISABLED - showing "no posts" errors */}

        {/* Category-Specific Sections */}
         {activeCategory === 'sale' && (
           <>
             {electronicsAds.length > 0 && (() => {
               const electronicsCat = allCategories.find(c => c.slug === 'electronics' && !c.parent_id);
               return (
                 <LazySection>
                   <HorizontalSection
                     title="📱 Electronics"
                     subtitle="Phones, laptops, and gadgets"
                     viewAllLink={`${createPageUrl('Listings')}?listing_type=sale${electronicsCat ? `&category_id=${electronicsCat.id}` : ''}&sort=latest`}
                   >
                     {electronicsAds.map((ad) => <ProductCard key={ad.id} ad={ad} />)}
                   </HorizontalSection>
                 </LazySection>
               );
             })()}

            {cosmeticsAds.length > 0 && (() => {
               const cosmeticsCat = allCategories.find(c => c.slug === 'beauty_cosmetics' && !c.parent_id);
               return (
                 <LazySection>
                   <HorizontalSection
                     title="💄 Beauty & Cosmetics"
                     subtitle="Beauty, skincare, and cosmetics"
                     viewAllLink={`${createPageUrl('Listings')}?listing_type=sale${cosmeticsCat ? `&category_id=${cosmeticsCat.id}` : ''}&sort=latest`}
                   >
                     {cosmeticsAds.map((ad) => <ProductCard key={ad.id} ad={ad} />)}
                   </HorizontalSection>
                 </LazySection>
               );
             })()}

            {fashionAds.length > 0 && (() => {
               const fashionCat = allCategories.find(c => c.slug === 'fashion' && !c.parent_id);
               return (
                 <LazySection>
                   <HorizontalSection
                     title="👗 Fashion"
                     subtitle="Clothing, shoes, and accessories"
                     viewAllLink={`${createPageUrl('Listings')}?listing_type=sale${fashionCat ? `&category_id=${fashionCat.id}` : ''}&sort=latest`}
                   >
                     {fashionAds.map((ad) => <ProductCard key={ad.id} ad={ad} />)}
                   </HorizontalSection>
                 </LazySection>
               );
             })()}

            {/* Open Shop CTA - Only in BUY category */}
            <section className="relative overflow-hidden bg-gradient-to-br from-violet-600 via-purple-600 to-indigo-700 rounded-2xl p-8 md:p-10">
              <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2" />
              <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/10 rounded-full translate-y-1/2 -translate-x-1/2" />

              <div className="relative z-20 text-center">
                <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-sm rounded-full px-4 py-2 mb-6">
                  <Sparkles className="w-4 h-4 text-yellow-300" />
                  <span className="text-xs md:text-sm font-medium text-white">New Feature</span>
                </div>

                <h2 className="text-2xl md:text-3xl font-bold text-white mb-4">
                  Open Your Own Shop & Build Your Brand! 🚀
                </h2>

                <p className="text-purple-100 text-base mb-8 max-w-2xl mx-auto">
                  Create your personalized storefront, showcase all your products in one place, 
                  and let customers find you easily. It's free!
                </p>

                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                  <Link to={createPageUrl('EditProfile')}>
                    <Button size="lg" className="bg-white text-purple-700 hover:bg-purple-50 rounded-full shadow-lg">
                      <Store className="w-5 h-5 mr-2" />
                      Open My Shop
                    </Button>
                  </Link>
                  <Link to={createPageUrl('ShopsDirectory')}>
                    <Button size="lg" variant="outline" className="border-2 border-white bg-white/10 text-white hover:bg-white hover:text-purple-700 rounded-full">
                      Browse Shops
                    </Button>
                  </Link>
                </div>
              </div>
            </section>

            {furnitureAds.length > 0 && (() => {
                const furnitureCat = allCategories.find(c => c.slug === 'furniture' && !c.parent_id);
                return (
                  <LazySection>
                    <HorizontalSection
                      title="🛋️ Furniture"
                      subtitle="Home and office furniture"
                      viewAllLink={`${createPageUrl('Listings')}?listing_type=sale${furnitureCat ? `&category_id=${furnitureCat.id}` : ''}&sort=latest`}
                    >
                      {furnitureAds.map((ad) => <ProductCard key={ad.id} ad={ad} />)}
                    </HorizontalSection>
                  </LazySection>
                );
              })()}

            {homeLivingAds.length > 0 && (() => {
               // Find the home_living category ID from allCategories
               const homeLivingCat = allCategories.find(c => c.slug === 'home_living' && !c.parent_id);
               return (
                 <LazySection>
                   <HorizontalSection
                     title="🏠 Home & Living"
                     subtitle="Kitchen appliances and home decor"
                     viewAllLink={`${createPageUrl('Listings')}?listing_type=sale${homeLivingCat ? `&category_id=${homeLivingCat.id}` : ''}&sort=latest`}
                   >
                     {homeLivingAds.map((ad) => <ProductCard key={ad.id} ad={ad} />)}
                   </HorizontalSection>
                 </LazySection>
               );
             })()}

            {vehicleAds.length > 0 && (() => {
               const vehicleCat = allCategories.find(c => c.slug === 'vehicles' && !c.parent_id);
               return (
                 <LazySection>
                   <HorizontalSection
                     title="🚗 Vehicles"
                     subtitle="Cars, motorcycles, and more"
                     viewAllLink={`${createPageUrl('Listings')}?listing_type=sale${vehicleCat ? `&category_id=${vehicleCat.id}` : ''}&sort=latest`}
                   >
                     {vehicleAds.map((ad) => <ProductCard key={ad.id} ad={ad} />)}
                   </HorizontalSection>
                 </LazySection>
               );
             })()}
          </>
        )}

        {activeCategory === 'rent' && propertyAds.length > 0 && (
          <LazySection>
            <HorizontalSection
              title="🏠 Houses & Property"
              subtitle="Find your dream home"
              viewAllLink={`${createPageUrl('Listings')}?category=real_estate&listing_type=rent&sort=latest`}
            >
              {propertyAds.map((ad) => <PropertyCard key={ad.id} ad={ad} />)}
            </HorizontalSection>
          </LazySection>
        )}

        {activeCategory === 'job' && jobAds.length > 0 && (
          <LazySection>
            <HorizontalSection
              title="💼 Latest Jobs"
              subtitle="Career opportunities near you"
              viewAllLink={`${createPageUrl('Listings')}?listing_type=job&sort=latest`}
            >
              {jobAds.map((ad) => <JobCard key={ad.id} ad={ad} />)}
            </HorizontalSection>
          </LazySection>
        )}

        {activeCategory === 'service' && servicesAds.length > 0 && (
          <LazySection>
            <HorizontalSection
              title="🧑‍🔧 Professional Services"
              subtitle="Hire skilled professionals"
              viewAllLink={`${createPageUrl('Listings')}?listing_type=service&sort=latest`}
            >
              {servicesAds.map((ad) => <ProductCard key={ad.id} ad={ad} />)}
            </HorizontalSection>
          </LazySection>
        )}

        {activeCategory === 'kids' && kidsAds.length > 0 && (
          <LazySection>
            <HorizontalSection
              title="👨‍👩‍👧 Kids & Family"
              subtitle="Everything for children and families"
              viewAllLink={`${createPageUrl('Listings')}?listing_type=kids&sort=latest`}
            >
              {kidsAds.map((ad) => <ProductCard key={ad.id} ad={ad} />)}
            </HorizontalSection>
          </LazySection>
        )}

        {activeCategory === 'agriculture' && (
          <LazySection>
            <>
              {/* Agriculture Subcategory Filters */}
              <div className="bg-white rounded-2xl border border-slate-200 p-4 mb-6">
                <h3 className="text-sm font-semibold text-slate-700 mb-3">Browse by Type</h3>
                <div className="flex flex-wrap gap-2">
                  {['All', 'Livestock', 'Eggs (Bulk & Retail)', 'Fish Farming', 'Crops & Produce', 'Farm Inputs', 'Farm Equipment', 'Farm Services'].map((subcat) => (
                    <Link
                      key={subcat}
                      to={createPageUrl('Listings') + `?category=agriculture${subcat !== 'All' ? `&subcategory=${subcat}` : ''}`}
                      className="px-4 py-2 rounded-full text-sm font-medium bg-green-50 text-green-700 hover:bg-green-100 transition-colors"
                    >
                      {subcat}
                    </Link>
                  ))}
                </div>
              </div>

              {/* Latest Agriculture Listings */}
              {agricultureAds.length > 0 ? (
                <HorizontalSection
                  title="🌾 Latest Listings"
                  subtitle="Fresh from the farm"
                  viewAllLink={`${createPageUrl('Listings')}?category=agriculture&sort=latest`}
                  bgColor="bg-gradient-to-br from-green-50 to-lime-50"
                >
                  {agricultureAds.map((ad) => <ProductCard key={ad.id} ad={ad} />)}
                </HorizontalSection>
              ) : (
                <div className="text-center py-16 bg-green-50 rounded-2xl">
                  <p className="text-lg text-slate-600 mb-6">No agriculture listings yet</p>
                  <Link to={createPageUrl('PostAd')}>
                    <Button className="bg-green-600 hover:bg-green-700">
                      <Plus className="w-4 h-4 mr-2" />
                      Post Agriculture Item
                    </Button>
                  </Link>
                </div>
              )}
            </>
          </LazySection>
        )}

        {/* SEO Internal Links */}
        <InternalLinks />

        {/* Post Ad CTA */}
        <section className="bg-gradient-to-r from-emerald-600 to-teal-500 rounded-2xl p-8 md:p-10 text-center text-white">
          <h2 className="text-xl md:text-2xl font-bold mb-4">
            {t('postYourAd')}
          </h2>
          <p className="text-emerald-100 text-base mb-6">
            Reach thousands of buyers on WhatsApp
          </p>
          <Link to={createPageUrl('PostAd')}>
            <Button size="lg" className="bg-white text-emerald-600 hover:bg-emerald-50 rounded-full">
              <Plus className="w-5 h-5 mr-2" />
              {t('postAd')}
            </Button>
          </Link>
        </section>
      </div>
    </div>
    </PullToRefresh>
  );
}
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { createPageUrl } from '@/utils';
import { fetchCategories, getMainCategories, getSubcategories } from '@/components/utils/categoryHelper';
import { getDirectCategories, KIDS_FAMILY_CATEGORIES, REAL_ESTATE_CATEGORIES } from '@/components/utils/listingCategoryOptions';

import SearchBar from '@/components/ads/SearchBar';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { ChevronRight, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import SEOHead from '@/components/seo/SEOHead';
import { useLanguage } from '@/components/language/LanguageProvider';
import GridCategoryScroll from '@/components/browse/GridCategoryScroll';

// Category display mode configuration
const CATEGORY_MODE = {
  buy: 'subcategories',
  services: 'subcategories',
  real_estate: 'subcategories',
  kids: 'subcategories'
};

// CRITICAL: Category.type → Ad.listing_type mapping
// Category table uses: buy, services, jobs, real_estate, kids
// Ad table uses: sale, service, job, rent, kids
const CATEGORY_TO_LISTING_TYPE_MAP = {
  'buy': 'sale',
  'services': 'service',
  'jobs': 'job',
  'real_estate': 'rent',
  'kids': 'kids'
};

// Tab definitions with mapping to category types
// NOTE: 'type' is the category type from Category table (buy/services/jobs/real_estate/kids)
// 'listingType' is the ad field (sale/service/job/rent/kids)
const TABS = [
  { key: 'buy', label: '🛍️ Buy & Sell', categoryType: 'buy', listingType: 'sale' },
  { key: 'rent', label: '🏠 Real Estate', categoryType: 'real_estate', listingType: 'rent' },
  { key: 'services', label: '🧰 Services', categoryType: 'services', listingType: 'service' },
  { key: 'kids', label: '👨‍👩‍👧 Kids & Family', categoryType: 'kids', listingType: 'kids' }
];

export default function Browse() {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState('buy');

  const { data: allCategories = [], isLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: () => fetchCategories(),
    staleTime: 24 * 60 * 60 * 1000, // 24 hours
    cacheTime: 48 * 60 * 60 * 1000
  });

  const handleSearch = ({ keyword, city }) => {
    const params = new URLSearchParams();
    if (keyword) params.set('q', keyword);
    if (city) params.set('city', city);
    navigate(createPageUrl('Listings') + '?' + params.toString());
  };

  const handleSubcategoryClick = (subcategory) => {
    const params = new URLSearchParams();
    
    // Get current tab info to find correct listing_type and category type
    const currentTab = TABS.find(t => t.key === activeTab);
    const listingType = currentTab?.listingType || 'sale';
    const categoryType = currentTab?.categoryType || 'buy';
    
    // CRITICAL: Direct category mode is determined ONLY by categoryType, not by UUID/slug format
    const isDirectCategoryMode = categoryType === 'real_estate' || categoryType === 'kids';
    
    console.log('[Browse] 🔍 CATEGORY CLICKED:', {
      tab: activeTab,
      categoryType: categoryType,
      listingType: listingType,
      isDirectCategoryMode: isDirectCategoryMode,
      subcategoryId: subcategory.id,
      subcategoryName: subcategory.name,
      subcategorySlug: subcategory.slug,
      parentId: subcategory.parentId || subcategory.parent_id
    });
    
    // ALWAYS set listing_type (most important filter)
    params.set('listing_type', listingType);
    
    if (isDirectCategoryMode) {
      // DIRECT CATEGORY MODE (rent/kids): use direct_category slug only
      params.set('direct_category', subcategory.slug || subcategory.id);
      
      console.log('[Browse] ✅ DIRECT CATEGORY QUERY:', {
        listing_type: listingType,
        direct_category: subcategory.slug || subcategory.id
      });
    } else {
      // DB CATEGORY MODE (buy/services/jobs): use category_id + optional subcategory_id
      // Check if this item has a parent (is a subcategory)
      const parentId = subcategory.parentId || subcategory.parent_id;
      
      if (parentId) {
        // Clicked a subcategory: use parent as category_id, this as subcategory_id
        params.set('category_id', parentId);
        params.set('subcategory_id', subcategory.id);
        
        console.log('[Browse] ✅ DB QUERY (SUBCATEGORY):', {
          listing_type: listingType,
          category_id: parentId,
          subcategory_id: subcategory.id
        });
      } else {
        // Clicked a main category: use this as category_id, no subcategory_id
        params.set('category_id', subcategory.id);
        
        console.log('[Browse] ✅ DB QUERY (MAIN):', {
          listing_type: listingType,
          category_id: subcategory.id
        });
      }
    }
    
    const url = createPageUrl('Listings') + '?' + params.toString();
    console.log('[Browse] 🚀 Navigating to:', url);
    
    // Instant navigation without scroll delay
    navigate(url);
    
    // Scroll after navigation
    setTimeout(() => window.scrollTo({ top: 0, behavior: 'instant' }), 0);
  };

  const handleSeeAll = (type) => {
    const params = new URLSearchParams();
    const mainCat = getMainCategories(allCategories, type)[0];
    if (mainCat) params.set('category_id', mainCat.id);
    navigate(createPageUrl('Listings') + '?' + params.toString());
  };

  const getAllSubcategories = (type) => {
    const mainCategories = getMainCategories(allCategories, type);
    const allSubs = [];
    
    mainCategories.forEach(mainCat => {
      const subs = getSubcategories(allCategories, mainCat.id);
      allSubs.push(...subs);
    });
    
    // Fallback to direct categories if no DB subcategories found
    if (allSubs.length === 0 && (type === 'kids' || type === 'real_estate')) {
      console.log('[Browse] No DB subcategories found for', type, '- using direct categories');
      const rawDirect = getDirectCategories(type) || [];
      let directCategories =
        rawDirect.length > 0
          ? rawDirect
          : type === 'kids'
            ? KIDS_FAMILY_CATEGORIES
            : type === 'real_estate'
              ? REAL_ESTATE_CATEGORIES
              : [];
      
      // Normalize fields: ensure slug exists
      directCategories = directCategories.map(c => ({ 
        ...c, 
        slug: c.slug || c.id,
        id: c.slug || c.id  // Use slug as ID for navigation
      }));
      console.log('[Browse] Using fallback directCategories for', type, ':', directCategories);
      return directCategories;
    }
    
    return allSubs.sort((a, b) => (a.order || 0) - (b.order || 0));
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <SEOHead
        title="Browse Categories - FindAm Marketplace"
        description="Shop by category in Cameroon. Find phones, laptops, services, jobs, real estate, and more."
        keywords="browse, categories, shop, Cameroon, marketplace"
      />

      {/* Search Bar */}
      <div className="mb-6">
        <SearchBar variant="compact" onSearch={handleSearch} />
      </div>

      {/* Category Tabs */}
      <Tabs 
        value={activeTab} 
        onValueChange={(newTab) => {
          console.log('[Browse] TAB SWITCHED FROM', activeTab, 'TO', newTab);
          setActiveTab(newTab);
        }} 
        className="w-full"
      >
        <TabsList className="grid w-full grid-cols-3 md:grid-cols-5 mb-6 h-auto">
          {TABS.map(tab => (
            <TabsTrigger
              key={tab.key}
              value={tab.key}
              className="text-xs md:text-sm py-2 px-1 md:px-3 whitespace-normal h-auto min-h-[40px]"
            >
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>

        {TABS.map(tab => {
          const allSubs = getAllSubcategories(tab.categoryType);
          
          return (
            <TabsContent key={tab.key} value={tab.key} className="mt-0">
              {/* Section Header */}
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100">
                  Shop by category
                </h2>
              </div>

              {/* All categories now use subcategories from DB */}
              <GridCategoryScroll
                subcategories={allSubs}
                onCategoryClick={handleSubcategoryClick}
              />
            </TabsContent>
          );
        })}
      </Tabs>
    </div>
  );
}
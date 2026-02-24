import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Store, Search, ShieldCheck, Grid, MapPin } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const categoryLabels = {
  beauty_cosmetics: '💄 Beauty & Cosmetics',
  beauty_fragrance: '💄 Beauty & Cosmetics', // Legacy support
  electronics: '📱 Electronics',
  fashion: '👗 Fashion',
  furniture: '🛋️ Furniture',
  home_living: '🏠 Home & Living'
};

export default function ShopsDirectory() {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  // Get all users who have ads in shop categories
  const { data: allAds = [], isLoading: adsLoading, error: adsError } = useQuery({
    queryKey: ['all-shop-ads'],
    queryFn: async () => {
      console.log('Fetching ads for shops...');
      const ads = await base44.entities.Ad.filter({ 
        status: 'active',
        listing_type: 'sale'
      }, '-created_date', 1000);
      console.log('Fetched ads:', ads.length);
      return ads;
    },
    retry: 3,
    retryDelay: 1000
  });

  // Get unique SELLERS only (sale listings) with product listings
  const shopSellers = React.useMemo(() => {
    console.log('Processing shop sellers from', allAds.length, 'ads');
    const shopCategories = ['beauty_cosmetics', 'beauty_fragrance', 'electronics', 'fashion', 'furniture', 'home_living'];
    const sellerMap = new Map();
    
    allAds.forEach(ad => {
      // Only sale listings (already filtered in query)
      if (ad.listing_type !== 'sale') return;
      
      // Normalize legacy category
      const normalizedCategory = ad.category === 'beauty_fragrance' ? 'beauty_cosmetics' : ad.category;
      
      if (!ad.seller_id || !shopCategories.includes(ad.category)) return;
      
      if (!sellerMap.has(ad.seller_id)) {
        sellerMap.set(ad.seller_id, {
          id: ad.seller_id,
          name: ad.seller_name,
          categories: new Set([normalizedCategory]),
          adCount: 1,
          image: ad.media?.[0]?.url || ad.images?.[0]
        });
      } else {
        const seller = sellerMap.get(ad.seller_id);
        seller.categories.add(normalizedCategory);
        seller.adCount++;
        if (!seller.image && (ad.media?.[0]?.url || ad.images?.[0])) {
          seller.image = ad.media?.[0]?.url || ad.images?.[0];
        }
      }
    });

    const sellers = Array.from(sellerMap.values());
    console.log('Found', sellers.length, 'sellers with shop products');
    return sellers;
  }, [allAds]);

  // Get seller details - show all sellers with active ads
  const { data: sellers = [], isLoading: sellersLoading, error: sellersError } = useQuery({
    queryKey: ['shop-sellers', shopSellers.map(s => s.id)],
    queryFn: async () => {
      const sellerIds = shopSellers.map(s => s.id);
      console.log('Fetching user details for', sellerIds.length, 'sellers');
      if (sellerIds.length === 0) return [];
      
      try {
        const users = await base44.entities.User.list();
        console.log('Fetched', users.length, 'users');
        const sellersData = users.filter(u => sellerIds.includes(u.id));
        console.log('Matched', sellersData.length, 'sellers');
        
        // Merge with shop data - if no users found, just use shop data
        const merged = shopSellers.map(shop => {
          const user = sellersData.find(u => u.id === shop.id);
          return {
            ...shop,
            shop_name: user?.shop_name || shop.name,
            shop_logo: user?.shop_logo,
            shop_category: user?.shop_category,
            shop_description: user?.shop_description,
            profile_picture: user?.profile_picture,
            is_verified: user?.is_verified,
            location: user?.location || user?.city
          };
        });
        console.log('Final merged sellers:', merged.length);
        return merged;
      } catch (error) {
        console.error('Error fetching users:', error);
        // Fallback: return shopSellers with basic info
        return shopSellers;
      }
    },
    enabled: shopSellers.length > 0,
    retry: 2,
    retryDelay: 1000
  });

  // Filter shops
  const filteredShops = sellers.filter(shop => {
    const matchesSearch = !searchQuery || 
      shop.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      shop.shop_name?.toLowerCase().includes(searchQuery.toLowerCase());
    
    // Normalize shop_category for legacy support
    const normalizedShopCategory = shop.shop_category === 'beauty_fragrance' ? 'beauty_cosmetics' : shop.shop_category;
    const normalizedFilter = categoryFilter === 'beauty_fragrance' ? 'beauty_cosmetics' : categoryFilter;
    
    const matchesCategory = categoryFilter === 'all' || 
      normalizedShopCategory === normalizedFilter ||
      shop.categories.has(normalizedFilter);
    
    return matchesSearch && matchesCategory;
  });

  console.log('Filtered shops:', filteredShops.length, 'of', sellers.length);

  if (adsError) {
    console.error('Ads loading error:', adsError);
  }
  if (sellersError) {
    console.error('Sellers loading error:', sellersError);
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-2xl md:text-3xl font-bold text-slate-800 mb-2">Vendor Shops</h1>
          <p className="text-slate-600">Browse shops from trusted vendors</p>
        </div>

        {/* Filters */}
        <div className="flex flex-col md:flex-row gap-4 mb-8">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <Input
            placeholder="Search shops..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-full md:w-48">
            <SelectValue placeholder="All Categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            <SelectItem value="beauty_cosmetics">Beauty & Cosmetics</SelectItem>
            <SelectItem value="electronics">Electronics</SelectItem>
            <SelectItem value="fashion">Fashion</SelectItem>
            <SelectItem value="furniture">Furniture</SelectItem>
            <SelectItem value="home_living">Home & Living</SelectItem>
          </SelectContent>
        </Select>
      </div>

        {/* Shops Grid */}
        {adsLoading || sellersLoading ? (
          <div className="text-center py-20">
            <div className="animate-spin w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full mx-auto mb-4" />
            <p className="text-slate-600">Loading shops...</p>
          </div>
        ) : filteredShops.length === 0 ? (
          <div className="text-center py-20">
            <Store className="w-16 h-16 mx-auto mb-4 text-slate-300" />
            <h3 className="text-lg font-medium text-slate-800 mb-2">No shops found</h3>
            <p className="text-slate-500 mb-4">Try adjusting your filters</p>
            {(adsError || sellersError) && (
              <p className="text-red-600 text-sm">Error loading data. Please refresh the page.</p>
            )}

          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-6 pb-8">
            {filteredShops.map((shop) => (
            <Link key={shop.id} to={createPageUrl('VendorShop') + `?seller=${shop.id}`}>
              <div className="bg-white rounded-2xl overflow-hidden shadow-sm border border-slate-100 hover:shadow-md transition-all">
                {/* Shop Banner/Image */}
                <div className="relative aspect-[3/2] bg-gradient-to-br from-emerald-500 to-emerald-600">
                  {shop.image ? (
                    <img src={shop.image} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Store className="w-12 h-12 text-white/40" />
                    </div>
                  )}
                </div>

                <div className="p-4">
                  {/* Shop Logo/Avatar */}
                  <div className="flex items-start gap-3 mb-3">
                    {shop.shop_logo || shop.profile_picture ? (
                      <img
                        src={shop.shop_logo || shop.profile_picture}
                        alt=""
                        className="w-12 h-12 rounded-full object-cover border-2 border-white shadow"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center">
                        <Store className="w-6 h-6 text-emerald-600" />
                      </div>
                    )}

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold text-slate-800 truncate">
                          {shop.shop_name || shop.name}
                        </h3>
                        {shop.is_verified && (
                          <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                        )}
                      </div>
                      {shop.shop_category && (
                        <Badge variant="secondary" className="text-xs">
                          {categoryLabels[shop.shop_category]}
                        </Badge>
                      )}
                    </div>
                  </div>

                  {shop.shop_description && (
                    <p className="text-sm text-slate-600 line-clamp-2 mb-3">
                      {shop.shop_description}
                    </p>
                  )}

                  <div className="flex items-center justify-between text-sm text-slate-500">
                    {shop.location && (
                      <div className="flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        <span className="truncate">{shop.location}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-1">
                      <Grid className="w-3 h-3" />
                      <span>{shop.adCount} items</span>
                    </div>
                  </div>
                </div>
              </div>
            </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
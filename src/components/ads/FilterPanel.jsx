import React, { useMemo } from 'react';
import { X, SlidersHorizontal, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { getCities, getTowns, getQuarters } from '@/components/utils/locationData';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { fetchCategories, getMainCategories, getSubcategories } from '@/components/utils/categoryHelper';
import { mapCategoryTypeToListingType, usesDbCategories, usesDirectCategory, debugLogCategoryFilter } from '@/components/utils/categoryMapping';
import { getDirectCategories, KIDS_FAMILY_CATEGORIES, REAL_ESTATE_CATEGORIES } from '@/components/utils/listingCategoryOptions';

const sortOptions = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'price_low', label: 'Price: Low to High' },
  { value: 'price_high', label: 'Price: High to Low' }
];

export default function FilterPanel({ filters, onChange, onReset }) {
  const cities = getCities();
  const towns = getTowns(filters.city);
  const quarters = getQuarters(filters.city, filters.town);

  // Fetch categories from DB (single source of truth)
  const { data: allCategories = [], isLoading: categoriesLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: () => fetchCategories(),
    staleTime: 24 * 60 * 60 * 1000,
    cacheTime: 48 * 60 * 60 * 1000
  });

  // Get main categories for current listing_type (only if using DB categories)
  const mainCategories = useMemo(() => {
    if (!filters.listing_type || allCategories.length === 0) return [];
    if (!usesDbCategories(filters.listing_type)) return []; // Skip for direct categories
    return getMainCategories(allCategories, filters.listing_type);
  }, [allCategories, filters.listing_type]);

  // Get subcategories for selected category (only if using DB categories)
  const subcategoriesForSelected = useMemo(() => {
    if (!filters.category_id || allCategories.length === 0) return [];
    if (!usesDbCategories(filters.listing_type)) return []; // Skip for direct categories
    return getSubcategories(allCategories, filters.category_id);
  }, [allCategories, filters.category_id, filters.listing_type]);

  // Get direct categories for current listing_type (only for rent/kids)
  const directCategoriesForType = useMemo(() => {
    if (!filters.listing_type || !usesDirectCategory(filters.listing_type)) return [];
    if (filters.listing_type === 'rent') {
      return REAL_ESTATE_CATEGORIES.map(cat => ({
        id: cat.slug,
        name: cat.label,
        slug: cat.slug
      }));
    }
    if (filters.listing_type === 'kids') {
      return KIDS_FAMILY_CATEGORIES.map(cat => ({
        id: cat.slug,
        name: cat.label,
        slug: cat.slug
      }));
    }
    return [];
  }, [filters.listing_type]);

  const handleFilterChange = (newFilters) => {
    // Log category filter changes
    if (newFilters.listing_type && newFilters.listing_type !== filters.listing_type) {
      debugLogCategoryFilter('Listing type changed', {
        listingType: newFilters.listing_type,
        categoryId: newFilters.category_id,
        subcategoryId: newFilters.subcategory_id,
        directCategory: newFilters.direct_category
      });
    }

    // Track filter changes
    const changedKeys = Object.keys(newFilters).filter(key => newFilters[key] !== filters[key]);
    if (changedKeys.length > 0) {
      base44.analytics.track({
        eventName: 'filter_changed',
        properties: {
          filter_type: changedKeys[0],
          value: String(newFilters[changedKeys[0]] || 'cleared'),
          listing_type: newFilters.listing_type || 'all',
          category_id: newFilters.category_id || 'all'
        }
      });
    }
    onChange(newFilters);
  };

  const FilterContent = () => (
    <div className="space-y-6">
      {/* Listing Type Filter - CRITICAL */}
      {categoriesLoading ? (
        <div className="flex items-center justify-center py-4">
          <Loader2 className="w-4 h-4 animate-spin" />
        </div>
      ) : (
        <>
          <div>
            <Label className="text-sm font-medium text-slate-700">Category</Label>
            <Select
              value={filters.listing_type || ''}
              onValueChange={(v) => handleFilterChange({
                ...filters,
                listing_type: v,
                category_id: '',
                subcategory_id: '',
                direct_category: ''
              })}
            >
              <SelectTrigger className="mt-2">
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={null}>All categories</SelectItem>
                <SelectItem value="sale">🛍️ Buy & Sell</SelectItem>
                <SelectItem value="rent">🏠 Real Estate</SelectItem>
                <SelectItem value="service">🧰 Services</SelectItem>
                <SelectItem value="job">💼 Jobs</SelectItem>
                <SelectItem value="kids">👨‍👩‍👧 Kids & Family</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* DB Categories: Main + Subcategory (for sale, service, job) */}
          {filters.listing_type && usesDbCategories(filters.listing_type) && (
            <>
              {mainCategories.length > 0 && (
                <div>
                  <Label className="text-sm font-medium text-slate-700">Main Category</Label>
                  <Select
                    value={filters.category_id || ''}
                    onValueChange={(v) => handleFilterChange({
                      ...filters,
                      category_id: v,
                      subcategory_id: '',
                      direct_category: ''
                    })}
                  >
                    <SelectTrigger className="mt-2">
                      <SelectValue placeholder="All main categories" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={null}>All categories</SelectItem>
                      {mainCategories.map((cat) => (
                        <SelectItem key={cat.id} value={cat.id}>
                          {cat.icon || '📦'} {cat.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {filters.category_id && subcategoriesForSelected.length > 0 && (
                <div>
                  <Label className="text-sm font-medium text-slate-700">Subcategory</Label>
                  <Select
                    value={filters.subcategory_id || ''}
                    onValueChange={(v) => handleFilterChange({
                      ...filters,
                      subcategory_id: v
                    })}
                  >
                    <SelectTrigger className="mt-2">
                      <SelectValue placeholder="All subcategories" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={null}>All subcategories</SelectItem>
                      {subcategoriesForSelected.map((sub) => (
                          <SelectItem key={sub.id} value={sub.id}>
                            {sub.icon || '📦'} {sub.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                  </Select>
                </div>
              )}
            </>
          )}

          {/* Direct Categories: (for rent, kids) */}
          {filters.listing_type && usesDirectCategory(filters.listing_type) && directCategoriesForType.length > 0 && (
            <div>
              <Label className="text-sm font-medium text-slate-700">Category</Label>
              <Select
                value={filters.direct_category || ''}
                onValueChange={(v) => handleFilterChange({
                  ...filters,
                  direct_category: v,
                  category_id: '',
                  subcategory_id: ''
                })}
              >
                <SelectTrigger className="mt-2">
                  <SelectValue placeholder="All categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={null}>All categories</SelectItem>
                  {directCategoriesForType.map((cat) => (
                    <SelectItem key={cat.slug} value={cat.slug}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </>
      )}

      {/* City Filter */}
      <div>
        <Label className="text-sm font-medium text-slate-700">City</Label>
        <Select value={filters.city || ''} onValueChange={(v) => handleFilterChange({ ...filters, city: v, town: '', quarter: '' })}>
          <SelectTrigger className="mt-2">
            <SelectValue placeholder="All Cameroon" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={null}>All Cameroon</SelectItem>
            {cities.map((city) => (
              <SelectItem key={city} value={city}>{city}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Town Filter */}
      {filters.city && towns.length > 0 && (
        <div>
          <Label className="text-sm font-medium text-slate-700">Town</Label>
          <Select value={filters.town || ''} onValueChange={(v) => handleFilterChange({ ...filters, town: v, quarter: '' })}>
            <SelectTrigger className="mt-2">
              <SelectValue placeholder="All towns" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={null}>All towns</SelectItem>
              {towns.map((town) => (
                <SelectItem key={town} value={town}>{town}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Quarter Filter */}
      {filters.town && quarters.length > 0 && (
        <div>
          <Label className="text-sm font-medium text-slate-700">Quarter</Label>
          <Select value={filters.quarter || ''} onValueChange={(v) => handleFilterChange({ ...filters, quarter: v })}>
            <SelectTrigger className="mt-2">
              <SelectValue placeholder="All quarters" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={null}>All quarters</SelectItem>
              {quarters.map((quarter) => (
                <SelectItem key={quarter} value={quarter}>{quarter}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Price Range */}
      <div>
        <Label className="text-sm font-medium text-slate-700">Price Range (CFA)</Label>
        <div className="flex gap-2 mt-2">
          <Input
            type="number"
            placeholder="Min"
            value={filters.minPrice || ''}
            onChange={(e) => handleFilterChange({ ...filters, minPrice: e.target.value })}
          />
          <Input
            type="number"
            placeholder="Max"
            value={filters.maxPrice || ''}
            onChange={(e) => handleFilterChange({ ...filters, maxPrice: e.target.value })}
          />
        </div>
      </div>

      {/* Sort */}
      <div>
        <Label className="text-sm font-medium text-slate-700">Sort by</Label>
        <Select value={filters.sort || 'newest'} onValueChange={(v) => handleFilterChange({ ...filters, sort: v })}>
          <SelectTrigger className="mt-2">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {sortOptions.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Featured Only */}
      <div className="flex items-center gap-2">
        <input
          type="checkbox"
          id="featured"
          checked={filters.featured || false}
          onChange={(e) => handleFilterChange({ ...filters, featured: e.target.checked })}
          className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
        />
        <Label htmlFor="featured" className="text-sm">Featured ads only</Label>
      </div>

      {/* Deals Only */}
      <div className="flex items-center gap-2">
        <input
          type="checkbox"
          id="deals"
          checked={filters.is_deal || false}
          onChange={(e) => handleFilterChange({ ...filters, is_deal: e.target.checked })}
          className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
        />
        <Label htmlFor="deals" className="text-sm">Deals & Offers only</Label>
      </div>

      {/* Reset */}
      <Button variant="outline" onClick={onReset} className="w-full">
        <X className="w-4 h-4 mr-2" />
        Reset filters
      </Button>
    </div>
  );

  return (
    <>
      {/* Mobile filter sheet */}
      <div className="md:hidden">
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="outline" className="w-full">
              <SlidersHorizontal className="w-4 h-4 mr-2" />
              Filters
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-80">
            <SheetHeader>
              <SheetTitle>Filter Ads</SheetTitle>
            </SheetHeader>
            <div className="mt-6">
              <FilterContent />
            </div>
          </SheetContent>
        </Sheet>
      </div>

      {/* Desktop sidebar */}
      <div className="hidden md:block">
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
          <h3 className="font-semibold text-slate-800 mb-4 flex items-center">
            <SlidersHorizontal className="w-4 h-4 mr-2" />
            Filters
          </h3>
          <FilterContent />
        </div>
      </div>
    </>
  );
}
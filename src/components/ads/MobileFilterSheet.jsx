import React, { useState } from 'react';
import BottomSheet from '@/components/mobile/BottomSheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
const cityList = ['Douala', 'Yaoundé', 'Bamenda', 'Bafoussam', 'Garoua', 'Maroua', 'Ngaoundéré', 'Bertoua', 'Limbe', 'Buea', 'Kribi', 'Edea', 'Kumba', 'Nkongsamba'];

export default function MobileFilterSheet({ isOpen, onClose, filters, onChange, onReset }) {
  const [localFilters, setLocalFilters] = useState(filters);

  const handleApply = () => {
    onChange(localFilters);
    onClose();
  };

  const handleReset = () => {
    const resetFilters = {
      category: '',
      city: '',
      minPrice: '',
      maxPrice: '',
      sort: 'newest',
      featured: false
    };
    setLocalFilters(resetFilters);
    onReset();
    onClose();
  };

  const categories = [
    { value: '', label: 'All Categories' },
    { value: 'property', label: '🏠 Property' },
    { value: 'jobs', label: '💼 Jobs' },
    { value: 'vehicles', label: '🚗 Vehicles' },
    { value: 'electronics', label: '📱 Electronics' },
    { value: 'fashion', label: '👗 Fashion' },
    { value: 'cosmetics', label: '💄 Cosmetics' },
    { value: 'services', label: '🧑‍🔧 Services' }
  ];

  const sortOptions = [
    { value: 'newest', label: 'Newest First' },
    { value: 'oldest', label: 'Oldest First' },
    { value: 'price_low', label: 'Price: Low to High' },
    { value: 'price_high', label: 'Price: High to Low' }
  ];

  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} title="Filters">
      <div className="p-6 space-y-6">
        {/* Category */}
        <div>
          <Label className="mb-3 block">Category</Label>
          <div className="grid grid-cols-2 gap-2">
            {categories.map((cat) => (
              <button
                key={cat.value}
                onClick={() => setLocalFilters({ ...localFilters, category: cat.value })}
                className={`p-3 rounded-lg border text-sm transition-all ${
                  localFilters.category === cat.value
                    ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400'
                    : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* City */}
        <div>
          <Label className="mb-3 block">City</Label>
          <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto">
            <button
              onClick={() => setLocalFilters({ ...localFilters, city: '' })}
              className={`p-3 rounded-lg border text-sm transition-all ${
                localFilters.city === ''
                  ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20'
                  : 'border-slate-200 dark:border-slate-700'
              }`}
            >
              All Cities
            </button>
            {cityList.map((city) => (
              <button
                key={city}
                onClick={() => setLocalFilters({ ...localFilters, city })}
                className={`p-3 rounded-lg border text-sm transition-all ${
                  localFilters.city === city
                    ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                {city}
              </button>
            ))}
          </div>
        </div>

        {/* Price Range */}
        <div>
          <Label className="mb-3 block">Price Range (CFA)</Label>
          <div className="flex gap-3">
            <Input
              type="number"
              placeholder="Min"
              value={localFilters.minPrice}
              onChange={(e) => setLocalFilters({ ...localFilters, minPrice: e.target.value })}
            />
            <Input
              type="number"
              placeholder="Max"
              value={localFilters.maxPrice}
              onChange={(e) => setLocalFilters({ ...localFilters, maxPrice: e.target.value })}
            />
          </div>
        </div>

        {/* Sort */}
        <div>
          <Label className="mb-3 block">Sort By</Label>
          <div className="space-y-2">
            {sortOptions.map((option) => (
              <button
                key={option.value}
                onClick={() => setLocalFilters({ ...localFilters, sort: option.value })}
                className={`w-full p-3 rounded-lg border text-sm text-left transition-all ${
                  localFilters.sort === option.value
                    ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3 pt-4">
          <Button variant="outline" onClick={handleReset} className="flex-1">
            Reset
          </Button>
          <Button onClick={handleApply} className="flex-1 bg-emerald-600 hover:bg-emerald-700">
            Apply Filters
          </Button>
        </div>
      </div>
    </BottomSheet>
  );
}
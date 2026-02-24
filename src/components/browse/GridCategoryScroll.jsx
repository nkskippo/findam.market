import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';

// Concurrency limiter helper
const promiseWithConcurrency = async (promises, limit = 3) => {
  const results = [];
  const executing = [];

  for (let i = 0; i < promises.length; i++) {
    const promise = promises[i].then(result => {
      results[i] = result;
      executing.splice(executing.indexOf(promise), 1);
      return result;
    });

    results[i] = promise;
    executing.push(promise);

    if (executing.length >= limit) {
      await Promise.race(executing);
    }
  }

  return Promise.all(results);
};

export default function GridCategoryScroll({ subcategories, onCategoryClick }) {
  // Show all subcategories
  const limitedSubs = useMemo(() => {
    return subcategories;
  }, [subcategories]);

  // Batch fetch preview images for subcategories without category.image_url
  const { data: previewImages = {}, isLoading: loadingPreviews } = useQuery({
    queryKey: ['grid-category-previews', limitedSubs.map(s => s.id).slice(0, 20).join(',')],
    queryFn: async () => {
      const result = {};

      // Only fetch ads for categories without their own image (limit to 20 to avoid rate limits)
      const subsNeedingImage = limitedSubs.filter(s => !s.image_url).slice(0, 20);
      
      if (subsNeedingImage.length === 0) return result;

      // Optimized: fetch all at once with $in query instead of individual calls
      try {
        // Get all subcategory IDs and slugs
        const subcatIds = subsNeedingImage.map(s => s.id).filter(Boolean);
        const slugs = subsNeedingImage.map(s => s.slug || s.id).filter(Boolean);
        
        // Single batch query to fetch samples for all subcategories at once
        const allAds = await base44.entities.Ad.filter(
          {
            status: 'active',
            $or: [
              ...(subcatIds.length > 0 ? [{ subcategory_id: { $in: subcatIds } }] : []),
              ...(slugs.length > 0 ? [{ direct_category: { $in: slugs } }] : [])
            ]
          },
          '-created_date',
          40 // Fetch 40 ads total to cover multiple categories
        );
        
        console.log(`[GridCategoryScroll] Fetched ${allAds.length} sample ads for ${subsNeedingImage.length} categories`);
        
        // Map ads back to subcategories (use first matching ad)
        subsNeedingImage.forEach(sub => {
          const ad = allAds.find(a => 
            a.subcategory_id === sub.id || a.direct_category === (sub.slug || sub.id)
          );
          if (ad) {
            const img = ad.image_thumbnails?.thumb?.[0] || ad.images?.[0] || ad.media?.[0]?.url;
            if (img) result[sub.id] = img;
          }
        });
        
      } catch (err) {
        console.error('[GridCategoryScroll] Preview fetch failed:', err);
      }

      return result;
    },
    staleTime: 2 * 60 * 60 * 1000, // Cache for 2 hours
    gcTime: 4 * 60 * 60 * 1000, // Keep for 4 hours
    retry: 1,
    retryDelay: 2000
  });

  if (limitedSubs.length === 0) {
    return (
      <div className="text-center py-12 text-slate-500">
        <p>No categories available yet</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-3 md:grid-cols-6 lg:grid-cols-8 gap-3 md:gap-4">
      {limitedSubs.map(subcategory => {
        // Prioritize category.image_url first, then fallback to ad preview
        const imageUrl = subcategory.image_url || previewImages[subcategory.id];

        return (
          <button
            key={subcategory.id}
            onClick={() => {
              console.log('[GridCategoryScroll] 🎯 Category clicked:', subcategory.name);
              onCategoryClick(subcategory);
            }}
            className="flex flex-col items-center gap-2 p-2 md:p-3 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors active:scale-95 no-select touch-manipulation"
          >
            {/* Circle (64px on mobile, 80px on desktop) */}
            <div className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-slate-200 dark:bg-slate-700 hover:scale-105 transition-transform shadow-sm overflow-hidden flex items-center justify-center flex-shrink-0">
              {loadingPreviews && !imageUrl && !subcategory.image_url ? (
                <div className="w-full h-full flex items-center justify-center">
                  <div className="w-6 h-6 border-2 border-slate-400 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : imageUrl ? (
                <img
                  src={imageUrl}
                  alt={subcategory.name}
                  className="w-full h-full object-cover"
                  loading="eager"
                  decoding="async"
                  onError={(e) => {
                    e.target.style.display = 'none';
                    e.target.parentElement.innerHTML = `<span class="text-2xl md:text-3xl">${subcategory.emoji || subcategory.icon || '📦'}</span>`;
                  }}
                />
              ) : (
                <span className="text-2xl md:text-3xl">
                  {subcategory.emoji || subcategory.icon || '📦'}
                </span>
              )}
            </div>

            {/* Category name - 2 lines max */}
            <span className="text-[10px] md:text-xs text-center text-slate-700 dark:text-slate-300 font-medium line-clamp-2 leading-tight max-w-16 md:max-w-20">
              {subcategory.name}
            </span>
          </button>
        );
      })}
    </div>
  );
}
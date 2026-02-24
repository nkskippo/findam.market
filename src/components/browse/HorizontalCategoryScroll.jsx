import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { createPageUrl } from '@/utils';

export default function HorizontalCategoryScroll({ subcategories, onCategoryClick }) {
  // Limit to top 12-15 categories
  const limitedSubs = useMemo(() => {
    return subcategories.slice(0, 15);
  }, [subcategories]);

  // Fetch preview images for subcategories that don't have imageUrl/previewAdImageUrl
  const { data: previewImages = {} } = useQuery({
    queryKey: ['category-preview-images', limitedSubs.map(s => s.id).join(',')],
    queryFn: async () => {
      const result = {};
      const subsNeedingPreview = limitedSubs.filter(s => !s.image_url);

      if (subsNeedingPreview.length === 0) return result;

      // Batch fetch latest ad for each subcategory
      const promises = subsNeedingPreview.map(sub =>
        base44.entities.Ad.filter(
          { $or: [{ subcategory_id: sub.id }, { direct_category: sub.slug || sub.id }], status: 'active' },
          '-created_date',
          1
        ).then(ads => {
          if (ads?.length > 0) {
            const img = ads[0].images?.[0] || ads[0].media?.[0]?.url;
            if (img) result[sub.id] = img;
          }
        }).catch(() => {})
      );

      await Promise.all(promises);
      return result;
    },
    enabled: limitedSubs.some(s => !s.image_url),
    staleTime: 24 * 60 * 60 * 1000
  });

  if (limitedSubs.length === 0) {
    return (
      <div className="text-center py-12 text-slate-500">
        <p>No categories available yet</p>
      </div>
    );
  }

  return (
    <div className="flex gap-3 overflow-x-auto pb-3 snap-x snap-mandatory scroll-smooth no-scrollbar">
      {limitedSubs.map(subcategory => {
        // Priority: manual image > cached ad preview > fallback emoji
        const imageUrl = subcategory.image_url || previewImages[subcategory.id];

        return (
          <button
            key={subcategory.id}
            onClick={() => onCategoryClick(subcategory)}
            className="flex flex-col items-center gap-2 flex-shrink-0 snap-start no-select"
          >
            {/* Circle (80px on mobile, 96px on desktop) */}
            <div className="w-20 h-20 md:w-24 md:h-24 rounded-full bg-gradient-to-br from-emerald-50 to-emerald-100 dark:from-emerald-900 dark:to-emerald-800 flex items-center justify-center overflow-hidden border-2 border-emerald-200 dark:border-emerald-700 flex-shrink-0 hover:shadow-lg transition-shadow">
              {imageUrl ? (
                <img
                  src={imageUrl}
                  alt={subcategory.name}
                  className="w-full h-full object-cover"
                  loading="lazy"
                  decoding="async"
                />
              ) : (
                <span className="text-3xl md:text-4xl">
                  {subcategory.emoji || '📦'}
                </span>
              )}
            </div>

            {/* Category name - 1 line ellipsis */}
            <span className="text-xs text-center text-slate-700 dark:text-slate-300 font-medium truncate max-w-20 md:max-w-24">
              {subcategory.name}
            </span>
          </button>
        );
      })}
    </div>
  );
}

// Scrollbar hiding styles
const style = `
  .no-scrollbar::-webkit-scrollbar { display: none; }
  .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
`;

if (typeof document !== 'undefined' && !document.querySelector('[data-scrollbar-style]')) {
  const styleEl = document.createElement('style');
  styleEl.setAttribute('data-scrollbar-style', 'true');
  styleEl.textContent = style;
  document.head.appendChild(styleEl);
}
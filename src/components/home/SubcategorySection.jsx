import React, { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { createPageUrl } from '@/utils';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import CompactAdCard from '@/components/ads/CompactAdCard';

export default function SubcategorySection({
  subcategoryId,
  subcategoryName,
  mainCategoryId,
  userCity
}) {
  // DEBUG: Log props
  useEffect(() => {
    console.log(`[SubcategorySection] Props received:`, {
      subcategoryId,
      subcategoryName,
      mainCategoryId,
      userCity
    });
  }, [subcategoryId, subcategoryName, mainCategoryId, userCity]);

  const { data: adsForSubcategory = [], isLoading } = useQuery({
    queryKey: ['subcategory-ads', subcategoryId, userCity],
    queryFn: async () => {
      try {
        // DEBUG: Try WITHOUT subcategory_id filter first to confirm ads exist
        const adsWithoutFilter = await base44.entities.Ad.filter({
          status: 'active',
          ...(userCity && { city: userCity })
        });
        console.log(`[SubcategorySection] Total active ads for city "${userCity || 'all'}":`, adsWithoutFilter?.length || 0);

        // Now try with subcategory_id filter
        const ads = await base44.entities.Ad.filter({
          subcategory_id: subcategoryId,
          status: 'active',
          ...(userCity && { city: userCity })
        });
        console.log(`[SubcategorySection] Ads with subcategory_id filter (${subcategoryId}):`, ads?.length || 0, { ads });
        
        // DEBUG: Also try alternative field names
        if (!ads || ads.length === 0) {
          console.log(`[SubcategorySection] Trying alternative field names for subcategoryId...`);
          const adsBySubcategoryField = await base44.entities.Ad.filter({
            subcategory: subcategoryId,
            status: 'active',
            ...(userCity && { city: userCity })
          });
          console.log(`[SubcategorySection] Ads with 'subcategory' field:`, adsBySubcategoryField?.length || 0);
        }

        return ads?.slice(0, 12) || [];
      } catch (error) {
        console.error(`[SubcategorySection] Error fetching ads for ${subcategoryName}:`, error);
        return [];
      }
    },
    staleTime: 10 * 60 * 1000
  });

  const { data: relatedAds = [] } = useQuery({
    queryKey: ['related-category-ads', mainCategoryId, subcategoryId, userCity],
    queryFn: async () => {
      try {
        const ads = await base44.entities.Ad.filter({
          category_id: mainCategoryId,
          status: 'active',
          ...(userCity && { city: userCity })
        });

        const mainIds = new Set(adsForSubcategory.map(a => a.id));

        return (ads || [])
          .filter(a => a.subcategory_id !== subcategoryId)
          .filter(a => !mainIds.has(a.id))
          .slice(0, 12);
      } catch (error) {
        console.error(`[SubcategorySection] Error fetching related ads for ${subcategoryName}:`, error);
        return [];
      }
    },
    enabled: adsForSubcategory.length > 0,
    staleTime: 10 * 60 * 1000
  });

  useEffect(() => {
    if (!isLoading && adsForSubcategory.length === 0) {
      console.warn(`[SubcategorySection] No active posts for "${subcategoryName}"`, { subcategoryId, userCity });
    }
  }, [isLoading, adsForSubcategory.length, subcategoryId, subcategoryName, userCity]);

  // DEBUG: Don't hide section - show header + debug message
  // if (isLoading || adsForSubcategory.length === 0) return null;

  const seeAllUrl =
    createPageUrl('Browse') +
    `?mainCategory=${mainCategoryId}&subcategory=${subcategoryId}${userCity ? `&city=${userCity}` : ''}`;

  return (
    <section className="py-6 border-b border-slate-100 dark:border-slate-800">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl md:text-2xl font-bold text-slate-900 dark:text-slate-50">
            {subcategoryName}
          </h2>
          <Link to={seeAllUrl}>
            <Button variant="ghost" size="sm" className="text-emerald-600 hover:text-emerald-700 gap-1">
              See all
              <ChevronRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>

        {/* Main items */}
        <div className="mb-6">
          {adsForSubcategory.length === 0 ? (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-6 text-center">
              <p className="text-amber-900 font-medium">
                🔍 No posts yet for "{subcategoryName}" (ID: {subcategoryId})
              </p>
              <p className="text-sm text-amber-700 mt-1">
                Checking database... Check console logs for debugging info.
              </p>
            </div>
          ) : (
            <div className="flex gap-3 overflow-x-auto pb-2 snap-x snap-mandatory scroll-smooth no-scrollbar">
              {adsForSubcategory.map((ad) => (
                <div key={ad.id} className="flex-shrink-0 snap-start w-[48%] sm:w-[45%] md:w-56">
                  <CompactAdCard ad={ad} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Related */}
        {relatedAds.length > 0 && (
          <div>
            <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 mb-3 flex items-center gap-2">
              <span>Related items</span>
              <span className="text-xs text-slate-500">({relatedAds.length})</span>
            </h3>

            <div className="flex gap-3 overflow-x-auto pb-2 snap-x snap-mandatory scroll-smooth no-scrollbar">
              {relatedAds.map((ad) => (
                <div key={ad.id} className="flex-shrink-0 snap-start w-[48%] sm:w-[45%] md:w-56">
                  <CompactAdCard ad={ad} />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <style>{`
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </section>
  );
}
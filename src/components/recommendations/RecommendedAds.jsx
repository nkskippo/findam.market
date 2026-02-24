import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import AdCard from '@/components/ads/AdCard';
import { Sparkles } from 'lucide-react';

export default function RecommendedAds({ user, limit = 8 }) {
  const { data: recommendedAds = [], isLoading } = useQuery({
    queryKey: ['recommended-ads', user?.id],
    queryFn: async () => {
      if (!user) return [];

      // Fetch user's interaction data
      const [viewHistory, savedAds, allAds] = await Promise.all([
        base44.entities.ViewHistory.filter({ user_id: user.id }, '-created_date', 20),
        base44.entities.SavedAd.filter({ user_id: user.id }, '-created_date', 10),
        base44.entities.Ad.filter({ status: 'active' }, '-created_date', 100)
      ]);

      // Analyze user preferences
      const viewedAdIds = viewHistory.map(v => v.ad_id);
      const savedAdIds = savedAds.map(s => s.ad_id);
      
      // Get ads user has interacted with
      const interactedAds = allAds.filter(ad => 
        viewedAdIds.includes(ad.id) || savedAdIds.includes(ad.id)
      );

      // Extract categories and cities from interactions
      const categoryCount = {};
      const cityCount = {};
      
      interactedAds.forEach(ad => {
        categoryCount[ad.category] = (categoryCount[ad.category] || 0) + 1;
        if (ad.city) {
          cityCount[ad.city] = (cityCount[ad.city] || 0) + 1;
        }
      });

      // Get top preferred categories and cities
      const topCategories = Object.entries(categoryCount)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([cat]) => cat);
      
      const topCities = Object.entries(cityCount)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 2)
        .map(([city]) => city);

      // Score and filter recommendations
      const recommendations = allAds
        .filter(ad => !viewedAdIds.includes(ad.id) && !savedAdIds.includes(ad.id))
        .map(ad => {
          let score = 0;
          
          // Category match (highest weight)
          if (topCategories.includes(ad.category)) {
            score += 10;
          }
          
          // City match
          if (topCities.includes(ad.city)) {
            score += 5;
          }
          
          // Price range match (if we have price data)
          const avgPrice = interactedAds
            .filter(a => a.price > 0)
            .reduce((sum, a) => sum + a.price, 0) / interactedAds.filter(a => a.price > 0).length;
          
          if (ad.price > 0 && avgPrice > 0) {
            const priceDiff = Math.abs(ad.price - avgPrice) / avgPrice;
            if (priceDiff < 0.3) score += 3; // Within 30% of avg price
          }
          
          // Boost featured and urgent ads
          if (ad.is_featured) score += 2;
          if (ad.is_urgent) score += 1;
          
          // Recency bonus
          const daysSincePosted = (Date.now() - new Date(ad.created_date)) / (1000 * 60 * 60 * 24);
          if (daysSincePosted < 3) score += 2;
          
          return { ...ad, score };
        })
        .sort((a, b) => b.score - a.score)
        .slice(0, limit);

      return recommendations;
    },
    enabled: !!user,
    staleTime: 1000 * 60 * 5 // Cache for 5 minutes
  });

  if (!user || isLoading || recommendedAds.length === 0) {
    return null;
  }

  return (
    <section className="max-w-7xl mx-auto px-4 py-16">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-2xl md:text-3xl font-bold text-slate-800 flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-purple-500" />
            Recommended For You
          </h2>
          <p className="text-slate-500 mt-1">Based on your browsing and interests</p>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {recommendedAds.map((ad) => (
          <AdCard key={ad.id} ad={ad} />
        ))}
      </div>
    </section>
  );
}
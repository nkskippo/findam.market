import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { TrendingDown, TrendingUp, Minus, Info } from 'lucide-react';

export default function PriceInsights({ ad }) {
  const { data: similarAds = [] } = useQuery({
    queryKey: ['price-insights', ad.category, ad.subcategory],
    queryFn: async () => {
      const filters = {
        status: 'active',
        category: ad.category
      };
      
      if (ad.subcategory) {
        filters.subcategory = ad.subcategory;
      }
      
      // Get similar ads from same category/subcategory
      return await base44.entities.Ad.filter(filters, '-created_date', 100);
    },
    staleTime: 5 * 60 * 1000 // Cache for 5 minutes
  });

  if (!ad.price || similarAds.length < 3) return null;

  // Filter out ads without prices and calculate average
  const adsWithPrices = similarAds.filter(a => a.price && a.id !== ad.id);
  
  if (adsWithPrices.length < 2) return null;

  const prices = adsWithPrices.map(a => a.price);
  const avgPrice = Math.round(prices.reduce((sum, p) => sum + p, 0) / prices.length);
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);
  
  const priceDiff = ad.price - avgPrice;
  const percentDiff = Math.round((priceDiff / avgPrice) * 100);
  
  let priceStatus = 'average';
  let icon = Minus;
  let statusColor = 'text-slate-600';
  let bgColor = 'bg-slate-50';
  let message = 'Average price';
  
  if (percentDiff <= -15) {
    priceStatus = 'great-deal';
    icon = TrendingDown;
    statusColor = 'text-emerald-600';
    bgColor = 'bg-emerald-50';
    message = 'Great deal!';
  } else if (percentDiff <= -5) {
    priceStatus = 'good-deal';
    icon = TrendingDown;
    statusColor = 'text-emerald-600';
    bgColor = 'bg-emerald-50';
    message = 'Good price';
  } else if (percentDiff >= 20) {
    priceStatus = 'above-average';
    icon = TrendingUp;
    statusColor = 'text-orange-600';
    bgColor = 'bg-orange-50';
    message = 'Above average';
  }

  const Icon = icon;
  
  return (
    <div className={`rounded-xl border p-4 ${bgColor} ${statusColor.replace('text-', 'border-')}/20`}>
      <div className="flex items-start gap-3">
        <div className={`p-2 rounded-lg ${bgColor === 'bg-slate-50' ? 'bg-slate-100' : bgColor}`}>
          <Icon className={`w-4 h-4 ${statusColor}`} />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <h4 className={`font-semibold ${statusColor}`}>{message}</h4>
            {Math.abs(percentDiff) > 5 && (
              <span className={`text-xs font-medium ${statusColor}`}>
                {percentDiff > 0 ? '+' : ''}{percentDiff}%
              </span>
            )}
          </div>
          <p className="text-sm text-slate-600 mb-2">
            Average price for similar items: <strong>{avgPrice.toLocaleString()} CFA</strong>
          </p>
          <p className="text-xs text-slate-500">
            Based on {adsWithPrices.length} similar listings ({minPrice.toLocaleString()} - {maxPrice.toLocaleString()} CFA)
          </p>
        </div>
      </div>
    </div>
  );
}
import React from 'react';
import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function RatingDisplay({ rating, reviewCount, size = 'default' }) {
  const starSize = size === 'small' ? 'w-3 h-3' : size === 'large' ? 'w-5 h-5' : 'w-4 h-4';
  const textSize = size === 'small' ? 'text-xs' : size === 'large' ? 'text-base' : 'text-sm';

  if (!rating || reviewCount === 0) {
    return (
      <div className={cn('flex items-center gap-1 text-slate-400', textSize)}>
        <Star className={starSize} />
        <span>No reviews</span>
      </div>
    );
  }

  return (
    <div className={cn('flex items-center gap-1', textSize)}>
      <Star className={cn(starSize, 'fill-yellow-400 text-yellow-400')} />
      <span className="font-medium text-slate-800">{rating.toFixed(1)}</span>
      <span className="text-slate-500">({reviewCount})</span>
    </div>
  );
}
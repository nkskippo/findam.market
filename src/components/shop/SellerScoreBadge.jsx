import React from 'react';
import { Shield, Star, Award, CheckCircle } from 'lucide-react';
import { getScoreBadge } from '@/components/utils/scoreCalculation';

export default function SellerScoreBadge({ score, size = 'sm', showLabel = true }) {
  if (!score || score < 50) return null;
  
  const badge = getScoreBadge(score);
  
  const sizes = {
    xs: 'text-[10px] px-1.5 py-0.5 gap-0.5',
    sm: 'text-xs px-2 py-0.5 gap-1',
    md: 'text-sm px-3 py-1 gap-1.5'
  };

  const iconSizes = {
    xs: 'w-2.5 h-2.5',
    sm: 'w-3 h-3',
    md: 'w-4 h-4'
  };

  return (
    <div 
      className={`inline-flex items-center rounded-full font-semibold ${sizes[size]} ${badge.bgColor}`}
      title={`FindAm Trust Score: ${score}/100 - ${badge.level}`}
    >
      <Shield className={iconSizes[size]} />
      {showLabel && <span>{badge.emoji} {badge.shortLabel}</span>}
      {!showLabel && <span>{score}</span>}
    </div>
  );
}
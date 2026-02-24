import React from 'react';
import { Shield, Star, Award, Crown } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export default function TrustScoreBadge({ user, showScore = true, size = 'default' }) {
  if (!user) return null;

  // Calculate verification tier
  const calculateTier = () => {
    let score = 0;
    if (user.phone_verified) score += 25;
    if (user.id_verified) score += 35;
    if (user.is_verified) score += 20;
    if ((user.trust_score || 50) >= 75) score += 20;

    if (score >= 80) return 'platinum';
    if (score >= 60) return 'gold';
    if (score >= 40) return 'silver';
    if (score >= 20) return 'bronze';
    return 'none';
  };

  const tier = user.verification_tier || calculateTier();
  const trustScore = user.trust_score || 50;

  const tierConfig = {
    none: {
      label: 'Unverified',
      icon: Shield,
      color: 'bg-slate-100 text-slate-600 border-slate-200',
      iconColor: 'text-slate-400'
    },
    bronze: {
      label: 'Bronze',
      icon: Shield,
      color: 'bg-amber-50 text-amber-700 border-amber-200',
      iconColor: 'text-amber-600'
    },
    silver: {
      label: 'Silver',
      icon: Star,
      color: 'bg-slate-100 text-slate-700 border-slate-300',
      iconColor: 'text-slate-500'
    },
    gold: {
      label: 'Gold',
      icon: Award,
      color: 'bg-yellow-50 text-yellow-700 border-yellow-300',
      iconColor: 'text-yellow-600'
    },
    platinum: {
      label: 'Platinum',
      icon: Crown,
      color: 'bg-gradient-to-r from-purple-100 to-blue-100 text-purple-700 border-purple-300',
      iconColor: 'text-purple-600'
    }
  };

  const config = tierConfig[tier];
  const Icon = config.icon;

  const sizeClasses = {
    small: 'text-xs px-2 py-0.5',
    default: 'text-sm px-3 py-1',
    large: 'text-base px-4 py-2'
  };

  const iconSizes = {
    small: 'w-3 h-3',
    default: 'w-4 h-4',
    large: 'w-5 h-5'
  };

  return (
    <div className="flex items-center gap-2">
      <Badge className={`${config.color} border ${sizeClasses[size]} font-medium flex items-center gap-1.5`}>
        <Icon className={`${iconSizes[size]} ${config.iconColor}`} />
        {config.label}
      </Badge>
      
      {showScore && (
        <div className="flex items-center gap-1">
          <div className={`${iconSizes[size]} rounded-full ${
            trustScore >= 75 ? 'bg-green-500' :
            trustScore >= 50 ? 'bg-yellow-500' :
            'bg-red-500'
          }`} />
          <span className="text-sm font-medium text-slate-700">{trustScore}/100</span>
        </div>
      )}
    </div>
  );
}
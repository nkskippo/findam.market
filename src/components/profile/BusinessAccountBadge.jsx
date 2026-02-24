import React from 'react';
import { Store, Wrench, Crown } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

const ACCOUNT_TYPE_CONFIG = {
  business_seller: {
    icon: Store,
    label: 'Business Seller',
    color: 'bg-emerald-100 text-emerald-700 border-emerald-300',
    bgColor: 'emerald'
  },
  service_provider: {
    icon: Wrench,
    label: 'Service Provider',
    color: 'bg-blue-100 text-blue-700 border-blue-300',
    bgColor: 'blue'
  },
  business_premium: {
    icon: Crown,
    label: 'Business Premium',
    color: 'bg-purple-100 text-purple-700 border-purple-300',
    bgColor: 'purple'
  }
};

export default function BusinessAccountBadge({ accountType, showLabel = true, size = 'sm' }) {
  if (!accountType || accountType === 'personal' || !ACCOUNT_TYPE_CONFIG[accountType]) {
    return null;
  }

  const config = ACCOUNT_TYPE_CONFIG[accountType];
  const Icon = config.icon;

  return (
    <div className={`flex items-center gap-1 px-3 py-1.5 rounded-full border ${config.color} ${
      size === 'lg' ? 'py-2 px-4' : 'py-1.5 px-3'
    }`}>
      <Icon className={size === 'lg' ? 'w-4 h-4' : 'w-3 h-3'} />
      {showLabel && <span className={`font-medium ${size === 'lg' ? 'text-sm' : 'text-xs'}`}>{config.label}</span>}
    </div>
  );
}
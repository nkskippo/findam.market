import React from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Zap } from 'lucide-react';

const ACCOUNT_TYPES = [
  {
    id: 'personal',
    label: 'Personal Account',
    description: 'For personal use, buying and selling occasionally',
    icon: '👤',
    color: 'bg-slate-100 border-slate-300'
  },
  {
    id: 'business_seller',
    label: 'Business Seller',
    description: 'Post products only. Perfect for shops & retailers',
    icon: '🛍️',
    color: 'bg-emerald-100 border-emerald-300',
    badge: '🟢 Business Seller'
  },
  {
    id: 'service_provider',
    label: 'Service Provider',
    description: 'Post services only. For professionals & contractors',
    icon: '🔧',
    color: 'bg-blue-100 border-blue-300',
    badge: '🔵 Service Provider'
  },
  {
    id: 'business_premium',
    label: 'Business Premium',
    description: 'Post both products and services. Maximum flexibility',
    icon: '⭐',
    color: 'bg-purple-100 border-purple-300',
    badge: '🟣 Business Premium'
  }
];

export default function AccountTypeSelector({ value, onChange }) {
  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-lg font-semibold text-slate-800 mb-1">Business Account Type</h3>
        <p className="text-sm text-slate-600 mb-4">Choose your account type to control what you can post. All types are FREE.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {ACCOUNT_TYPES.map((type) => (
          <Card
            key={type.id}
            onClick={() => onChange(type.id)}
            className={`p-4 cursor-pointer border-2 transition-all ${
              value === type.id
                ? `${type.color} ring-2 ring-offset-2 ring-slate-900`
                : `${type.color} hover:shadow-md`
            }`}
          >
            <div className="flex items-start justify-between mb-2">
              <span className="text-2xl">{type.icon}</span>
              {value === type.id && (
                <div className="w-5 h-5 rounded-full bg-slate-900 flex items-center justify-center">
                  <span className="text-white text-xs">✓</span>
                </div>
              )}
            </div>
            <h4 className="font-semibold text-slate-900 mb-1">{type.label}</h4>
            <p className="text-xs text-slate-700 mb-2">{type.description}</p>
            {type.badge && (
              <Badge className="bg-slate-800 text-white text-xs">{type.badge}</Badge>
            )}
          </Card>
        ))}
      </div>

      <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg flex gap-2">
        <Zap className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
        <p className="text-xs text-blue-800">
          <span className="font-semibold">All types are FREE</span> • Monetization features coming soon
        </p>
      </div>
    </div>
  );
}
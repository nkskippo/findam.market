import React from 'react';
import { Zap, TrendingUp, Clock, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

const promotionPlans = {
  boost: {
    name: 'Boost to Top',
    price: 1000,
    icon: TrendingUp,
    color: 'blue',
    duration: '7 days',
    features: [
      'Move your ad to the top of search results',
      'Increase visibility by 300%',
      'Valid for 7 days',
      'Can be renewed anytime'
    ],
    description: 'Push your ad to the top of listings for maximum exposure'
  },
  urgent: {
    name: 'Urgent Badge',
    price: 500,
    icon: Zap,
    color: 'red',
    duration: '3 days',
    features: [
      'Eye-catching "Urgent" badge',
      'Animated highlighting effect',
      'Priority placement',
      'Valid for 3 days'
    ],
    description: 'Mark your ad as urgent to grab immediate attention'
  },
  combo: {
    name: 'Boost + Urgent',
    price: 1200,
    icon: CheckCircle,
    color: 'emerald',
    duration: '7 days',
    features: [
      'Top placement for 7 days',
      'Urgent badge for 3 days',
      'Maximum visibility',
      'Save 300 CFA'
    ],
    description: 'Best value! Combine both features for maximum impact',
    savings: 300
  }
};

export default function PromotionOptions({ onSelect, selectedPlan }) {
  const formatPrice = (price) => {
    return new Intl.NumberFormat('fr-CM').format(price) + ' CFA';
  };

  return (
    <div className="grid md:grid-cols-3 gap-6">
      {Object.entries(promotionPlans).map(([key, plan]) => {
        const Icon = plan.icon;
        const isSelected = selectedPlan === key;
        const colorClasses = {
          blue: 'from-blue-500 to-blue-600',
          red: 'from-red-500 to-red-600',
          emerald: 'from-emerald-500 to-emerald-600'
        };

        return (
          <div
            key={key}
            className={`relative bg-white rounded-2xl border-2 transition-all ${
              isSelected 
                ? 'border-emerald-500 shadow-lg scale-105' 
                : 'border-slate-200 hover:border-slate-300 hover:shadow-md'
            }`}
          >
            {plan.savings && (
              <Badge className="absolute -top-3 right-4 bg-red-500 text-white">
                Save {formatPrice(plan.savings)}
              </Badge>
            )}
            
            <div className={`p-6 bg-gradient-to-br ${colorClasses[plan.color]} rounded-t-2xl text-white`}>
              <div className="flex items-center gap-3 mb-2">
                <Icon className="w-8 h-8" />
                <h3 className="text-xl font-bold">{plan.name}</h3>
              </div>
              <p className="text-white/90 text-sm mb-4">{plan.description}</p>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold">{formatPrice(plan.price)}</span>
                <span className="text-white/80 text-sm">/ {plan.duration}</span>
              </div>
            </div>

            <div className="p-6">
              <ul className="space-y-3 mb-6">
                {plan.features.map((feature, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-sm text-slate-600">
                    <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>

              <Button
                onClick={() => onSelect(key, plan)}
                className={`w-full ${
                  isSelected 
                    ? 'bg-emerald-600 hover:bg-emerald-700' 
                    : 'bg-slate-800 hover:bg-slate-900'
                }`}
              >
                {isSelected ? 'Selected' : 'Select Plan'}
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export { promotionPlans };
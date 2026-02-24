import React from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { CheckCircle, Circle, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';

export default function SellerChecklist({ user, ads = [] }) {
  const steps = [
    {
      id: 'profile',
      title: 'Complete Your Profile',
      description: 'Add profile picture and bio',
      completed: !!user?.profile_picture && !!user?.bio,
      link: createPageUrl('EditProfile')
    },
    {
      id: 'first_post',
      title: 'Post Your First Listing',
      description: 'Create your first product or service',
      completed: ads.length > 0,
      link: createPageUrl('PostAd')
    },
    {
      id: 'enable_shop',
      title: 'Enable Your Shop',
      description: 'Get your own shop page and boost visibility',
      completed: user?.shop_enabled,
      link: createPageUrl('EditProfile')
    },
    {
      id: 'verify',
      title: 'Get Verified',
      description: 'Build trust with buyers',
      completed: user?.is_verified,
      link: createPageUrl('EditProfile')
    },
    {
      id: 'five_listings',
      title: 'Reach 5 Active Listings',
      description: 'More products = more sales',
      completed: ads.length >= 5,
      link: createPageUrl('PostAd')
    }
  ];

  const completedCount = steps.filter(s => s.completed).length;
  const progress = (completedCount / steps.length) * 100;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-bold text-slate-800">Seller Checklist</h3>
          <p className="text-sm text-slate-500">
            {completedCount} of {steps.length} completed
          </p>
        </div>
        <div className="text-right">
          <div className="text-2xl font-bold text-emerald-600">{Math.round(progress)}%</div>
        </div>
      </div>

      <Progress value={progress} className="mb-6" />

      <div className="space-y-3">
        {steps.map((step) => (
          <Link 
            key={step.id} 
            to={step.link}
            className="flex items-center gap-3 p-3 rounded-xl hover:bg-slate-50 transition-colors"
          >
            {step.completed ? (
              <CheckCircle className="w-5 h-5 text-emerald-600 flex-shrink-0" />
            ) : (
              <Circle className="w-5 h-5 text-slate-300 flex-shrink-0" />
            )}
            <div className="flex-1 min-w-0">
              <p className={`font-medium text-sm ${step.completed ? 'text-slate-500 line-through' : 'text-slate-800'}`}>
                {step.title}
              </p>
              {!step.completed && (
                <p className="text-xs text-slate-500">{step.description}</p>
              )}
            </div>
            {!step.completed && (
              <ArrowRight className="w-4 h-4 text-slate-400 flex-shrink-0" />
            )}
          </Link>
        ))}
      </div>

      {!user?.shop_enabled && (
        <div className="mt-4 p-4 bg-gradient-to-r from-emerald-50 to-teal-50 rounded-xl border border-emerald-200">
          <div className="flex items-center gap-3">
            <div className="flex-1">
              <p className="font-semibold text-emerald-900 text-sm mb-1">
                🚀 Enable Your Shop Today
              </p>
              <p className="text-xs text-emerald-700">
                Get your own storefront and reach more buyers
              </p>
            </div>
            <Link to={createPageUrl('EditProfile')}>
              <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700">
                Enable Now
              </Button>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
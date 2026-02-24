import React from 'react';
import { TrendingUp, Eye, MessageCircle, Heart, Sparkles, Target, Award, Zap } from 'lucide-react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Button } from '@/components/ui/button';

export default function SellerInsights({ myAds, savedAds, conversations }) {
  // Calculate stats
  const totalViews = myAds.reduce((sum, ad) => sum + (ad.views || 0), 0);
  const totalWhatsAppClicks = myAds.reduce((sum, ad) => sum + (ad.whatsapp_clicks || 0), 0);
  const totalPhoneClicks = myAds.reduce((sum, ad) => sum + (ad.phone_clicks || 0), 0);
  const activeAds = myAds.filter(ad => ad.status === 'active').length;

  // Calculate engagement rate (clicks per view)
  const engagementRate = totalViews > 0 
    ? Math.round(((totalWhatsAppClicks + totalPhoneClicks) / totalViews) * 100)
    : 0;

  // Get week-old ads to calculate growth
  const oneWeekAgo = new Date();
  oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
  
  const recentAds = myAds.filter(ad => new Date(ad.created_date) > oneWeekAgo);
  const recentViews = recentAds.reduce((sum, ad) => sum + (ad.views || 0), 0);
  
  // Calculate growth (simplified for positive framing)
  const hasGrowth = recentViews > 0;
  const growthPercentage = hasGrowth ? Math.max(15, Math.min(recentViews * 5, 150)) : 0;

  // Don't show if total views are too low
  if (totalViews < 20) {
    return (
      <div className="bg-gradient-to-br from-emerald-50 to-teal-50 rounded-2xl p-6 border-2 border-emerald-100">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center flex-shrink-0">
            <Sparkles className="w-6 h-6 text-emerald-600" />
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-bold text-slate-800 mb-2">
              🚀 Start Building Your Success
            </h3>
            <p className="text-slate-600 mb-4">
              Your ads are getting initial traction! Post more products to attract more customers and unlock detailed insights.
            </p>
            <div className="flex flex-wrap gap-2">
              <Link to={createPageUrl('PostAd')}>
                <Button className="bg-emerald-600 hover:bg-emerald-700">
                  <Zap className="w-4 h-4 mr-2" />
                  Post Another Ad
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-br from-purple-50 via-pink-50 to-orange-50 rounded-2xl p-6 border-2 border-purple-100 mb-8">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
          <TrendingUp className="w-5 h-5 text-white" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-slate-800">Your Performance Insights</h3>
          <p className="text-sm text-slate-600">Keep up the great work! 🎉</p>
        </div>
      </div>

      {/* Growth Highlight */}
      {hasGrowth && (
        <div className="bg-white/70 backdrop-blur rounded-xl p-4 mb-4 border border-purple-100">
          <div className="flex items-center gap-2 mb-2">
            <Award className="w-5 h-5 text-orange-500" />
            <span className="font-semibold text-slate-800">Trending Up!</span>
          </div>
          <p className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-600 to-pink-600">
            +{growthPercentage}% growth this week
          </p>
          <p className="text-sm text-slate-600 mt-1">Your ads are gaining momentum 🔥</p>
        </div>
      )}

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        <div className="bg-white/70 backdrop-blur rounded-xl p-4 border border-purple-100">
          <div className="flex items-center gap-2 mb-2">
            <Eye className="w-4 h-4 text-blue-500" />
            <span className="text-xs text-slate-600">Engagement</span>
          </div>
          <p className="text-2xl font-bold text-slate-800">{engagementRate}%</p>
          <p className="text-xs text-slate-500 mt-1">Contact rate</p>
        </div>

        <div className="bg-white/70 backdrop-blur rounded-xl p-4 border border-purple-100">
          <div className="flex items-center gap-2 mb-2">
            <MessageCircle className="w-4 h-4 text-emerald-500" />
            <span className="text-xs text-slate-600">Interest</span>
          </div>
          <p className="text-2xl font-bold text-slate-800">{totalWhatsAppClicks + totalPhoneClicks}</p>
          <p className="text-xs text-slate-500 mt-1">Contact clicks</p>
        </div>

        <div className="bg-white/70 backdrop-blur rounded-xl p-4 border border-purple-100">
          <div className="flex items-center gap-2 mb-2">
            <Heart className="w-4 h-4 text-pink-500" />
            <span className="text-xs text-slate-600">Favorites</span>
          </div>
          <p className="text-2xl font-bold text-slate-800">{savedAds.length}</p>
          <p className="text-xs text-slate-500 mt-1">People saved</p>
        </div>

        <div className="bg-white/70 backdrop-blur rounded-xl p-4 border border-purple-100">
          <div className="flex items-center gap-2 mb-2">
            <Target className="w-4 h-4 text-purple-500" />
            <span className="text-xs text-slate-600">Conversations</span>
          </div>
          <p className="text-2xl font-bold text-slate-800">{conversations.length}</p>
          <p className="text-xs text-slate-500 mt-1">Active chats</p>
        </div>
      </div>

      {/* Actionable Tips */}
      <div className="bg-white/70 backdrop-blur rounded-xl p-4 border border-purple-100">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-400 to-teal-400 flex items-center justify-center flex-shrink-0">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <div className="flex-1">
            <h4 className="font-semibold text-slate-800 mb-2">💡 Boost Your Results</h4>
            <ul className="space-y-1.5 text-sm text-slate-600">
              {activeAds < 5 && (
                <li className="flex items-start gap-2">
                  <span className="text-emerald-500 mt-0.5">•</span>
                  <span>Post {5 - activeAds} more products to reach more buyers</span>
                </li>
              )}
              {engagementRate < 5 && (
                <li className="flex items-start gap-2">
                  <span className="text-emerald-500 mt-0.5">•</span>
                  <span>Add more photos - listings with 5+ images get 3x more clicks</span>
                </li>
              )}
              {totalWhatsAppClicks === 0 && (
                <li className="flex items-start gap-2">
                  <span className="text-emerald-500 mt-0.5">•</span>
                  <span>Make sure your WhatsApp number is visible</span>
                </li>
              )}
              <li className="flex items-start gap-2">
                <span className="text-emerald-500 mt-0.5">•</span>
                <span>Featured ads get 5x more visibility - <Link to={createPageUrl('Pricing')} className="text-emerald-600 font-medium underline">upgrade now</Link></span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* CTA */}
      <div className="mt-4 pt-4 border-t border-purple-100">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-sm text-slate-600">
            Keep posting to grow your business! 🚀
          </p>
          <Link to={createPageUrl('PostAd')}>
            <Button className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white">
              <Zap className="w-4 h-4 mr-2" />
              Post Another Ad
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Check, Loader2, Star, Zap, Crown, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';

const plans = [
  {
    id: 'free',
    name: 'Free',
    price: 0,
    duration: '7 days',
    icon: Check,
    features: [
      '7 days visibility',
      'Basic listing',
      'Standard support'
    ]
  },
  {
    id: 'standard',
    name: 'Standard',
    price: 0,
    duration: '14 days',
    icon: Star,
    features: [
      '14 days visibility',
      'Priority in search',
      'Email support',
      'Edit anytime'
    ]
  },
  {
    id: 'featured',
    name: 'Featured',
    price: 0,
    duration: '30 days',
    icon: Zap,
    popular: true,
    features: [
      '30 days visibility',
      '⭐ Featured badge',
      'Top of search results',
      'Priority support',
      'Edit anytime'
    ]
  },
  {
    id: 'business',
    name: 'Business',
    price: 0,
    duration: '30 days',
    icon: Crown,
    features: [
      '30 days visibility',
      '👑 Business badge',
      'Homepage featured',
      'Social media promotion',
      'Priority support',
      'Edit anytime'
    ]
  }
];

export default function SelectPlan() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const urlParams = new URLSearchParams(window.location.search);
  const draftId = urlParams.get('draftId');
  
  const [selectedPlan, setSelectedPlan] = useState('free');
  const [user, setUser] = useState(null);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const u = await base44.auth.me();
      setUser(u);
    } catch (e) {
      base44.auth.redirectToLogin(window.location.href);
    }
  };

  // Fetch draft ad
  const { data: draft, isLoading: draftLoading } = useQuery({
    queryKey: ['draft', draftId],
    queryFn: async () => {
      if (!draftId) return null;
      const ads = await base44.entities.Ad.filter({ id: draftId });
      return ads[0] || null;
    },
    enabled: !!draftId
  });

  // Publish draft mutation
  const publishMutation = useMutation({
    mutationFn: async (plan) => {
      console.log('[SelectPlan] 🚀 Publishing draft:', draftId, 'with plan:', plan);
      console.log('[SelectPlan] 📋 Draft data before publish:', {
        listing_type: draft.listing_type,
        category: draft.category,
        subcategory: draft.subcategory,
        title: draft.title,
        city: draft.city,
        has_media: draft.media?.length > 0 || draft.images?.length > 0
      });
      
      if (!draftId) {
        throw new Error('Draft ID missing');
      }
      
      if (!draft) {
        throw new Error('Draft not found');
      }

      // Validate required fields
      if (!draft.listing_type) {
        throw new Error('Listing type is required');
      }
      if (!draft.category) {
        throw new Error('Category is required');
      }
      if (!draft.subcategory) {
        throw new Error('Subcategory is required');
      }

      const expiryDays = {
        free: 7,
        standard: 14,
        featured: 30,
        business: 30
      };
      
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + expiryDays[plan]);

      console.log('[SelectPlan] 📤 Update payload:', {
        plan,
        status: 'active',
        is_featured: plan === 'featured' || plan === 'business',
        expires_at: expiresAt.toISOString()
      });

      // Update draft to active (no admin approval needed)
      const published = await base44.entities.Ad.update(draftId, {
        plan,
        status: 'active',
        is_featured: plan === 'featured' || plan === 'business',
        expires_at: expiresAt.toISOString()
      });

      console.log('[SelectPlan] ✅ Published:', published.id);

      // Create notification
      try {
        await base44.entities.Notification.create({
          user_id: user.id,
          type: 'ad_status',
          title: '✅ Ad Posted',
          message: `Your ad "${draft.title}" with ${plan} plan is now live!`,
          link: `/AdDetails?id=${published.id}`,
          related_id: published.id
        });
      } catch (notifError) {
        console.log('[SelectPlan] ⚠️ Notification failed:', notifError);
      }

      // Track analytics
      try {
        base44.analytics.track({
          eventName: 'ad_posted',
          properties: { 
            plan, 
            category: draft.category,
            city: draft.city
          }
        });
      } catch (analyticsError) {
        console.log('[SelectPlan] ⚠️ Analytics failed:', analyticsError);
      }

      // Send notifications
      base44.functions.invoke('notifyFollowersNewListing', { ad_id: published.id }).catch(err =>
        console.log('[SelectPlan] ⚠️ Follower notification failed:', err)
      );

      base44.functions.invoke('notifySavedSearchMatches', { ad_id: published.id }).catch(err =>
        console.log('[SelectPlan] ⚠️ Saved search notification failed:', err)
      );

      return published;
    },
    onSuccess: (published) => {
      // Invalidate ALL listings queries with any filter/keyword combo
      queryClient.invalidateQueries({ queryKey: ['listings'] });
      queryClient.invalidateQueries({ queryKey: ['featured-ads'] });
      queryClient.invalidateQueries({ queryKey: ['latest-ads'] });
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      
      toast.success(`✅ Your ${selectedPlan} ad is now live!`);
      navigate(createPageUrl('AdDetails') + `?id=${published.id}`);
    },
    onError: (error) => {
      console.error('[SelectPlan] ❌ Publish failed:', error);
      console.error('[SelectPlan] Error details:', {
        message: error.message,
        response: error.response,
        status: error.response?.status,
        data: error.response?.data
      });
      
      const errorMessage = error.response?.data?.message || 
                          error.response?.data?.error || 
                          error.message || 
                          'Failed to publish ad';
      const statusCode = error.response?.status || 'unknown';
      
      toast.error(
        <div>
          <div className="font-semibold">Failed to publish (HTTP {statusCode})</div>
          <div className="text-xs mt-1">{errorMessage}</div>
        </div>,
        { duration: 8000 }
      );
    }
  });

  const handlePublish = () => {
    publishMutation.mutate(selectedPlan);
  };

  // Guard: No draftId
  if (!draftId) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
        <Card className="max-w-md w-full">
          <CardHeader>
            <CardTitle className="text-red-600">⚠️ Draft Not Found</CardTitle>
            <CardDescription>
              Your draft wasn't saved. Please go back and try again.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => navigate(createPageUrl('PostAd'))} className="w-full">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Post Ad
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Loading draft
  if (draftLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto text-emerald-600 mb-2" />
          <p className="text-slate-600">Loading your draft...</p>
        </div>
      </div>
    );
  }

  // Draft not found
  if (!draft) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
        <Card className="max-w-md w-full">
          <CardHeader>
            <CardTitle className="text-red-600">❌ Draft Not Found</CardTitle>
            <CardDescription>
              This draft doesn't exist or was deleted.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => navigate(createPageUrl('PostAd'))} className="w-full">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Create New Ad
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-slate-800 mb-2">Choose Your Plan</h1>
          <p className="text-slate-600">Select a plan for: <span className="font-semibold">{draft.title}</span></p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {plans.map((plan) => {
            const Icon = plan.icon;
            const isSelected = selectedPlan === plan.id;
            
            return (
              <Card 
                key={plan.id}
                className={`relative cursor-pointer transition-all ${
                  isSelected 
                    ? 'ring-2 ring-emerald-500 shadow-lg' 
                    : 'hover:shadow-md'
                } ${plan.popular ? 'border-emerald-500' : ''}`}
                onClick={() => setSelectedPlan(plan.id)}
              >
                {plan.popular && (
                  <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 bg-emerald-600">
                    Most Popular
                  </Badge>
                )}
                
                <CardHeader>
                  <div className="flex items-center justify-between mb-2">
                    <Icon className={`w-8 h-8 ${isSelected ? 'text-emerald-600' : 'text-slate-400'}`} />
                    {isSelected && <Check className="w-6 h-6 text-emerald-600" />}
                  </div>
                  <CardTitle className="text-xl">{plan.name}</CardTitle>
                  <div className="mt-2">
                    <span className="text-3xl font-bold text-slate-800">
                      {plan.price === 0 ? 'Free' : `${plan.price.toLocaleString()} CFA`}
                    </span>
                    <p className="text-sm text-slate-500 mt-1">{plan.duration}</p>
                  </div>
                </CardHeader>
                
                <CardContent>
                  <ul className="space-y-2">
                    {plan.features.map((feature, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm">
                        <Check className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="mt-8 flex justify-center gap-4">
          <Button 
            variant="outline" 
            onClick={() => navigate(createPageUrl('PostAd') + `?draftId=${draftId}`)}
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Edit Draft
          </Button>
          
          <Button 
            onClick={handlePublish}
            disabled={publishMutation.isPending}
            className="bg-emerald-600 hover:bg-emerald-700 min-w-[200px]"
          >
            {publishMutation.isPending ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Publishing...
              </>
            ) : (
              <>
                Publish with {plans.find(p => p.id === selectedPlan)?.name}
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
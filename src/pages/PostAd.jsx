import React, { useState, useEffect, lazy, Suspense } from 'react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CheckCircle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { preloadCategories } from '@/components/utils/categoryCache';

// Lazy load heavy components for faster initial load
const AdForm = lazy(() => import('@/components/forms/AdForm'));
const PaymentModal = lazy(() => import('@/components/forms/PaymentModal'));

export default function PostAd() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const urlParams = new URLSearchParams(window.location.search);
  const draftId = urlParams.get('draftId');
  
  const [user, setUser] = useState(null);
  const [draft, setDraft] = useState(null);

  useEffect(() => {
    checkAuth();
    if (draftId) {
      loadDraft();
    }
  }, [draftId]);

  const checkAuth = async () => {
    try {
      const u = await base44.auth.me();
      console.log('[PostAd] User auth check:', {
        user_id: u.id,
        account_type: u.account_type,
        role: u.role,
        shop_enabled: u.shop_enabled,
        shop_name: u.shop_name
      });
      setUser(u);
      preloadCategories();
    } catch (e) {
      base44.auth.redirectToLogin(window.location.href);
    }
  };

  const loadDraft = async () => {
    try {
      console.log('[PostAd] 📂 Loading draft:', draftId);
      const ads = await base44.entities.Ad.filter({ id: draftId, status: 'draft' });
      if (ads.length > 0) {
        setDraft(ads[0]);
        console.log('[PostAd] ✅ Draft loaded:', ads[0].title);
      }
    } catch (error) {
      console.error('[PostAd] ❌ Failed to load draft:', error);
      toast.error('Failed to load draft');
    }
  };

  const handleFormSubmit = async (data) => {
    console.log('[PostAd] 🔴 BUTTON CLICKED - handleFormSubmit called');
    
    // Rate limit check
    try {
      const rateLimitCheck = await base44.functions.invoke('rateLimitCheck', {
        action: 'post_ad'
      });
      
      if (!rateLimitCheck.data.allowed) {
        toast.error(rateLimitCheck.data.error || 'Rate limit exceeded. You can post up to 5 ads per day.');
        return;
      }
    } catch (err) {
      console.warn('[PostAd] Rate limit check failed, continuing:', err);
    }
    
    console.log('[PostAd] 🔴 STEP 8: CREATE_REQUEST - Starting draft creation...');
    console.log('[PostAd] Payload details:', {
      listing_type: data.listing_type,
      has_media: data.media?.length > 0,
      media_count: data.media?.length,
      city: data.city,
      title: data.title?.substring(0, 30) + '...',
      category: data.category,
      subcategory: data.subcategory
    });
    
    console.log('[PostAd] 🔍 CRITICAL CHECK - Category values:', {
      category_type: typeof data.category,
      category_value: data.category,
      subcategory_type: typeof data.subcategory,
      subcategory_value: data.subcategory
    });
    
    const savingToast = toast.loading('Saving draft to database...', { id: 'draft-save' });
    
    try {
      console.log('[PostAd] 🔄 Calling base44.entities.Ad.create...');
      const createStartTime = Date.now();
      
      // Create draft ad
      const draft = await base44.entities.Ad.create({
        ...data,
        status: 'draft',
        seller_name: user.full_name,
        seller_id: user.id,
        plan: 'free',
        views: 0
      });
      
      const createDuration = Date.now() - createStartTime;
      console.log(`[PostAd] ⏱️ Create request took ${createDuration}ms`);
      
      if (!draft || !draft.id) {
        throw new Error('Draft created but no ID returned');
      }
      
      console.log('[PostAd] ✅ STEP 8 COMPLETE: Draft saved successfully');
      console.log('[PostAd] Draft details:', {
        id: draft.id,
        status: draft.status,
        title: draft.title
      });
      
      toast.success('Draft saved! Redirecting...', { id: 'draft-save' });
      
      // Navigate to plan selection with draftId
      console.log('[PostAd] 🔴 STEP 9: NAVIGATE - Redirecting to SelectPlan page...');
      const targetUrl = createPageUrl('SelectPlan') + `?draftId=${draft.id}`;
      console.log('[PostAd] Navigation URL:', targetUrl);
      
      // Small delay to ensure toast shows
      await new Promise(resolve => setTimeout(resolve, 500));
      
      navigate(targetUrl);
      console.log('[PostAd] ✅ STEP 9 COMPLETE: Navigation triggered');
      
    } catch (error) {
      console.error('[PostAd] ❌ STEP 8 FAILED - Draft creation error:', error);
      console.error('[PostAd] Error details:', {
        message: error.message,
        stack: error.stack,
        name: error.name,
        response: error.response,
        status: error.response?.status,
        data: error.response?.data,
        full_error: JSON.stringify(error, null, 2)
      });
      
      const errorMessage = error.response?.data?.message || 
                          error.response?.data?.error || 
                          error.message || 
                          'Unknown error occurred';
      
      const statusCode = error.response?.status || 'unknown';
      
      toast.error(
        <div>
          <div className="font-semibold">Failed to save draft (HTTP {statusCode})</div>
          <div className="text-xs mt-1">{errorMessage}</div>
          <div className="text-xs mt-1 text-red-400">Check browser console for details</div>
        </div>, 
        { id: 'draft-save', duration: 8000 }
      );
      throw error;
    }
  };

  const handleDraftUpdate = async (data) => {
    console.log('[PostAd] 📋 Updating draft...');
    
    const savingToast = toast.loading('Updating draft...');
    
    try {
      await base44.entities.Ad.update(draftId, {
        ...data,
        status: 'draft',
        seller_name: user.full_name,
        seller_id: user.id
      });
      
      console.log('[PostAd] ✅ Draft updated');
      toast.dismiss(savingToast);
      toast.success('Draft updated! Choose your plan...');
      
      navigate(createPageUrl('SelectPlan') + `?draftId=${draftId}`);
    } catch (error) {
      console.error('[PostAd] ❌ Failed to update draft:', error);
      toast.dismiss(savingToast);
      toast.error('Failed to update draft. Please try again.');
    }
  };

  // Old payment flow - keeping for backward compatibility but not used
  const handlePaymentSubmit = async ({ plan }) => {
    console.log('[PostAd] ⚠️ Old payment flow called - redirecting to draft flow');
    toast.error('Please use the new draft flow');
  };


  if (!user) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-600 mx-auto" />
        <p className="mt-4 text-slate-600">Loading...</p>
      </div>
    );
  }

  // Editing existing draft
  if (draftId && draft) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-800 mb-2">Edit Your Draft</h1>
          <p className="text-slate-600">Update your listing and choose a plan</p>
        </div>

        <Suspense fallback={
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
          </div>
        }>
          <AdForm 
            ad={draft}
            onSubmit={handleDraftUpdate}
            isLoading={false}
          />
        </Suspense>
      </div>
    );
  }



  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <button 
        onClick={() => navigate(-1)} 
        className="flex items-center gap-2 text-slate-600 hover:text-slate-800 mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Back
      </button>

      <div className="mb-8">
        <h1 className="text-2xl md:text-3xl font-bold text-slate-800 mb-2">Post Your Ad</h1>
        <p className="text-slate-600">Fill in the details below to create your listing</p>
      </div>

      {/* Upgrade Account Notice - Only show for regular buyers without shop */}
      {user.account_type === 'buyer' && !user.shop_enabled && user.role !== 'admin' && (
        <div className="mb-6 bg-blue-50 border border-blue-200 rounded-xl p-4 md:p-6">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
              <CheckCircle className="w-5 h-5 text-blue-600" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-blue-900 mb-2">
                💼 Enable Your Business Account
              </h3>
              <p className="text-sm text-blue-800 mb-3">
                To post ads, you need to upgrade to a Seller or Service Provider account, or enable your shop. This helps build trust with buyers!
              </p>
              <Button
                onClick={() => navigate(createPageUrl('EditProfile'))}
                size="sm"
                className="bg-blue-600 hover:bg-blue-700"
              >
                Upgrade Account in Profile
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Pro Tips Banner */}
      <div className="mb-6 bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 rounded-xl p-4 md:p-6">
        <h3 className="font-semibold text-emerald-900 mb-3 flex items-center gap-2">
          <span className="text-lg">✨</span> Post like a Pro
        </h3>
        <ul className="grid md:grid-cols-2 gap-3 text-sm text-emerald-800">
          <li className="flex gap-2">
            <span className="text-emerald-600">📸</span>
            <span><strong>Clear photos</strong> – No blur. Light & bright images sell faster</span>
          </li>
          <li className="flex gap-2">
            <span className="text-emerald-600">📂</span>
            <span><strong>Correct category</strong> – Help buyers find your ad easily</span>
          </li>
          <li className="flex gap-2">
            <span className="text-emerald-600">💰</span>
            <span><strong>Add price & location</strong> – Buyers want clarity upfront</span>
          </li>
          <li className="flex gap-2">
            <span className="text-emerald-600">✍️</span>
            <span><strong>Short description</strong> – Build trust & get messages faster</span>
          </li>
        </ul>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 md:p-8">
        <Suspense fallback={
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
          </div>
        }>
          <AdForm 
          onSubmit={handleFormSubmit} 
          isLoading={false}
        />
        </Suspense>
      </div>


    </div>
  );
}
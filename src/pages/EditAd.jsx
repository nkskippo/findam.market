import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Loader2 } from 'lucide-react';
import AdForm from '@/components/forms/AdForm';
import { toast } from 'sonner';

export default function EditAd() {
  const urlParams = new URLSearchParams(window.location.search);
  const adId = urlParams.get('id');
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const u = await base44.auth.me();
      setUser(u);
    } catch (e) {
      base44.auth.redirectToLogin(window.location.href);
    }
  };

  const { data: ad, isLoading: loadingAd } = useQuery({
    queryKey: ['ad-edit', adId],
    queryFn: async () => {
      const ads = await base44.entities.Ad.filter({ id: adId });
      if (ads.length === 0) throw new Error('Ad not found');
      return ads[0];
    },
    enabled: !!adId && !!user
  });

  const handleSubmit = async (data) => {
    setIsLoading(true);
    try {
      console.log('[EditAd] Updating ad with data:', { 
        listing_type: data.listing_type, 
        sale_subcategory: data.sale_subcategory,
        rent_subcategory: data.rent_subcategory
      });
      
      // Map listing_type to main_category
      const mainCategoryMap = {
        'sale': 'BUY',
        'rent': 'RENT',
        'service': 'SERVICES',
        'job': 'JOBS',
        'kids': 'KIDS'
      };
      
      // Preserve critical fields (don't allow edit to change them)
      const updateData = {
        ...data,
        listing_type: data.listing_type,
        main_category: mainCategoryMap[data.listing_type] || 'BUY',
        status: ad.status, // Preserve original status
        expires_at: ad.expires_at // Preserve original expiry
      };
      
      await base44.entities.Ad.update(adId, updateData);
      
      // Invalidate all relevant caches to force refetch
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['category-ads'] }),
        queryClient.invalidateQueries({ queryKey: ['listings'] }),
        queryClient.invalidateQueries({ queryKey: ['ad', adId] }),
        queryClient.invalidateQueries({ queryKey: ['ad-edit', adId] }),
        queryClient.invalidateQueries({ queryKey: ['seller-ads'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard-ads'] }),
        queryClient.invalidateQueries({ queryKey: ['featured-ads'] })
      ]);
      
      toast.success('Ad updated successfully');
      navigate(createPageUrl('Dashboard'));
    } catch (error) {
      console.error('[EditAd] Update failed:', error);
      const errorMsg = error.response?.data?.error || error.message || 'Failed to update ad';
      toast.error(errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  if (!user || loadingAd) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <Loader2 className="w-8 h-8 animate-spin mx-auto text-emerald-600" />
        <p className="mt-4 text-slate-600">Loading...</p>
      </div>
    );
  }

  if (!ad) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <h2 className="text-xl font-bold text-slate-800 mb-4">Ad not found</h2>
        <button onClick={() => navigate(-1)} className="text-emerald-600 hover:underline">
          Go back
        </button>
      </div>
    );
  }

  // Check ownership
  if (ad.seller_id !== user.id && user.role !== 'admin') {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <h2 className="text-xl font-bold text-slate-800 mb-4">Not authorized</h2>
        <p className="text-slate-600">You can only edit your own ads.</p>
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
        <h1 className="text-2xl md:text-3xl font-bold text-slate-800 mb-2">Edit Ad</h1>
        <p className="text-slate-600">Update your listing details</p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 md:p-8">
        <AdForm ad={ad} onSubmit={handleSubmit} isLoading={isLoading} />
      </div>
    </div>
  );
}
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Sparkles, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import PromotionOptions, { promotionPlans } from '@/components/promotion/PromotionOptions';
import PaymentModal from '@/components/forms/PaymentModal';

export default function PromoteAd() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const urlParams = new URLSearchParams(window.location.search);
  const adId = urlParams.get('id');

  const [user, setUser] = useState(null);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [selectedPlanData, setSelectedPlanData] = useState(null);
  const [showPayment, setShowPayment] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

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

  const { data: ad, isLoading } = useQuery({
    queryKey: ['ad', adId],
    queryFn: async () => {
      const ads = await base44.entities.Ad.filter({ id: adId });
      if (ads.length === 0) throw new Error('Ad not found');
      return ads[0];
    },
    enabled: !!adId && !!user
  });

  const promoteMutation = useMutation({
    mutationFn: async (paymentData) => {
      setIsProcessing(true);

      // Create payment record
      const payment = await base44.entities.Payment.create({
        ad_id: adId,
        user_id: user.id,
        amount: selectedPlanData.price,
        plan: selectedPlan,
        payment_method: paymentData.method,
        phone_number: paymentData.phone,
        status: 'pending',
        notes: `Promotion: ${selectedPlanData.name}`
      });

      // Update ad immediately (admin can reverse if payment rejected)
      const updates = {};
      const now = new Date().toISOString();

      if (selectedPlan === 'boost' || selectedPlan === 'combo') {
        updates.boosted_at = now;
      }

      if (selectedPlan === 'urgent' || selectedPlan === 'combo') {
        updates.is_urgent = true;
      }

      await base44.entities.Ad.update(adId, updates);

      // Notify user
      await base44.entities.Notification.create({
        user_id: user.id,
        type: 'payment',
        title: '⚡ Promotion Activated!',
        message: `Your "${ad.title}" has been promoted with ${selectedPlanData.name}`,
        link: `/AdDetails?id=${adId}`
      });

      return payment;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ad', adId] });
      queryClient.invalidateQueries({ queryKey: ['user-ads'] });
      setIsProcessing(false);
      toast.success('Promotion activated successfully!');
      
      // Redirect to ad details
      setTimeout(() => {
        navigate(createPageUrl('AdDetails') + `?id=${adId}`);
      }, 1500);
    },
    onError: (error) => {
      setIsProcessing(false);
      toast.error('Failed to process promotion');
    }
  });

  const handleSelectPlan = (planKey, planData) => {
    setSelectedPlan(planKey);
    setSelectedPlanData(planData);
  };

  const handleProceedToPayment = () => {
    if (!selectedPlan) {
      toast.error('Please select a promotion plan');
      return;
    }
    setShowPayment(true);
  };

  const handlePaymentSubmit = (paymentData) => {
    promoteMutation.mutate(paymentData);
    setShowPayment(false);
  };

  if (!user || isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <div className="animate-spin w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full mx-auto" />
      </div>
    );
  }

  if (!ad) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <h2 className="text-2xl font-bold text-slate-800 mb-4">Ad not found</h2>
        <Button onClick={() => navigate(createPageUrl('Dashboard'))}>
          Go to Dashboard
        </Button>
      </div>
    );
  }

  if (ad.created_by !== user.email) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <h2 className="text-2xl font-bold text-slate-800 mb-4">Unauthorized</h2>
        <p className="text-slate-600 mb-6">You can only promote your own ads</p>
        <Button onClick={() => navigate(createPageUrl('Dashboard'))}>
          Go to Dashboard
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <button 
        onClick={() => navigate(-1)} 
        className="flex items-center gap-2 text-slate-600 hover:text-slate-800 mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Back
      </button>

      <div className="text-center mb-12">
        <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-2xl mb-4">
          <Sparkles className="w-8 h-8 text-white" />
        </div>
        <h1 className="text-3xl font-bold text-slate-800 mb-2">Promote Your Ad</h1>
        <p className="text-slate-600 max-w-2xl mx-auto">
          Boost your ad's visibility and get more views with our promotion options
        </p>
      </div>

      {/* Ad Preview */}
      <div className="bg-white rounded-2xl border border-slate-100 p-6 mb-8">
        <div className="flex items-start gap-4">
          <div className="w-20 h-20 rounded-xl overflow-hidden bg-slate-100 flex-shrink-0">
            {ad.images?.[0] && (
              <img src={ad.images[0]} alt="" className="w-full h-full object-cover" />
            )}
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-slate-800 mb-1">{ad.title}</h3>
            <p className="text-emerald-600 font-semibold">
              {new Intl.NumberFormat('fr-CM').format(ad.price)} CFA
            </p>
            <div className="flex gap-2 mt-2">
              {ad.is_urgent && (
                <span className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded-full">
                  Currently Urgent
                </span>
              )}
              {ad.boosted_at && (
                <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full">
                  Currently Boosted
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Promotion Plans */}
      <PromotionOptions 
        onSelect={handleSelectPlan}
        selectedPlan={selectedPlan}
      />

      {/* Action Button */}
      {selectedPlan && (
        <div className="mt-8 text-center">
          <Button
            onClick={handleProceedToPayment}
            disabled={isProcessing}
            className="bg-emerald-600 hover:bg-emerald-700 px-12 h-14 text-lg"
          >
            {isProcessing ? (
              <>
                <div className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full mr-2" />
                Processing...
              </>
            ) : (
              <>
                <CheckCircle2 className="w-5 h-5 mr-2" />
                Proceed to Payment
              </>
            )}
          </Button>
        </div>
      )}

      {/* Payment Modal */}
      {showPayment && selectedPlanData && (
        <PaymentModal
          isOpen={showPayment}
          onClose={() => setShowPayment(false)}
          onSubmit={handlePaymentSubmit}
          amount={selectedPlanData.price}
          plan={selectedPlanData.name}
        />
      )}
    </div>
  );
}
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, AlertCircle, MapPin, DollarSign, Phone, Mail } from 'lucide-react';
import { toast } from 'sonner';

const formatPrice = (price) => {
  if (!price) return 'Contact for price';
  return new Intl.NumberFormat('fr-CM', {
    style: 'decimal',
    maximumFractionDigits: 0
  }).format(price) + ' CFA';
};

export default function ClaimAd() {
  const urlParams = new URLSearchParams(window.location.search);
  const adId = urlParams.get('id');
  const navigate = useNavigate();
  const [claimForm, setClaimForm] = useState({
    name: '',
    email: '',
    whatsapp: ''
  });

  const { data: ad, isLoading, error } = useQuery({
    queryKey: ['claim-ad', adId],
    queryFn: async () => {
      if (!adId) throw new Error('No ad ID provided');
      const ads = await base44.entities.Ad.filter({ id: adId });
      if (ads.length === 0) throw new Error('Ad not found');
      return ads[0];
    },
    enabled: !!adId,
    retry: 1
  });

  const claimMutation = useMutation({
    mutationFn: async () => {
      // Validate form
      if (!claimForm.name.trim()) {
        throw new Error('Please enter your name');
      }
      if (!claimForm.whatsapp.trim()) {
        throw new Error('Please enter your WhatsApp number');
      }

      // Clean and verify WhatsApp number
      const cleanInput = claimForm.whatsapp.replace(/\s+/g, '').replace(/\+/g, '').replace(/-/g, '');
      const cleanAdWhatsapp = ad.whatsapp.replace(/\s+/g, '').replace(/\+/g, '').replace(/-/g, '');
      
      if (cleanInput !== cleanAdWhatsapp) {
        throw new Error(`WhatsApp number does not match. Please enter: ${ad.whatsapp}`);
      }

      // Update the ad with claim info
      const result = await base44.entities.Ad.update(ad.id, {
        claimed_at: new Date().toISOString(),
        seller_name: claimForm.name,
        seller_email: claimForm.email || ad.seller_email,
        claimable: false,
        whatsapp: claimForm.whatsapp
      });

      return result;
    },
    onSuccess: () => {
      toast.success('Ad claimed successfully! You can now manage this ad.');
      setTimeout(() => {
        navigate(createPageUrl('AdDetails') + `?id=${ad.id}`);
      }, 1500);
    },
    onError: (error) => {
      console.error('Claim error:', error);
      toast.error(error.message || 'Failed to claim ad. Please try again.');
    }
  });

  if (!adId) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-slate-800 mb-2">Invalid Link</h2>
        <p className="text-slate-600 mb-6">No ad ID provided in the link.</p>
        <Button onClick={() => navigate(createPageUrl('Home'))}>Go to Home</Button>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <div className="animate-spin w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full mx-auto" />
        <p className="mt-4 text-slate-600">Loading ad details...</p>
      </div>
    );
  }

  if (error || !ad) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-slate-800 mb-2">Ad Not Found</h2>
        <p className="text-slate-600 mb-6">
          {error?.message || 'This ad does not exist or you do not have permission to view it.'}
        </p>
        <Button onClick={() => navigate(createPageUrl('Home'))}>Go to Home</Button>
      </div>
    );
  }

  if (!ad.claimable) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <AlertCircle className="w-16 h-16 text-orange-500 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-slate-800 mb-2">Ad Already Claimed</h2>
        <p className="text-slate-600 mb-6">This ad has already been claimed by its owner.</p>
        <Button onClick={() => navigate(createPageUrl('AdDetails') + `?id=${ad.id}`)}>
          View Ad
        </Button>
      </div>
    );
  }

  const media = ad.media?.[0] || (ad.images?.[0] ? { url: ad.images[0], type: 'image' } : null);

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
        {/* Header */}
        <div className="bg-emerald-600 text-white p-6">
          <h1 className="text-2xl md:text-3xl font-bold mb-2">Claim Your Ad</h1>
          <p className="text-emerald-100">
            An admin posted this ad on your behalf. Review the details and claim ownership.
          </p>
        </div>

        {/* Ad Preview */}
        <div className="p-6 border-b border-slate-200">
          <h2 className="text-lg font-semibold text-slate-800 mb-4">Ad Details</h2>
          
          <div className="grid md:grid-cols-2 gap-6">
            {/* Image */}
            {media && (
              <div className="aspect-[4/3] bg-slate-100 rounded-xl overflow-hidden">
                {media.type === 'video' ? (
                  <video src={media.url} className="w-full h-full object-cover" controls />
                ) : (
                  <img src={media.url} alt={ad.title} className="w-full h-full object-cover" />
                )}
              </div>
            )}

            {/* Details */}
            <div className="space-y-4">
              <div>
                <h3 className="text-xl font-bold text-slate-800 mb-2">{ad.title}</h3>
                <Badge className="bg-emerald-100 text-emerald-800">{ad.category}</Badge>
              </div>

              <div className="flex items-center gap-2 text-slate-600">
                <DollarSign className="w-5 h-5" />
                <span className="font-semibold text-emerald-600">{formatPrice(ad.price)}</span>
                {ad.price_negotiable && (
                  <span className="text-sm text-slate-500">(Negotiable)</span>
                )}
              </div>

              <div className="flex items-center gap-2 text-slate-600">
                <MapPin className="w-5 h-5" />
                <span>{ad.quarter}, {ad.town}, {ad.city}</span>
              </div>

              <div className="flex items-center gap-2 text-slate-600">
                <Phone className="w-5 h-5" />
                <span>{ad.whatsapp}</span>
              </div>

              {ad.seller_email && (
                <div className="flex items-center gap-2 text-slate-600">
                  <Mail className="w-5 h-5" />
                  <span>{ad.seller_email}</span>
                </div>
              )}

              <div className="bg-slate-50 rounded-xl p-4 mt-4">
                <p className="text-sm text-slate-600">{ad.description}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Claim Form */}
        <div className="p-6">
          <h2 className="text-lg font-semibold text-slate-800 mb-4">Verify & Claim</h2>
          
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6">
            <p className="text-sm text-blue-800">
              <strong>To claim this ad:</strong> Fill in your details below. Your WhatsApp number must match the one on the ad.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <Label htmlFor="name">Your Name *</Label>
              <Input
                id="name"
                type="text"
                placeholder="Enter your full name"
                value={claimForm.name}
                onChange={(e) => setClaimForm({...claimForm, name: e.target.value})}
                className="mt-2"
              />
            </div>

            <div>
              <Label htmlFor="email">Email (optional)</Label>
              <Input
                id="email"
                type="email"
                placeholder="Enter your email"
                value={claimForm.email}
                onChange={(e) => setClaimForm({...claimForm, email: e.target.value})}
                className="mt-2"
              />
            </div>

            <div>
              <Label htmlFor="whatsapp">WhatsApp Number *</Label>
              <Input
                id="whatsapp"
                type="tel"
                placeholder="Enter your WhatsApp number"
                value={claimForm.whatsapp}
                onChange={(e) => setClaimForm({...claimForm, whatsapp: e.target.value})}
                className="mt-2"
              />
              <p className="text-xs text-slate-500 mt-1">
                This must match the WhatsApp number on the ad: {ad.whatsapp}
              </p>
            </div>

            <Button
              onClick={() => claimMutation.mutate()}
              disabled={!claimForm.name || !claimForm.whatsapp || claimMutation.isPending}
              className="w-full h-12 text-lg bg-emerald-600 hover:bg-emerald-700"
            >
              {claimMutation.isPending ? (
                'Claiming...'
              ) : (
                <>
                  <CheckCircle className="w-5 h-5 mr-2" />
                  Claim This Ad
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
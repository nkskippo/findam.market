import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { ShieldCheck, CheckCircle, AlertCircle, Clock, Shield } from 'lucide-react';
import { toast } from 'sonner';

export default function VerificationRequest({ user }) {
  const queryClient = useQueryClient();
  
  const requestVerificationMutation = useMutation({
    mutationFn: async () => {
      await base44.auth.updateMe({
        verification_status: 'pending',
        verification_requested_at: new Date().toISOString()
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['user']);
      toast.success('Verification request submitted! We\'ll review it within 24 hours.');
    },
    onError: () => {
      toast.error('Failed to submit request');
    }
  });

  // Check requirements
  const hasWhatsApp = !!user?.whatsapp;
  const hasCity = !!user?.city;
  const hasShopName = !!user?.shop_name;
  const hasShopLogo = !!user?.shop_logo;
  
  const allRequirementsMet = hasWhatsApp && hasCity && hasShopName && hasShopLogo;
  
  const status = user?.verification_status;
  
  // Already verified
  if (status === 'approved') {
    const isIDVerified = user?.verification_level === 2;
    return (
      <Card className={`p-6 ${isIDVerified ? 'bg-blue-50 border-blue-200' : 'bg-emerald-50 border-emerald-200'}`}>
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className={`w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0 ${isIDVerified ? 'bg-blue-100' : 'bg-emerald-100'}`}>
              <ShieldCheck className={`w-6 h-6 ${isIDVerified ? 'text-blue-600' : 'text-emerald-600'}`} />
            </div>
            <div className="flex-1">
              <h3 className={`font-semibold mb-1 ${isIDVerified ? 'text-blue-900' : 'text-emerald-900'}`}>
                {isIDVerified ? '🛡️ ID Verified Seller' : 'Verified Seller'}
              </h3>
              <p className={`text-sm ${isIDVerified ? 'text-blue-700' : 'text-emerald-700'}`}>
                {isIDVerified 
                  ? 'Your account is verified with ID card. Highest trust level.' 
                  : 'Your account is verified. Buyers can trust your listings.'}
              </p>
            </div>
          </div>
          {!isIDVerified && (
            <Link to={createPageUrl('VerifyID')}>
              <Button size="sm" className="bg-blue-600 hover:bg-blue-700">
                <Shield className="w-4 h-4 mr-2" />
                Upgrade to ID
              </Button>
            </Link>
          )}
        </div>
      </Card>
    );
  }
  
  // Pending review
  if (status === 'pending') {
    return (
      <Card className="p-6 bg-blue-50 border-blue-200">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
            <Clock className="w-6 h-6 text-blue-600" />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-blue-900 mb-1">Verification Pending</h3>
            <p className="text-sm text-blue-700 mb-2">
              We're reviewing your verification request. This usually takes 24 hours.
            </p>
            <p className="text-xs text-blue-600">
              Requested {new Date(user.verification_requested_at).toLocaleDateString()}
            </p>
          </div>
        </div>
      </Card>
    );
  }
  
  // Rejected
  if (status === 'rejected') {
    return (
      <Card className="p-6 bg-red-50 border-red-200">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
            <AlertCircle className="w-6 h-6 text-red-600" />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-red-900 mb-1">Verification Declined</h3>
            <p className="text-sm text-red-700 mb-3">
              Your verification request was not approved. Please ensure all requirements are met and try again.
            </p>
            <Button 
              onClick={() => requestVerificationMutation.mutate()}
              disabled={!allRequirementsMet || requestVerificationMutation.isPending}
              size="sm"
            >
              Request Again
            </Button>
          </div>
        </div>
      </Card>
    );
  }
  
  // Not requested yet
  return (
    <Card className="p-6">
      <div className="flex items-start gap-4 mb-4">
        <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center flex-shrink-0">
          <ShieldCheck className="w-6 h-6 text-slate-600" />
        </div>
        <div className="flex-1">
          <h3 className="font-semibold text-slate-900 mb-1">Get Verified</h3>
          <p className="text-sm text-slate-600 mb-4">
            Verified sellers get a trust badge and appear higher in search results.
          </p>
          
          {/* Two verification options */}
          <div className="space-y-3 mb-4">
            <div className="border border-emerald-200 rounded-lg p-3 bg-emerald-50">
              <div className="flex items-start justify-between gap-2 mb-2">
                <div>
                  <h4 className="font-semibold text-emerald-900 text-sm">✅ Basic Verification</h4>
                  <p className="text-xs text-emerald-700">SMS verification - Get green badge</p>
                </div>
              </div>
              <Link to={createPageUrl('VerifySeller')}>
                <Button size="sm" className="w-full bg-emerald-600 hover:bg-emerald-700 mt-2">
                  <ShieldCheck className="w-4 h-4 mr-2" />
                  Start SMS Verification
                </Button>
              </Link>
            </div>

            <div className="border border-blue-200 rounded-lg p-3 bg-blue-50">
              <div className="flex items-start justify-between gap-2 mb-2">
                <div>
                  <h4 className="font-semibold text-blue-900 text-sm">🛡️ ID Verification</h4>
                  <p className="text-xs text-blue-700">Upload ID card - Get blue badge (highest trust)</p>
                </div>
              </div>
              <Link to={createPageUrl('VerifyID')}>
                <Button size="sm" className="w-full bg-blue-600 hover:bg-blue-700 mt-2">
                  <Shield className="w-4 h-4 mr-2" />
                  Upload ID Document
                </Button>
              </Link>
            </div>
          </div>
          
          <p className="text-xs text-slate-500">
            💡 Tip: Start with SMS verification, then upgrade to ID verification for maximum trust
          </p>
        </div>
      </div>
    </Card>
  );
}
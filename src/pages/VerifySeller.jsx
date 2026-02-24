import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Shield, CheckCircle, Clock, Loader2, Sparkles, Phone, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

export default function VerifySeller() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [countdown, setCountdown] = useState(0);

  useEffect(() => {
    loadUser();
  }, []);

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  const loadUser = async () => {
    try {
      const u = await base44.auth.me();
      setUser(u);
      if (u.phone) {
        setPhoneNumber(u.phone);
      }
    } catch (e) {
      base44.auth.redirectToLogin(window.location.href);
    }
  };

  const sendCodeMutation = useMutation({
    mutationFn: async () => {
      const response = await base44.functions.invoke('sendVerificationSMS', { 
        phone_number: phoneNumber 
      });
      return response.data;
    },
    onSuccess: (data) => {
      setCodeSent(true);
      setCountdown(60);
      toast.success('Verification code sent to your phone!');
      // Show test code in development
      if (data.test_mode && data.code) {
        toast.info(`Test code: ${data.code}`, { duration: 10000 });
      }
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to send verification code');
    }
  });

  const verifyCodeMutation = useMutation({
    mutationFn: async () => {
      const response = await base44.functions.invoke('verifyPhoneCode', { 
        code: verificationCode 
      });
      return response.data;
    },
    onSuccess: () => {
      toast.success('🎉 You are now a verified seller!');
      queryClient.invalidateQueries({ queryKey: ['user'] });
      setTimeout(() => {
        navigate(createPageUrl('Dashboard'));
      }, 1500);
    },
    onError: (error) => {
      toast.error(error.message || 'Invalid verification code');
    }
  });

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  if (user.is_verified && user.phone_verified) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center">
          <CheckCircle className="w-10 h-10 text-white" />
        </div>
        <h1 className="text-2xl font-bold text-slate-800 mb-4">You're Verified! 🎉</h1>
        <p className="text-slate-600 mb-2">
          Your seller account is verified. Buyers will see a verified badge on your profile and ads.
        </p>
        <p className="text-sm text-emerald-600 font-medium mb-8">
          ✨ Free verification - Premium feature for early users!
        </p>
        <div className="flex gap-3 justify-center">
          <Button onClick={() => navigate(createPageUrl('Dashboard'))}>
            Go to Dashboard
          </Button>
          <Button variant="outline" onClick={() => navigate(createPageUrl('PostAd'))}>
            Post an Ad
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <h1 className="text-2xl md:text-3xl font-bold text-slate-800 mb-2">Become a Verified Seller</h1>
      <p className="text-slate-600 mb-2">
        Get verified via SMS to build trust with buyers
      </p>
      <div className="inline-flex items-center gap-2 bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-full text-sm font-medium mb-8">
        <Sparkles className="w-4 h-4" />
        Free for early users!
      </div>

      {/* Benefits */}
      <div className="bg-white rounded-2xl border border-slate-100 p-6 mb-6">
        <h3 className="font-semibold text-slate-800 mb-4">Why Get Verified?</h3>
        <ul className="space-y-3">
          <li className="flex items-start gap-3">
            <div className="w-5 h-5 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0 mt-0.5">
              <Check className="w-3 h-3 text-emerald-600" />
            </div>
            <span className="text-slate-600">Build trust with potential buyers</span>
          </li>
          <li className="flex items-start gap-3">
            <div className="w-5 h-5 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0 mt-0.5">
              <Check className="w-3 h-3 text-emerald-600" />
            </div>
            <span className="text-slate-600">Stand out with a verified badge on your ads</span>
          </li>
          <li className="flex items-start gap-3">
            <div className="w-5 h-5 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0 mt-0.5">
              <Check className="w-3 h-3 text-emerald-600" />
            </div>
            <span className="text-slate-600">Increase your sales and credibility</span>
          </li>
          <li className="flex items-start gap-3">
            <div className="w-5 h-5 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0 mt-0.5">
              <Check className="w-3 h-3 text-emerald-600" />
            </div>
            <span className="text-slate-600">Takes only 2 minutes via SMS</span>
          </li>
        </ul>
      </div>

      {/* Verification Form */}
      <div className="bg-white rounded-2xl border border-slate-100 p-6">
        <h3 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
          <Phone className="w-5 h-5 text-emerald-600" />
          Verify Your Phone Number
        </h3>

        {!codeSent ? (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Phone Number
              </label>
              <Input
                type="tel"
                placeholder="+237 6XX XXX XXX"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                className="text-lg"
              />
              <p className="text-xs text-slate-500 mt-2">
                Enter your phone number with country code (e.g., +237 for Cameroon)
              </p>
            </div>

            <Button
              onClick={() => sendCodeMutation.mutate()}
              disabled={!phoneNumber || sendCodeMutation.isPending}
              className="w-full bg-emerald-600 hover:bg-emerald-700"
            >
              {sendCodeMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Phone className="w-4 h-4 mr-2" />
                  Send Verification Code
                </>
              )}
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 mb-4">
              <p className="text-sm text-emerald-800">
                📱 We sent a 6-digit code to <strong>{phoneNumber}</strong>
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Verification Code
              </label>
              <Input
                type="text"
                placeholder="123456"
                value={verificationCode}
                onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                className="text-lg text-center tracking-widest"
                maxLength={6}
              />
            </div>

            <Button
              onClick={() => verifyCodeMutation.mutate()}
              disabled={verificationCode.length !== 6 || verifyCodeMutation.isPending}
              className="w-full bg-emerald-600 hover:bg-emerald-700"
            >
              {verifyCodeMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Verifying...
                </>
              ) : (
                <>
                  <Shield className="w-4 h-4 mr-2" />
                  Verify & Get Badge
                </>
              )}
            </Button>

            <div className="flex items-center justify-between text-sm">
              <button
                onClick={() => {
                  setCodeSent(false);
                  setVerificationCode('');
                }}
                className="text-slate-600 hover:text-slate-800"
              >
                Change number
              </button>
              <button
                onClick={() => sendCodeMutation.mutate()}
                disabled={countdown > 0 || sendCodeMutation.isPending}
                className="text-emerald-600 hover:text-emerald-700 disabled:text-slate-400 disabled:cursor-not-allowed"
              >
                {countdown > 0 ? `Resend in ${countdown}s` : 'Resend code'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Free Badge Notice */}
      <div className="mt-6 bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl p-4 border border-purple-100">
        <div className="flex items-start gap-3">
          <Sparkles className="w-5 h-5 text-purple-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-slate-800 mb-1">Limited Time Offer</p>
            <p className="text-sm text-slate-600">
              Verification is <strong>100% free</strong> for our early community members. 
              This premium feature will be paid in the future as we grow!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
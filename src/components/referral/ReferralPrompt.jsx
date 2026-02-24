import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Gift, X } from 'lucide-react';
import { toast } from 'sonner';

export default function ReferralPrompt() {
  const [show, setShow] = useState(false);
  const [code, setCode] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    checkReferralStatus();
  }, []);

  const checkReferralStatus = async () => {
    try {
      const user = await base44.auth.me();
      const urlParams = new URLSearchParams(window.location.search);
      const refCode = urlParams.get('ref');

      if (!user.referred_by && refCode) {
        setCode(refCode);
        setShow(true);
      }
    } catch (e) {
      // Not logged in
    }
  };

  const handleSubmit = async () => {
    if (!code.trim()) {
      toast.error('Please enter a referral code');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await base44.functions.invoke('trackReferral', { referral_code: code.trim() });
      
      if (response.data.success) {
        toast.success(`Welcome! Referred by ${response.data.referrer_name}`);
        setShow(false);
      } else {
        toast.error(response.data.message || 'Invalid referral code');
      }
    } catch (error) {
      toast.error('Failed to apply referral code');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!show) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 max-w-sm">
      <Card className="p-4 shadow-xl border-2 border-emerald-200 bg-gradient-to-br from-emerald-50 to-white">
        <button 
          onClick={() => setShow(false)}
          className="absolute top-2 right-2 text-slate-400 hover:text-slate-600"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-start gap-3 mb-3">
          <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
            <Gift className="w-5 h-5 text-emerald-600" />
          </div>
          <div>
            <h3 className="font-bold text-slate-800">Got a Referral Code?</h3>
            <p className="text-sm text-slate-600">Enter it to help your friend earn rewards!</p>
          </div>
        </div>

        <div className="space-y-2">
          <Input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="Enter code"
            className="font-mono"
          />
          <div className="flex gap-2">
            <Button 
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="flex-1 bg-emerald-600 hover:bg-emerald-700"
              size="sm"
            >
              {isSubmitting ? 'Applying...' : 'Apply Code'}
            </Button>
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => setShow(false)}
            >
              Skip
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
import React, { useState, useEffect } from 'react';
import { Check, Loader2, Smartphone, Star, Zap, Building } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const plans = [
  {
    id: 'free',
    name: 'Free',
    price: 0,
    originalPrice: 0,
    duration: '7 days',
    features: ['Basic visibility', '7 days listing', 'WhatsApp contact'],
    icon: Check,
    color: 'bg-slate-100 text-slate-600 border-slate-200'
  },
  {
    id: 'standard',
    name: 'Standard',
    price: 0,
    originalPrice: 500,
    duration: '14 days',
    features: ['Extended visibility', '14 days listing', 'WhatsApp contact', 'Priority support'],
    icon: Zap,
    color: 'bg-blue-50 text-blue-600 border-blue-200'
  },
  {
    id: 'featured',
    name: 'Featured',
    price: 0,
    originalPrice: 2000,
    duration: '30 days',
    features: ['Top of category', 'Highlighted badge', '30 days listing', 'Premium support'],
    icon: Star,
    color: 'bg-orange-50 text-orange-600 border-orange-200',
    popular: true
  },
  {
    id: 'business',
    name: 'Business Monthly',
    price: 0,
    originalPrice: 5000,
    duration: '30 days',
    features: ['Unlimited ads', 'Priority placement', 'Business badge', 'VIP support'],
    icon: Building,
    color: 'bg-emerald-50 text-emerald-600 border-emerald-200'
  }
];

export default function PaymentModal({ open, onClose, onSubmit, isLoading, preSelectedPlan }) {
  const [selectedPlan, setSelectedPlan] = useState(preSelectedPlan || 'free');
  const [paymentMethod, setPaymentMethod] = useState('mtn_momo');
  const [phoneNumber, setPhoneNumber] = useState('');

  useEffect(() => {
    if (preSelectedPlan) {
      setSelectedPlan(preSelectedPlan);
    }
  }, [preSelectedPlan]);

  const plan = plans.find(p => p.id === selectedPlan);
  const requiresPayment = selectedPlan !== 'free';

  const handleSubmit = () => {
    if (isLoading) return; // Prevent double submission
    
    if (!selectedPlan) {
      return;
    }

    onSubmit({
      plan: selectedPlan,
      paymentMethod: requiresPayment ? paymentMethod : null,
      phoneNumber: requiresPayment ? phoneNumber : null
    });
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl">Select Your Ad Plan</DialogTitle>
        </DialogHeader>

        {/* Early User Banner */}
        <div className="bg-gradient-to-r from-emerald-500 to-teal-500 text-white p-4 rounded-xl text-center">
          <p className="font-bold text-lg">🎉 All Plans FREE for Early Users!</p>
          <p className="text-sm text-emerald-50 mt-1">Choose any plan at no cost - limited time offer</p>
        </div>

        <div className="space-y-4 mt-4">
          {/* Plans */}
          <div className="grid gap-3">
            {plans.map((p) => (
              <div
                key={p.id}
                onClick={() => setSelectedPlan(p.id)}
                className={`relative p-4 rounded-xl border-2 cursor-pointer transition-all ${
                  selectedPlan === p.id 
                    ? 'border-emerald-500 bg-emerald-50' 
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                {p.popular && (
                  <span className="absolute -top-2 right-4 bg-orange-500 text-white text-xs px-2 py-0.5 rounded-full">
                    Most Popular
                  </span>
                )}
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${p.color}`}>
                      <p.icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-semibold">{p.name}</h4>
                      <p className="text-sm text-slate-500">{p.duration}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-emerald-600">FREE</p>
                    {p.originalPrice > 0 && (
                      <p className="text-sm text-slate-400 line-through">{p.originalPrice.toLocaleString()} CFA</p>
                    )}
                  </div>
                </div>
                <ul className="mt-3 space-y-1">
                  {p.features.map((f, i) => (
                    <li key={i} className="text-sm text-slate-600 flex items-center gap-2">
                      <Check className="w-3 h-3 text-emerald-500" />
                      {f}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>



          <Button 
            onClick={handleSubmit}
            className="w-full h-12 bg-emerald-600 hover:bg-emerald-700"
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <Check className="w-5 h-5 mr-2" />
                Post Ad with {plan.name} Plan - FREE
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
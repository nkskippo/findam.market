import React, { useState, useEffect } from 'react';
import { X, ArrowRight, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { base44 } from '@/api/base44Client';
import { createPageUrl } from '@/utils';

export default function WelcomeGuide() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [user, setUser] = useState(null);

  useEffect(() => {
    checkFirstVisit();
  }, []);

  const checkFirstVisit = async () => {
    try {
      const u = await base44.auth.me();
      setUser(u);
      // Don't show for logged-in users
      return;
    } catch (e) {
      // Check if this is first visit
      const hasVisited = localStorage.getItem('findam_visited');
      if (!hasVisited) {
        setTimeout(() => setOpen(true), 1000); // Show after 1 second
        localStorage.setItem('findam_visited', 'true');
      }
    }
  };

  const handleSignup = () => {
    base44.auth.redirectToLogin(createPageUrl('PostAd'));
  };

  const handleClose = () => {
    setOpen(false);
  };

  const steps = [
    {
      title: '👋 Welcome to FindAm!',
      content: 'Your local marketplace for buying and selling anything in Cameroon. Post ads for free and connect with buyers on WhatsApp.',
      action: 'Get Started',
    },
    {
      title: '📝 How It Works',
      content: (
        <div className="space-y-3">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
              <span className="text-emerald-600 font-bold">1</span>
            </div>
            <div>
              <p className="font-medium text-slate-800">Create Free Account</p>
              <p className="text-sm text-slate-600">Sign up in seconds, no payment needed</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
              <span className="text-emerald-600 font-bold">2</span>
            </div>
            <div>
              <p className="font-medium text-slate-800">Post Your Ad</p>
              <p className="text-sm text-slate-600">Add photos, price, and description</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
              <span className="text-emerald-600 font-bold">3</span>
            </div>
            <div>
              <p className="font-medium text-slate-800">Get Customers</p>
              <p className="text-sm text-slate-600">Buyers contact you directly on WhatsApp</p>
            </div>
          </div>
        </div>
      ),
      action: 'Continue',
    },
    {
      title: '🎉 Ready to Start?',
      content: (
        <div className="space-y-4">
          <p className="text-slate-600">
            Create your free account now to start posting ads and reaching thousands of buyers across Cameroon.
          </p>
          <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle className="w-5 h-5 text-emerald-600" />
              <span className="font-medium text-emerald-800">100% Free Forever</span>
            </div>
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle className="w-5 h-5 text-emerald-600" />
              <span className="font-medium text-emerald-800">No Credit Card Required</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-emerald-600" />
              <span className="font-medium text-emerald-800">Direct WhatsApp Contact</span>
            </div>
          </div>
        </div>
      ),
      action: 'Create Free Account',
      final: true,
    },
  ];

  const currentStep = steps[step - 1];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-lg">
        <button
          onClick={handleClose}
          className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 disabled:pointer-events-none"
        >
          <X className="h-4 w-4" />
          <span className="sr-only">Close</span>
        </button>

        <DialogHeader>
          <DialogTitle className="text-2xl">{currentStep.title}</DialogTitle>
        </DialogHeader>

        <div className="py-4">
          {typeof currentStep.content === 'string' ? (
            <p className="text-slate-600 text-lg leading-relaxed">{currentStep.content}</p>
          ) : (
            currentStep.content
          )}
        </div>

        <div className="flex items-center justify-between pt-4 border-t">
          <div className="flex gap-1">
            {steps.map((_, idx) => (
              <div
                key={idx}
                className={`h-2 rounded-full transition-all ${
                  idx + 1 === step
                    ? 'w-8 bg-emerald-600'
                    : idx + 1 < step
                    ? 'w-2 bg-emerald-600'
                    : 'w-2 bg-slate-200'
                }`}
              />
            ))}
          </div>

          <div className="flex gap-2">
            {step > 1 && (
              <Button variant="ghost" onClick={() => setStep(step - 1)}>
                Back
              </Button>
            )}
            <Button
              onClick={() => {
                if (currentStep.final) {
                  handleSignup();
                } else {
                  setStep(step + 1);
                }
              }}
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              {currentStep.action}
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        </div>

        <button
          onClick={handleClose}
          className="text-sm text-slate-500 hover:text-slate-700 text-center w-full mt-2"
        >
          Skip for now
        </button>
      </DialogContent>
    </Dialog>
  );
}
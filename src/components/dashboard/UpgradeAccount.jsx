import React, { useState } from 'react';
import { Store, Briefcase, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import EnableSellerForm from './EnableSellerForm';
import EnableServiceProviderForm from './EnableServiceProviderForm';

export default function UpgradeAccount({ user, onUpgradeComplete }) {
  const [showSellerDialog, setShowSellerDialog] = useState(false);
  const [showServiceDialog, setShowServiceDialog] = useState(false);

  const isBuyer = !user.account_type || user.account_type === 'buyer';
  const isSeller = user.account_type === 'seller';
  const isServiceProvider = user.account_type === 'service_provider';

  const handleSuccess = () => {
    setShowSellerDialog(false);
    setShowServiceDialog(false);
    onUpgradeComplete();
  };

  // Already upgraded - show current status
  if (user.account_type && !isBuyer) {
    return (
      <div className="bg-white rounded-xl shadow-md p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center">
            <CheckCircle className="w-5 h-5 text-emerald-600" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-900">Account Active</h3>
            <p className="text-sm text-slate-600">
              {isSeller && 'You have a Seller account'}
              {isServiceProvider && 'You have a Service Provider account'}
            </p>
          </div>
        </div>
        <div className="bg-slate-50 rounded-lg p-4">
          <p className="text-sm text-slate-600">
            {isSeller && 'You can create your shop, upload products, and manage your listings.'}
            {isServiceProvider && 'You can post service offerings and showcase your portfolio.'}
          </p>
          <p className="text-xs text-slate-500 mt-2">
            Need to change account type? Contact admin support.
          </p>
        </div>
      </div>
    );
  }

  // Buyer - show upgrade options
  return (
    <>
      <div className="bg-white rounded-xl shadow-md p-6">
        <h3 className="text-lg font-semibold text-slate-900 mb-2">Upgrade Your Account</h3>
        <p className="text-sm text-slate-600 mb-6">
          Start selling products or offering professional services on FindAm
        </p>

        <div className="grid md:grid-cols-2 gap-4">
          {/* Seller Option */}
          <div className="border border-slate-200 rounded-xl p-4 hover:border-emerald-300 transition-colors">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center">
                <Store className="w-6 h-6 text-emerald-600" />
              </div>
              <div>
                <h4 className="font-semibold text-slate-900">Seller Account</h4>
                <p className="text-xs text-slate-500">Sell physical products</p>
              </div>
            </div>
            <ul className="space-y-2 mb-4">
              <li className="text-sm text-slate-600 flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                Create your own shop
              </li>
              <li className="text-sm text-slate-600 flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                Upload unlimited products
              </li>
              <li className="text-sm text-slate-600 flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                Product grid & pricing
              </li>
              <li className="text-sm text-slate-600 flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                WhatsApp direct sales
              </li>
            </ul>
            <Button 
              onClick={() => setShowSellerDialog(true)}
              className="w-full bg-emerald-600 hover:bg-emerald-700"
            >
              Enable Seller Account
            </Button>
          </div>

          {/* Service Provider Option */}
          <div className="border border-slate-200 rounded-xl p-4 hover:border-purple-300 transition-colors">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-12 h-12 rounded-xl bg-purple-100 flex items-center justify-center">
                <Briefcase className="w-6 h-6 text-purple-600" />
              </div>
              <div>
                <h4 className="font-semibold text-slate-900">Service Provider</h4>
                <p className="text-xs text-slate-500">Offer professional services</p>
              </div>
            </div>
            <ul className="space-y-2 mb-4">
              <li className="text-sm text-slate-600 flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-purple-600 flex-shrink-0 mt-0.5" />
                Professional profile layout
              </li>
              <li className="text-sm text-slate-600 flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-purple-600 flex-shrink-0 mt-0.5" />
                Portfolio image gallery
              </li>
              <li className="text-sm text-slate-600 flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-purple-600 flex-shrink-0 mt-0.5" />
                WhatsApp booking system
              </li>
              <li className="text-sm text-slate-600 flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-purple-600 flex-shrink-0 mt-0.5" />
                Service category listings
              </li>
            </ul>
            <Button 
              onClick={() => setShowServiceDialog(true)}
              className="w-full bg-purple-600 hover:bg-purple-700"
            >
              Enable Service Provider
            </Button>
          </div>
        </div>

        <div className="mt-4 bg-amber-50 border border-amber-200 rounded-lg p-3">
          <p className="text-xs text-amber-800">
            ⚠️ <strong>Note:</strong> Once you upgrade, you cannot freely switch between Seller and Service Provider. Contact admin if you need to change later.
          </p>
        </div>
      </div>

      {/* Seller Dialog */}
      <Dialog open={showSellerDialog} onOpenChange={setShowSellerDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Enable Seller Account</DialogTitle>
          </DialogHeader>
          <EnableSellerForm 
            onSuccess={handleSuccess}
            onCancel={() => setShowSellerDialog(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Service Provider Dialog */}
      <Dialog open={showServiceDialog} onOpenChange={setShowServiceDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Enable Service Provider Account</DialogTitle>
          </DialogHeader>
          <EnableServiceProviderForm 
            onSuccess={handleSuccess}
            onCancel={() => setShowServiceDialog(false)}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
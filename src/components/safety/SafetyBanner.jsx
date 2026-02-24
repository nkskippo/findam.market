import React from 'react';
import { AlertTriangle, ShieldCheck } from 'lucide-react';

export default function SafetyBanner({ variant = 'default' }) {
  if (variant === 'compact') {
    return (
      <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 flex items-start gap-2">
        <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium text-amber-900">
            ⚠️ FindAm does NOT collect payments. Always inspect products or property before paying.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-300 rounded-lg p-3">
      <div className="flex items-start gap-3">
        <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center flex-shrink-0">
          <ShieldCheck className="w-4 h-4 text-amber-600" />
        </div>
        <div className="flex-1">
          <p className="text-xs md:text-sm text-amber-900 font-medium mb-1">
            ⚠️ <strong>FindAm does NOT collect payments.</strong> Always inspect before paying.
          </p>
          <p className="text-xs text-amber-700">
            Meet in public places • Never send money without verifying first
          </p>
        </div>
      </div>
    </div>
  );
}
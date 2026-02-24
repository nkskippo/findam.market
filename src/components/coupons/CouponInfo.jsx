import React from 'react';
import { formatCouponEndDate } from '@/components/utils/couponHelper';

export default function CouponInfo({ coupon }) {
  if (!coupon) return null;

  return (
    <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 mb-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-xs text-slate-600">Use code at checkout:</p>
          <p className="text-sm font-bold text-emerald-700 font-mono">
            {coupon.code}
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs text-slate-600">
            {formatCouponEndDate(coupon.end_date)}
          </p>
        </div>
      </div>
    </div>
  );
}
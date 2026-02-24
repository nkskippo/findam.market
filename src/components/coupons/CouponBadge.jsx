import React from 'react';
import { formatDiscount, formatCouponEndDate } from '@/components/utils/couponHelper';
import { Flame } from 'lucide-react';

export default function CouponBadge({ coupon }) {
  if (!coupon) return null;

  const isLimitReached =
    coupon.usage_limit && coupon.used_count >= coupon.usage_limit;

  return (
    <div className="absolute bottom-3 left-3 z-10">
      {/* Discount Badge */}
      <div className="bg-gradient-to-r from-red-500 to-orange-500 text-white px-3 py-1.5 rounded-full text-sm font-bold flex items-center gap-2 shadow-lg">
        <Flame className="w-4 h-4 fill-current" />
        <span>{formatDiscount(coupon)}</span>
      </div>

      {/* Sold Out Overlay */}
      {isLimitReached && (
        <div className="absolute inset-0 bg-black/60 rounded-full flex items-center justify-center">
          <span className="text-white font-bold text-xs">LIMIT REACHED</span>
        </div>
      )}
    </div>
  );
}
import { base44 } from '@/api/base44Client';

/**
 * Get all active coupons for a vendor
 */
export async function getVendorCoupons(vendorId, includeExpired = false) {
  try {
    const coupons = await base44.entities.Coupon.filter(
      { vendor_id: vendorId },
      '-created_date'
    );

    if (!includeExpired) {
      const now = new Date();
      return coupons.filter(
        (c) => new Date(c.end_date) >= now && c.is_active
      );
    }
    return coupons;
  } catch (error) {
    console.error('Failed to fetch vendor coupons:', error);
    return [];
  }
}

/**
 * Get active coupon for a specific ad (checks both shop-wide and product-specific)
 */
export async function getActiveCouponForAd(adId, vendorId) {
  try {
    const coupons = await base44.entities.Coupon.filter(
      { vendor_id: vendorId, is_active: true },
      '-created_date'
    );

    const now = new Date();
    let bestCoupon = null;

    for (const coupon of coupons) {
      const isExpired = new Date(coupon.end_date) < now;
      const isNotStarted = new Date(coupon.start_date) > now;
      const isLimitReached =
        coupon.usage_limit && coupon.used_count >= coupon.usage_limit;

      if (isExpired || isNotStarted || isLimitReached) continue;

      // Prioritize product-specific coupons, but accept shop-wide as fallback
      if (
        coupon.applies_to === 'products' &&
        coupon.product_ids?.includes(adId)
      ) {
        return coupon; // Product coupon takes priority
      }

      if (coupon.applies_to === 'shop' && !bestCoupon) {
        bestCoupon = coupon;
      }
    }

    return bestCoupon;
  } catch (error) {
    console.error('Failed to fetch coupon for ad:', error);
    return null;
  }
}

/**
 * Format discount display text
 */
export function formatDiscount(coupon) {
  if (coupon.discount_type === 'percent') {
    return `${coupon.discount_value}% OFF`;
  }
  return `${coupon.discount_value.toLocaleString()} CFA OFF`;
}

/**
 * Format coupon end date
 */
export function formatCouponEndDate(endDate) {
  const end = new Date(endDate);
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const daysDiff = Math.ceil((end - today) / (1000 * 60 * 60 * 24));

  if (daysDiff <= 0) return 'Expired';
  if (daysDiff === 1) return 'Ends tomorrow';
  if (daysDiff <= 7) return `Ends in ${daysDiff} days`;

  const options = { weekday: 'short', month: 'short', day: 'numeric' };
  return `Ends ${end.toLocaleDateString('en-US', options)}`;
}

/**
 * Get or create buyer session ID
 */
export function getBuyerSessionId() {
  const key = 'findam_buyer_session_id';
  let sessionId = localStorage.getItem(key);

  if (!sessionId) {
    sessionId = generateUUID();
    localStorage.setItem(key, sessionId);
  }

  return sessionId;
}

/**
 * Simple UUID v4 generator
 */
function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Log coupon click and increment usage
 */
export async function logCouponClick(couponId, adId, vendorId) {
  try {
    const sessionId = getBuyerSessionId();

    // Create click log
    await base44.entities.CouponClick.create({
      coupon_id: couponId,
      ad_id: adId,
      vendor_id: vendorId,
      buyer_session_id: sessionId,
      whatsapp_opened: true,
    });

    // Increment used_count
    const coupon = await base44.entities.Coupon.read(couponId);
    if (coupon) {
      await base44.entities.Coupon.update(couponId, {
        used_count: (coupon.used_count || 0) + 1,
      });
    }

    return true;
  } catch (error) {
    console.error('Failed to log coupon click:', error);
    return false;
  }
}

/**
 * Get hot deals (active coupons with most clicks in last 7 days)
 */
export async function getHotDeals(limit = 8) {
  try {
    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    // Get all active coupons
    const allCoupons = await base44.entities.Coupon.filter({
      is_active: true,
    });

    // Filter valid coupons (not expired, not limit reached)
    const validCoupons = allCoupons.filter((c) => {
      const isExpired = new Date(c.end_date) < now;
      const isNotStarted = new Date(c.start_date) > now;
      const isLimitReached =
        c.usage_limit && c.used_count >= c.usage_limit;
      return !isExpired && !isNotStarted && !isLimitReached;
    });

    // Get clicks for each coupon in last 7 days
    const couponsWithClicks = await Promise.all(
      validCoupons.map(async (coupon) => {
        try {
          const clicks = await base44.entities.CouponClick.filter({
            coupon_id: coupon.id,
            created_date: { $gte: sevenDaysAgo.toISOString() },
          });
          return {
            ...coupon,
            recentClicks: clicks.length,
          };
        } catch {
          return {
            ...coupon,
            recentClicks: 0,
          };
        }
      })
    );

    // Sort by recent clicks (desc) then created_date (desc)
    return couponsWithClicks
      .sort((a, b) => {
        if (b.recentClicks !== a.recentClicks) {
          return b.recentClicks - a.recentClicks;
        }
        return new Date(b.created_date) - new Date(a.created_date);
      })
      .slice(0, limit);
  } catch (error) {
    console.error('Failed to fetch hot deals:', error);
    return [];
  }
}

/**
 * Validate coupon code (checking duplicate for vendor)
 */
export async function isCouponCodeUnique(code, vendorId, excludeCouponId = null) {
  try {
    const existing = await base44.entities.Coupon.filter({
      vendor_id: vendorId,
      code: code.toUpperCase(),
    });

    if (!existing || existing.length === 0) return true;
    if (excludeCouponId && existing[0]?.id === excludeCouponId) return true;

    return false;
  } catch {
    return false;
  }
}
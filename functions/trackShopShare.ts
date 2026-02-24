import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Only business accounts can share shops
    if (!user.shop_enabled) {
      return Response.json({ 
        error: 'Shop not enabled',
        message: 'Enable your shop first to earn share points'
      }, { status: 400 });
    }

    const { platform = 'unknown' } = await req.json().catch(() => ({}));

    // Rate limiting: max 1 share point every 10 minutes
    const now = new Date();
    const lastShareAt = user.last_shop_share_at ? new Date(user.last_shop_share_at) : null;
    
    if (lastShareAt) {
      const minutesSinceLastShare = (now - lastShareAt) / (1000 * 60);
      if (minutesSinceLastShare < 10) {
        return Response.json({
          error: 'Rate limit',
          message: `Please wait ${Math.ceil(10 - minutesSinceLastShare)} more minutes before sharing again`,
          current_count: user.shop_share_count || 0,
          next_available_at: new Date(lastShareAt.getTime() + 10 * 60 * 1000).toISOString()
        }, { status: 429 });
      }
    }

    // Cap at 5 shares for points
    const currentCount = user.shop_share_count || 0;
    if (currentCount >= 5) {
      return Response.json({
        success: true,
        message: 'Share recorded but max points already reached (5/5)',
        share_count: currentCount,
        share_points: 10,
        maxed_out: true
      });
    }

    // Increment share count
    const newCount = currentCount + 1;
    let sharePoints = 0;
    if (newCount >= 5) sharePoints = 10;
    else if (newCount >= 3) sharePoints = 6;
    else if (newCount >= 1) sharePoints = 3;

    // Update user
    await base44.asServiceRole.entities.User.update(user.id, {
      shop_share_count: newCount,
      shop_share_points: sharePoints,
      last_shop_share_at: now.toISOString(),
      shop_share_ref_code: user.shop_share_ref_code || user.id // Use user ID as default ref code
    });

    return Response.json({
      success: true,
      message: newCount >= 5 
        ? '🎉 Max share points reached! Great job promoting your shop!' 
        : `Share recorded! ${5 - newCount} more to reach max points`,
      share_count: newCount,
      share_points: sharePoints,
      platform
    });

  } catch (error) {
    console.error('trackShopShare error:', error);
    return Response.json({ 
      error: error.message,
      message: 'Failed to track shop share'
    }, { status: 500 });
  }
});
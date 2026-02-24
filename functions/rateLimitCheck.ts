import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { action, resource } = await req.json();

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);

    // Rate limit rules
    const limits = {
      post_ad: { max: 5, period: 'day', message: 'Maximum 5 posts per day reached' },
      upload_image: { max: 15, period: 'hour', message: 'Maximum 15 image uploads per hour reached' },
      api_request: { max: 60, period: 'minute', message: 'Too many requests. Please slow down.' }
    };

    const limit = limits[action];
    if (!limit) {
      return Response.json({ allowed: true });
    }

    // Check post limit (5 per day)
    if (action === 'post_ad') {
      const todayAds = await base44.entities.Ad.filter({
        seller_id: user.id,
        created_date: { $gte: today.toISOString() }
      });

      if (todayAds.length >= limit.max) {
        return Response.json({
          allowed: false,
          error: limit.message,
          current: todayAds.length,
          limit: limit.max,
          resetAt: new Date(today.getTime() + 24 * 60 * 60 * 1000).toISOString()
        }, { status: 429 });
      }

      return Response.json({
        allowed: true,
        current: todayAds.length,
        limit: limit.max
      });
    }

    // Check image upload limit (15 per hour)
    if (action === 'upload_image') {
      // Store upload tracking in a simple entity
      const recentUploads = await base44.entities.Ad.filter({
        seller_id: user.id,
        created_date: { $gte: oneHourAgo.toISOString() }
      });

      // Count total images uploaded in last hour
      const imageCount = recentUploads.reduce((sum, ad) => {
        return sum + (ad.images?.length || 0) + (ad.media?.length || 0);
      }, 0);

      if (imageCount >= limit.max) {
        return Response.json({
          allowed: false,
          error: limit.message,
          current: imageCount,
          limit: limit.max,
          resetAt: new Date(oneHourAgo.getTime() + 60 * 60 * 1000).toISOString()
        }, { status: 429 });
      }

      return Response.json({
        allowed: true,
        current: imageCount,
        limit: limit.max
      });
    }

    return Response.json({ allowed: true });

  } catch (error) {
    console.error('Rate limit check error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});
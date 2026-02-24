import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';
import webpush from 'npm:web-push@3.6.7';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const { ad_id, old_price, new_price } = await req.json();

    // Get the ad
    const ad = await base44.asServiceRole.entities.Ad.get(ad_id);
    if (!ad) {
      return Response.json({ error: 'Ad not found' }, { status: 404 });
    }

    // Find users who saved this ad
    const savedAds = await base44.asServiceRole.entities.SavedAd.filter({ ad_id });

    // Set VAPID details
    const VAPID_PUBLIC_KEY = Deno.env.get('VAPID_PUBLIC_KEY');
    const VAPID_PRIVATE_KEY = Deno.env.get('VAPID_PRIVATE_KEY');
    const VAPID_SUBJECT = 'mailto:admin@findam.market';

    if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) {
      console.log('VAPID keys not configured, skipping push notifications');
      return Response.json({ success: true, sent: 0 });
    }

    webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);

    const discount = Math.round(((old_price - new_price) / old_price) * 100);
    let sent = 0;

    // Send notifications to each user
    for (const savedAd of savedAds) {
      try {
        const user = await base44.asServiceRole.entities.User.get(savedAd.user_id);
        
        if (!user || !user.push_enabled || !user.push_subscription) {
          continue;
        }

        // Create in-app notification
        await base44.asServiceRole.entities.Notification.create({
          user_id: user.id,
          type: 'ad_status',
          title: `💰 Price Drop: ${discount}% Off!`,
          message: `${ad.title} is now ${new_price.toLocaleString()} CFA (was ${old_price.toLocaleString()} CFA)`,
          link: `/AdDetails?id=${ad_id}`,
          related_id: ad_id
        });

        // Send push notification
        const subscription = JSON.parse(user.push_subscription);
        const payload = JSON.stringify({
          title: `💰 Price Drop: ${discount}% Off!`,
          body: `${ad.title} - Now ${new_price.toLocaleString()} CFA`,
          url: `/AdDetails?id=${ad_id}`,
          icon: '/icon-192.png',
          badge: '/icon-192.png'
        });

        await webpush.sendNotification(subscription, payload);
        sent++;
      } catch (error) {
        console.error('Failed to notify user:', error);
      }
    }

    return Response.json({ success: true, sent });
  } catch (error) {
    console.error('Error in notifyPriceDrop:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});
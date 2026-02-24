import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';
import webpush from 'npm:web-push@3.6.7';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const { ad_id, status, user_id } = await req.json();

    const statusMessages = {
      active: '✅ Your ad is now live!',
      approved: '✅ Your ad has been approved and is now active!',
      rejected: '❌ Your ad was rejected. Please review and resubmit.',
      expired: '⏰ Your ad has expired. Renew it to continue getting views.',
      sold: '🎉 Congratulations! Your item is marked as sold.'
    };

    const message = statusMessages[status] || `Your ad status changed to ${status}`;

    // Get the user
    const user = await base44.asServiceRole.entities.User.get(user_id);
    if (!user) {
      return Response.json({ error: 'User not found' }, { status: 404 });
    }

    // Get ad details
    const ad = await base44.asServiceRole.entities.Ad.get(ad_id);
    if (!ad) {
      return Response.json({ error: 'Ad not found' }, { status: 404 });
    }

    // Create in-app notification
    await base44.asServiceRole.entities.Notification.create({
      user_id: user.id,
      type: 'ad_status',
      title: 'Ad Status Update',
      message: `${message} - "${ad.title}"`,
      link: `/AdDetails?id=${ad_id}`,
      related_id: ad_id
    });

    // Send push notification if enabled
    if (user.push_enabled && user.push_subscription) {
      const VAPID_PUBLIC_KEY = Deno.env.get('VAPID_PUBLIC_KEY');
      const VAPID_PRIVATE_KEY = Deno.env.get('VAPID_PRIVATE_KEY');
      const VAPID_SUBJECT = 'mailto:admin@findam.market';

      if (VAPID_PUBLIC_KEY && VAPID_PRIVATE_KEY) {
        webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);

        const subscription = JSON.parse(user.push_subscription);
        const payload = JSON.stringify({
          title: 'Ad Status Update',
          body: message,
          url: `/AdDetails?id=${ad_id}`,
          icon: '/icon-192.png',
          badge: '/icon-192.png'
        });

        try {
          await webpush.sendNotification(subscription, payload);
        } catch (error) {
          console.error('Push notification failed:', error);
        }
      }
    }

    return Response.json({ success: true });
  } catch (error) {
    console.error('Error in notifyAdStatusUpdate:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});
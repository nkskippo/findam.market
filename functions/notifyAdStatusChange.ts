import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const payload = await req.json();
    
    // Handle automation payload
    const ad_id = payload.ad_id || payload.event?.entity_id;
    const old_status = payload.old_data?.status;
    const new_status = payload.data?.status;
    
    // Skip if status hasn't changed
    if (!new_status || old_status === new_status) {
      return Response.json({ success: true, skipped: true });
    }

    // Get the ad
    const ads = await base44.asServiceRole.entities.Ad.filter({ id: ad_id });
    if (ads.length === 0) {
      return Response.json({ error: 'Ad not found' }, { status: 404 });
    }
    const ad = ads[0];

    // Status change messages
    const statusMessages = {
      active: {
        title: '✅ Ad Approved!',
        message: `Your ad "${ad.title}" has been approved and is now live.`
      },
      rejected: {
        title: '❌ Ad Rejected',
        message: `Your ad "${ad.title}" was rejected. Please review our guidelines and try again.`
      },
      expired: {
        title: '⏰ Ad Expired',
        message: `Your ad "${ad.title}" has expired. Renew it to make it active again.`
      },
      sold: {
        title: '🎉 Ad Marked as Sold',
        message: `Your ad "${ad.title}" has been marked as sold.`
      }
    };

    const notification = statusMessages[new_status];
    if (!notification) {
      return Response.json({ error: 'Invalid status' }, { status: 400 });
    }

    // Create notification for ad owner
    await base44.asServiceRole.entities.Notification.create({
      user_id: ad.seller_id,
      type: 'ad_status',
      title: notification.title,
      message: notification.message,
      link: `/AdDetails?id=${ad.id}`,
      related_id: ad.id
    });

    return Response.json({ success: true });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});
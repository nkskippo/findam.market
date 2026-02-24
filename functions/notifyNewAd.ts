import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const { ad_id } = await req.json();

    // Get the ad
    const ads = await base44.asServiceRole.entities.Ad.filter({ id: ad_id });
    if (ads.length === 0) {
      return Response.json({ error: 'Ad not found' }, { status: 404 });
    }

    const ad = ads[0];

    // Only notify for active ads
    if (ad.status !== 'active') {
      return Response.json({ skipped: true });
    }

    // Get users who want notifications for this city and category
    const allUsers = await base44.asServiceRole.entities.User.list();
    const targetUsers = allUsers.filter(u => 
      u.push_enabled &&
      u.push_subscription &&
      u.notification_city === ad.city &&
      u.notification_categories?.includes(ad.category) &&
      u.notification_frequency === 'instant'
    );

    if (targetUsers.length === 0) {
      return Response.json({ sent: 0 });
    }

    // Prepare notification
    const title = `🔔 New ${ad.category} in ${ad.city}`;
    const body = ad.title;
    const url = `/AdDetails?id=${ad.id}`;

    // Send push notifications
    const result = await base44.asServiceRole.functions.invoke('sendPushNotification', {
      title,
      body,
      url,
      city: ad.city,
      category: ad.category
    });

    return Response.json({ 
      success: true,
      sent: result.data?.sent || 0 
    });
  } catch (error) {
    return Response.json({ 
      error: error.message 
    }, { status: 500 });
  }
});
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const { ad_id } = await req.json();

    if (!ad_id) {
      return Response.json({ error: 'ad_id required' }, { status: 400 });
    }

    // Get ad details
    const ads = await base44.asServiceRole.entities.Ad.filter({ id: ad_id });
    if (ads.length === 0) {
      return Response.json({ error: 'Ad not found' }, { status: 404 });
    }

    const ad = ads[0];

    // Get seller's followers
    const followers = await base44.asServiceRole.entities.UserFollow.filter({ 
      following_id: ad.seller_id 
    });

    if (followers.length === 0) {
      return Response.json({ success: true, message: 'No followers to notify' });
    }

    // Notify each follower
    for (const follow of followers) {
      try {
        // Check notification preferences
        const users = await base44.asServiceRole.entities.User.filter({ id: follow.follower_id });
        if (users.length === 0) continue;
        
        const user = users[0];
        if (user.notification_preferences?.ad_updates === false) continue;

        // Create notification
        await base44.asServiceRole.entities.Notification.create({
          user_id: follow.follower_id,
          type: 'ad_status',
          title: `🆕 ${ad.seller_name} posted a new listing`,
          message: ad.title,
          link: `/AdDetails?id=${ad.id}`,
          related_id: ad.id
        });

        // Send push notification if available
        if (user.push_subscription) {
          await base44.asServiceRole.functions.invoke('sendPushNotification', {
            user_id: follow.follower_id,
            title: `New listing from ${ad.seller_name}`,
            body: ad.title,
            url: `/AdDetails?id=${ad.id}`
          });
        }
      } catch (error) {
        console.error(`Failed to notify follower ${follow.follower_id}:`, error);
      }
    }

    return Response.json({ success: true, notified: followers.length });
  } catch (error) {
    console.error('Error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});
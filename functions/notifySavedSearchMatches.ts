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

    // Get all saved searches
    const savedSearches = await base44.asServiceRole.entities.SavedSearch.list();

    let notifiedCount = 0;

    // Check each saved search for matches
    for (const search of savedSearches) {
      try {
        // Check if ad matches search criteria
        let matches = true;

        if (search.category && search.category !== ad.category) matches = false;
        if (search.city && search.city !== ad.city) matches = false;
        if (search.min_price && ad.price && ad.price < search.min_price) matches = false;
        if (search.max_price && ad.price && ad.price > search.max_price) matches = false;
        if (search.keywords) {
          const keywords = search.keywords.toLowerCase();
          const titleDesc = (ad.title + ' ' + ad.description).toLowerCase();
          if (!titleDesc.includes(keywords)) matches = false;
        }

        if (!matches) continue;

        // Check notification preferences
        const users = await base44.asServiceRole.entities.User.filter({ id: search.user_id });
        if (users.length === 0) continue;
        
        const user = users[0];
        if (user.notification_preferences?.ad_updates === false) continue;
        if (search.notify === false) continue;

        // Create notification
        await base44.asServiceRole.entities.Notification.create({
          user_id: search.user_id,
          type: 'saved_search',
          title: `🔔 New match for "${search.name}"`,
          message: ad.title,
          link: `/AdDetails?id=${ad.id}`,
          related_id: ad.id
        });

        // Send push notification if available
        if (user.push_subscription) {
          await base44.asServiceRole.functions.invoke('sendPushNotification', {
            user_id: search.user_id,
            title: `New match: ${search.name}`,
            body: ad.title,
            url: `/AdDetails?id=${ad.id}`
          });
        }

        notifiedCount++;
      } catch (error) {
        console.error(`Failed to check search ${search.id}:`, error);
      }
    }

    return Response.json({ success: true, matches: notifiedCount });
  } catch (error) {
    console.error('Error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});
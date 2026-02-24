import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    
    // Get all active ads
    const ads = await base44.asServiceRole.entities.Ad.filter({ status: 'active' });
    
    // Filter ads with high views (50+ views) that haven't been notified recently
    const threshold = 50;
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    
    for (const ad of ads) {
      if ((ad.views || 0) >= threshold && ad.seller_id) {
        // Check if already notified in last 7 days
        const recentNotifications = await base44.asServiceRole.entities.Notification.filter({
          user_id: ad.seller_id,
          type: 'ad_status',
          related_id: ad.id
        });
        
        const recentlyNotified = recentNotifications.some(n => 
          new Date(n.created_date) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
        );
        
        if (!recentlyNotified) {
          await base44.asServiceRole.entities.Notification.create({
            user_id: ad.seller_id,
            type: 'ad_status',
            title: '🔥 Your ad is getting lots of views!',
            message: `Your ad "${ad.title}" has received ${ad.views} views. Great interest!`,
            link: `/AdDetails?id=${ad.id}`,
            related_id: ad.id
          });
        }
      }
    }
    
    return Response.json({ 
      success: true, 
      message: `Processed ${ads.length} ads` 
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});
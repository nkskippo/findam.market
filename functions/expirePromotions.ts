import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    
    // Get all ads
    const ads = await base44.asServiceRole.entities.Ad.list();
    
    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const threeDaysAgo = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);
    
    let expiredCount = 0;
    
    for (const ad of ads) {
      const updates = {};
      let needsUpdate = false;
      
      // Expire boost after 7 days
      if (ad.boosted_at && new Date(ad.boosted_at) < sevenDaysAgo) {
        updates.boosted_at = null;
        needsUpdate = true;
      }
      
      // Expire urgent after 3 days
      if (ad.is_urgent && ad.boosted_at && new Date(ad.boosted_at) < threeDaysAgo) {
        updates.is_urgent = false;
        needsUpdate = true;
      }
      
      if (needsUpdate) {
        await base44.asServiceRole.entities.Ad.update(ad.id, updates);
        expiredCount++;
        
        // Notify seller
        if (ad.seller_id) {
          await base44.asServiceRole.entities.Notification.create({
            user_id: ad.seller_id,
            type: 'ad_status',
            title: '⏰ Promotion Expired',
            message: `Your promotion for "${ad.title}" has expired. Promote again to boost visibility!`,
            link: `/PromoteAd?id=${ad.id}`
          });
        }
      }
    }
    
    return Response.json({ 
      success: true, 
      message: `Expired ${expiredCount} promotions`
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});
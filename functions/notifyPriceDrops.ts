import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    
    // Get all saved ads
    const savedAds = await base44.asServiceRole.entities.SavedAd.list();
    
    for (const saved of savedAds) {
      // Get current ad details
      const ads = await base44.asServiceRole.entities.Ad.filter({ id: saved.ad_id });
      const currentAd = ads[0];
      
      if (currentAd && currentAd.price && saved.ad_price) {
        const priceDrop = saved.ad_price - currentAd.price;
        const dropPercentage = (priceDrop / saved.ad_price) * 100;
        
        // Notify if price dropped by 10% or more
        if (dropPercentage >= 10) {
          // Check if already notified about this price
          const recentNotifications = await base44.asServiceRole.entities.Notification.filter({
            user_id: saved.user_id,
            type: 'saved_search',
            related_id: saved.ad_id
          });
          
          const alreadyNotified = recentNotifications.some(n => 
            n.message.includes('Price dropped') &&
            new Date(n.created_date) > new Date(Date.now() - 5 * 24 * 60 * 60 * 1000)
          );
          
          if (!alreadyNotified) {
            const formatPrice = (price) => new Intl.NumberFormat('fr-CM').format(price) + ' CFA';
            
            await base44.asServiceRole.entities.Notification.create({
              user_id: saved.user_id,
              type: 'saved_search',
              title: '💰 Price Drop Alert!',
              message: `Price dropped on "${currentAd.title}" from ${formatPrice(saved.ad_price)} to ${formatPrice(currentAd.price)} (${Math.round(dropPercentage)}% off)`,
              link: `/AdDetails?id=${currentAd.id}`,
              related_id: saved.ad_id
            });
            
            // Update saved ad price
            await base44.asServiceRole.entities.SavedAd.update(saved.id, {
              ad_price: currentAd.price
            });
          }
        }
      }
    }
    
    return Response.json({ 
      success: true, 
      message: `Checked ${savedAds.length} saved ads for price drops` 
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});
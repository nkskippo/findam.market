import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    
    // Get all active ads
    const ads = await base44.asServiceRole.entities.Ad.filter({ status: 'active' });
    
    const now = new Date();
    const threeDaysFromNow = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
    
    for (const ad of ads) {
      if (ad.expires_at && ad.seller_id) {
        const expiryDate = new Date(ad.expires_at);
        
        // Notify if expiring in 3 days
        if (expiryDate <= threeDaysFromNow && expiryDate > now) {
          // Check if already notified
          const recentNotifications = await base44.asServiceRole.entities.Notification.filter({
            user_id: ad.seller_id,
            type: 'ad_status',
            related_id: ad.id
          });
          
          const alreadyNotified = recentNotifications.some(n => 
            n.message.includes('expiring soon') &&
            new Date(n.created_date) > new Date(Date.now() - 2 * 24 * 60 * 60 * 1000)
          );
          
          if (!alreadyNotified) {
            const daysLeft = Math.ceil((expiryDate - now) / (1000 * 60 * 60 * 24));
            
            await base44.asServiceRole.entities.Notification.create({
              user_id: ad.seller_id,
              type: 'ad_status',
              title: '⏰ Ad Expiring Soon',
              message: `Your ad "${ad.title}" is expiring in ${daysLeft} day${daysLeft > 1 ? 's' : ''}. Renew to keep it active!`,
              link: `/Dashboard`,
              related_id: ad.id
            });
          }
        }
      }
    }
    
    return Response.json({ 
      success: true, 
      message: `Checked ${ads.length} ads for expiry` 
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});
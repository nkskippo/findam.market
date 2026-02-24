import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    
    // Get all users who want notifications
    const users = await base44.asServiceRole.entities.User.list();
    
    // Get ads from last hour
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const recentAds = await base44.asServiceRole.entities.Ad.filter({ 
      status: 'active' 
    });
    
    const newAds = recentAds.filter(ad => ad.created_date > oneHourAgo);
    
    let notificationsSent = 0;

    for (const user of users) {
      if (!user.city) continue;

      // New properties in user's city
      if (user.notification_new_properties) {
        const newProperties = newAds.filter(ad => 
          ad.category === 'property' && 
          ad.city === user.city &&
          ad.seller_id !== user.id
        );

        if (newProperties.length > 0) {
          await base44.asServiceRole.entities.Notification.create({
            user_id: user.id,
            type: 'ad_status',
            title: `🏠 ${newProperties.length} New ${newProperties.length === 1 ? 'Property' : 'Properties'} in ${user.city}`,
            message: `New listings just posted: ${newProperties.map(p => p.title).slice(0, 2).join(', ')}${newProperties.length > 2 ? '...' : ''}`,
            link: `/Listings?category=property&city=${user.city}`
          });
          notificationsSent++;
        }
      }

      // New jobs in user's city
      if (user.notification_new_jobs) {
        const newJobs = newAds.filter(ad => 
          ad.category === 'jobs' && 
          ad.city === user.city &&
          ad.seller_id !== user.id
        );

        if (newJobs.length > 0) {
          await base44.asServiceRole.entities.Notification.create({
            user_id: user.id,
            type: 'ad_status',
            title: `💼 ${newJobs.length} New ${newJobs.length === 1 ? 'Job' : 'Jobs'} in ${user.city}`,
            message: `New opportunities: ${newJobs.map(j => j.title).slice(0, 2).join(', ')}${newJobs.length > 2 ? '...' : ''}`,
            link: `/Listings?category=jobs&city=${user.city}`
          });
          notificationsSent++;
        }
      }

      // New services in user's city
      if (user.notification_new_services) {
        const newServices = newAds.filter(ad => 
          ad.category === 'services' && 
          ad.city === user.city &&
          ad.seller_id !== user.id
        );

        if (newServices.length > 0) {
          await base44.asServiceRole.entities.Notification.create({
            user_id: user.id,
            type: 'ad_status',
            title: `🧑‍🔧 ${newServices.length} New ${newServices.length === 1 ? 'Service' : 'Services'} in ${user.city}`,
            message: `New services available: ${newServices.map(s => s.title).slice(0, 2).join(', ')}${newServices.length > 2 ? '...' : ''}`,
            link: `/Listings?category=services&city=${user.city}`
          });
          notificationsSent++;
        }
      }
    }

    return Response.json({ 
      success: true, 
      message: `Sent ${notificationsSent} notifications`,
      newAdsCount: newAds.length
    });

  } catch (error) {
    console.error('Notification error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});
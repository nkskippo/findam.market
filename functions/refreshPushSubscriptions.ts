import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    
    // Admin only
    const user = await base44.auth.me();
    if (user?.role !== 'admin') {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Get all users with push subscriptions
    const allUsers = await base44.asServiceRole.entities.User.list();
    const usersWithPush = allUsers.filter(u => u.push_subscription);

    console.log('Found', usersWithPush.length, 'users with push subscriptions');

    // Check subscription age and validity
    let expiredCount = 0;
    let validCount = 0;

    for (const u of usersWithPush) {
      try {
        const subscription = JSON.parse(u.push_subscription);
        
        // Check if subscription has expirationTime (optional in some browsers)
        if (subscription.expirationTime && subscription.expirationTime < Date.now()) {
          // Expired - remove it
          await base44.asServiceRole.entities.User.update(u.id, {
            push_subscription: null,
            push_enabled: false
          });
          expiredCount++;
          console.log('Removed expired subscription for:', u.email);
        } else {
          validCount++;
        }
      } catch (err) {
        console.error('Invalid subscription format for user:', u.id, err);
        // Remove invalid format
        await base44.asServiceRole.entities.User.update(u.id, {
          push_subscription: null,
          push_enabled: false
        });
        expiredCount++;
      }
    }

    return Response.json({ 
      success: true,
      total: usersWithPush.length,
      valid: validCount,
      expired: expiredCount,
      message: `Cleaned up ${expiredCount} expired subscriptions`
    });
  } catch (error) {
    console.error('Refresh error:', error);
    return Response.json({ 
      error: error.message 
    }, { status: 500 });
  }
});
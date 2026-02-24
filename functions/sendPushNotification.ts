import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';
import webpush from 'npm:web-push@3.6.7';

Deno.serve(async (req) => {
  // Set VAPID details inside the handler
  const VAPID_PUBLIC_KEY = Deno.env.get('VAPID_PUBLIC_KEY');
  const VAPID_PRIVATE_KEY = Deno.env.get('VAPID_PRIVATE_KEY');
  const VAPID_SUBJECT = 'mailto:admin@findam.market';

  if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) {
    return Response.json({ error: 'VAPID keys not configured' }, { status: 500 });
  }

  webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
  try {
    const base44 = createClientFromRequest(req);
    
    // Check auth
    const user = await base44.auth.me();
    if (user?.role !== 'admin') {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { title, body, url, city, category, targetAll } = await req.json();

    // Validate input
    if (!title || !body) {
      return Response.json({ error: 'Title and body are required' }, { status: 400 });
    }

    console.log('Push notification request:', { title, body, url, city, category, targetAll });

    // Build query with filters at database level
    const query = { push_enabled: true };
    
    if (!targetAll) {
      if (city && city !== 'All') {
        query.notification_city = city;
      }
      if (category && category !== 'all') {
        query.notification_categories = category;
      }
    }

    // Fetch only users matching criteria
    const targetUsers = await base44.asServiceRole.entities.User.filter(query);
    
    console.log('Sending to', targetUsers.length, 'users');

    // Filter out users without valid subscription
    const validUsers = targetUsers.filter(u => u.push_subscription);

    // Send notifications and clean up invalid tokens
    const results = await Promise.allSettled(
      validUsers.map(async (targetUser) => {
        try {
          const subscription = JSON.parse(targetUser.push_subscription);
          
          const payload = JSON.stringify({
            title,
            body,
            url: url || '/',
            icon: '/icon-192.png',
            badge: '/icon-192.png'
          });

          const result = await webpush.sendNotification(subscription, payload);
          console.log('✅ Sent to user:', targetUser.id);
          return { success: true, userId: targetUser.id };
        } catch (err) {
          console.error('❌ Failed to send to user:', targetUser.id, err.message);
          
          // Remove invalid subscription (410 Gone, 404 Not Found)
          if (err.statusCode === 410 || err.statusCode === 404) {
            try {
              await base44.asServiceRole.entities.User.update(targetUser.id, {
                push_subscription: null,
                push_enabled: false
              });
              console.log('🗑️ Removed expired token for user:', targetUser.id);
            } catch (cleanupErr) {
              console.error('Cleanup failed:', cleanupErr);
            }
          }
          
          throw err;
        }
      })
    );

    const sent = results.filter(r => r.status === 'fulfilled').length;
    const failed = results.filter(r => r.status === 'rejected').length;

    console.log('Results - Sent:', sent, 'Failed:', failed);

    return Response.json({ 
      success: true, 
      sent,
      failed,
      total: validUsers.length 
    });
  } catch (error) {
    console.error('Push notification error:', error);
    return Response.json({ 
      error: error.message,
      stack: error.stack 
    }, { status: 500 });
  }
});
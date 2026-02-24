import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    // Only admins can send broadcast notifications
    if (user?.role !== 'admin') {
      return Response.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
    }

    // Get all users
    const allUsers = await base44.asServiceRole.entities.User.list();

    const title = 'Your Business Deserves Visibility';
    const message = 'Turn your hustle into a real online shop. Build your FindAm shop today and get discovered.';

    let sentCount = 0;
    let failedCount = 0;

    // Send notification to each user
    for (const targetUser of allUsers) {
      try {
        // Create notification
        await base44.asServiceRole.entities.Notification.create({
          user_id: targetUser.id,
          type: 'ad_status',
          title: title,
          message: message,
          link: '/Home',
          read: false
        });

        // Try to send push notification if user has enabled it
        try {
          await base44.asServiceRole.functions.invoke('sendPushNotification', {
            userId: targetUser.id,
            title: title,
            body: message,
            url: '/Home',
            icon: '/logo.png'
          });
        } catch (pushError) {
          console.log(`Push notification failed for user ${targetUser.id}:`, pushError.message);
          // Continue even if push fails
        }

        sentCount++;
      } catch (error) {
        console.error(`Failed to notify user ${targetUser.id}:`, error);
        failedCount++;
      }
    }

    return Response.json({
      success: true,
      message: `Sent reminders to ${sentCount} users`,
      sent: sentCount,
      failed: failedCount,
      total: allUsers.length
    });

  } catch (error) {
    console.error('Error sending post ad reminders:', error);
    return Response.json({ 
      error: error.message 
    }, { status: 500 });
  }
});
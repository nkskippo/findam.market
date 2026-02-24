import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const { receiverId, senderName, message, adTitle, conversationId } = await req.json();

    // Get receiver details
    const receiver = await base44.asServiceRole.entities.User.get(receiverId);
    
    if (!receiver) {
      return Response.json({ error: 'Receiver not found' }, { status: 404 });
    }

    // Check if receiver has push notifications enabled
    const hasNotifications = receiver.push_enabled !== false;

    if (hasNotifications && receiver.push_subscription) {
      try {
        // Send push notification
        await base44.asServiceRole.functions.invoke('sendPushNotification', {
          subscription: receiver.push_subscription,
          title: `💬 ${senderName}`,
          body: message.length > 100 ? message.substring(0, 97) + '...' : message,
          data: {
            url: `/Messages?conversation=${conversationId}`,
            type: 'message',
            conversationId
          }
        });
      } catch (error) {
        console.error('Push notification error:', error);
      }
    }

    return Response.json({ success: true });
  } catch (error) {
    console.error('Error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});
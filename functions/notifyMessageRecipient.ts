import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const { message_id } = await req.json();

    if (!message_id) {
      return Response.json({ error: 'message_id required' }, { status: 400 });
    }

    // Get message details
    const messages = await base44.asServiceRole.entities.Message.filter({ id: message_id });
    if (messages.length === 0) {
      return Response.json({ error: 'Message not found' }, { status: 404 });
    }

    const message = messages[0];
    const recipientId = message.receiver_id;

    // Get recipient's push subscription
    const users = await base44.asServiceRole.entities.User.filter({ id: recipientId });
    if (users.length === 0 || !users[0].push_subscription) {
      return Response.json({ success: false, message: 'No push subscription' });
    }

    const user = users[0];
    
    // Check notification preferences
    if (user.notification_preferences?.new_messages === false) {
      return Response.json({ success: false, message: 'User disabled message notifications' });
    }

    // Create notification record
    await base44.asServiceRole.entities.Notification.create({
      user_id: recipientId,
      type: 'message',
      title: `💬 New message from ${message.sender_name}`,
      message: message.message.substring(0, 100),
      link: `/Messages?conversation=${message.conversation_id}`,
      related_id: message.conversation_id
    });

    // Send push notification
    const pushResponse = await base44.asServiceRole.functions.invoke('sendPushNotification', {
      user_id: recipientId,
      title: `New message from ${message.sender_name}`,
      body: message.message.substring(0, 100),
      url: `/Messages?conversation=${message.conversation_id}`
    });

    return Response.json({ success: true });
  } catch (error) {
    console.error('Error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});
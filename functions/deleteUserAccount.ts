import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { user_id } = await req.json();

    // Verify user is deleting their own account
    if (user.id !== user_id && user.role !== 'admin') {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Delete all user-related data
    const userAds = await base44.asServiceRole.entities.Ad.filter({ seller_id: user_id });
    for (const ad of userAds) {
      await base44.asServiceRole.entities.Ad.delete(ad.id);
    }

    const conversations = await base44.asServiceRole.entities.Conversation.filter({
      $or: [{ buyer_id: user_id }, { seller_id: user_id }]
    });
    for (const conv of conversations) {
      const messages = await base44.asServiceRole.entities.Message.filter({ conversation_id: conv.id });
      for (const msg of messages) {
        await base44.asServiceRole.entities.Message.delete(msg.id);
      }
      await base44.asServiceRole.entities.Conversation.delete(conv.id);
    }

    await base44.asServiceRole.entities.SavedAd.filter({ user_id }).then(items => 
      Promise.all(items.map(item => base44.asServiceRole.entities.SavedAd.delete(item.id)))
    );

    await base44.asServiceRole.entities.SavedSearch.filter({ user_id }).then(items =>
      Promise.all(items.map(item => base44.asServiceRole.entities.SavedSearch.delete(item.id)))
    );

    await base44.asServiceRole.entities.ViewHistory.filter({ user_id }).then(items =>
      Promise.all(items.map(item => base44.asServiceRole.entities.ViewHistory.delete(item.id)))
    );

    await base44.asServiceRole.entities.Notification.filter({ user_id }).then(items =>
      Promise.all(items.map(item => base44.asServiceRole.entities.Notification.delete(item.id)))
    );

    await base44.asServiceRole.entities.Review.filter({ reviewer_id: user_id }).then(items =>
      Promise.all(items.map(item => base44.asServiceRole.entities.Review.delete(item.id)))
    );

    // Finally delete the user
    await base44.asServiceRole.entities.User.delete(user_id);

    return Response.json({ success: true, message: 'Account deleted successfully' });
  } catch (error) {
    console.error('Delete account error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});
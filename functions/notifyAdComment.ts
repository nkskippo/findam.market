import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const { comment_id } = await req.json();
    
    if (!comment_id) {
      return Response.json({ error: 'comment_id required' }, { status: 400 });
    }
    
    // Get comment details
    const comments = await base44.asServiceRole.entities.Comment.filter({ id: comment_id });
    const comment = comments[0];
    
    if (!comment) {
      return Response.json({ error: 'Comment not found' }, { status: 404 });
    }
    
    // Get ad details
    const ads = await base44.asServiceRole.entities.Ad.filter({ id: comment.ad_id });
    const ad = ads[0];
    
    if (!ad) {
      return Response.json({ error: 'Ad not found' }, { status: 404 });
    }
    
    // If it's a reply, notify the parent comment author
    if (comment.parent_id) {
      const parentComments = await base44.asServiceRole.entities.Comment.filter({ id: comment.parent_id });
      const parentComment = parentComments[0];
      
      if (parentComment && parentComment.user_id !== comment.user_id) {
        await base44.asServiceRole.entities.Notification.create({
          user_id: parentComment.user_id,
          type: 'ad_reply',
          title: '💬 New Reply to Your Comment',
          message: `${comment.user_name} replied to your comment on "${ad.title}"`,
          link: `/AdDetails?id=${ad.id}`,
          related_id: comment.id
        });
      }
    } else {
      // Notify ad owner about new comment
      if (ad.seller_id && ad.seller_id !== comment.user_id) {
        await base44.asServiceRole.entities.Notification.create({
          user_id: ad.seller_id,
          type: 'ad_reply',
          title: '💬 New Question on Your Ad',
          message: `${comment.user_name} asked a question about "${ad.title}"`,
          link: `/AdDetails?id=${ad.id}`,
          related_id: comment.id
        });
      }
    }
    
    return Response.json({ success: true });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});
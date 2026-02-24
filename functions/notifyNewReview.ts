import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const { review_id } = await req.json();

    // Get the review
    const reviews = await base44.asServiceRole.entities.Review.filter({ id: review_id });
    if (reviews.length === 0) {
      return Response.json({ error: 'Review not found' }, { status: 404 });
    }
    const review = reviews[0];

    // Get the ad
    const ads = await base44.asServiceRole.entities.Ad.filter({ id: review.ad_id });
    if (ads.length === 0) {
      return Response.json({ error: 'Ad not found' }, { status: 404 });
    }
    const ad = ads[0];

    // Create notification for seller
    await base44.asServiceRole.entities.Notification.create({
      user_id: ad.seller_id,
      type: 'review',
      title: 'New Review on Your Ad',
      message: `${review.reviewer_name} left a ${review.rating}-star review on "${ad.title}"`,
      link: `/AdDetails?id=${ad.id}`,
      related_id: review.id
    });

    return Response.json({ success: true });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});
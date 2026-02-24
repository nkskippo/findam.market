import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (user?.role !== 'admin') {
      return Response.json({ error: 'Admin only' }, { status: 403 });
    }

    const body = await req.json();
    const adId = body.ad_id;

    // Fetch the specific ad
    const ads = await base44.asServiceRole.entities.Ad.filter({ id: adId });
    
    if (ads.length === 0) {
      return Response.json({
        error: 'Ad not found',
        ad_id: adId,
        searched_in: 'Ad entity'
      });
    }

    const ad = ads[0];

    // Check for issues
    const issues = [];
    
    if (!ad.title) issues.push('Missing title');
    if (!ad.description) issues.push('Missing description');
    if (!ad.seller_id) issues.push('Missing seller_id');
    if (!ad.seller_name) issues.push('Missing seller_name');
    if (!ad.category) issues.push('Missing category');
    if (!ad.city) issues.push('Missing city');
    if (ad.status !== 'active') issues.push(`Status is "${ad.status}" (not active)`);
    if (!ad.images?.length && !ad.media?.length) issues.push('No images or media');
    if (!ad.whatsapp && !ad.phone) issues.push('No contact info (whatsapp/phone)');
    if (!ad.listing_type) issues.push('Missing listing_type - needs migration');
    if (!ad.main_category) issues.push('Missing main_category - needs migration');

    return Response.json({
      found: true,
      ad_id: adId,
      title: ad.title,
      status: ad.status,
      category: ad.category,
      listing_type: ad.listing_type,
      main_category: ad.main_category,
      seller_id: ad.seller_id,
      seller_name: ad.seller_name,
      has_images: !!ad.images?.length,
      image_count: ad.images?.length || 0,
      has_media: !!ad.media?.length,
      media_count: ad.media?.length || 0,
      has_contact: !!(ad.whatsapp || ad.phone),
      created_date: ad.created_date,
      updated_date: ad.updated_date,
      issues: issues.length > 0 ? issues : 'None detected'
    });

  } catch (error) {
    return Response.json({
      error: error.message,
      stack: error.stack
    }, { status: 500 });
  }
});
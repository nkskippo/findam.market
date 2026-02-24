import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    
    if (user?.role !== 'admin') {
      return Response.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
    }

    // Get all ads with deal indicators
    const allAds = await base44.asServiceRole.entities.Ad.list('-created_date', 1000);
    
    // Find ads that should be marked as deals but aren't
    const adsToFix = allAds.filter(ad => 
      (ad.deal_type || ad.deal_text || ad.is_valentine || ad.is_urgent) && 
      ad.is_deal !== true
    );

    console.log(`Found ${adsToFix.length} ads to fix`);

    // Debug: Log sample posts
    const valentineDeals = allAds.filter(ad => ad.is_valentine === true);
    const otherDeals = allAds.filter(ad => ad.deal_type && !ad.is_valentine);
    
    console.log('Sample Valentine deal:', valentineDeals[0] ? {
      id: valentineDeals[0].id,
      title: valentineDeals[0].title,
      is_deal: valentineDeals[0].is_deal,
      is_valentine: valentineDeals[0].is_valentine,
      deal_type: valentineDeals[0].deal_type,
      deal_end_date: valentineDeals[0].deal_end_date,
      listing_type: valentineDeals[0].listing_type
    } : 'None found');

    console.log('Sample other deal:', otherDeals[0] ? {
      id: otherDeals[0].id,
      title: otherDeals[0].title,
      is_deal: otherDeals[0].is_deal,
      deal_type: otherDeals[0].deal_type,
      deal_end_date: otherDeals[0].deal_end_date,
      listing_type: otherDeals[0].listing_type
    } : 'None found');

    // Update ads to set is_deal = true
    const updatePromises = adsToFix.map(ad =>
      base44.asServiceRole.entities.Ad.update(ad.id, { is_deal: true })
    );

    await Promise.all(updatePromises);

    return Response.json({
      success: true,
      fixed: adsToFix.length,
      total_ads: allAds.length,
      debug: {
        valentine_deals: valentineDeals.length,
        other_deals: otherDeals.length,
        sample_valentine: valentineDeals[0] ? {
          id: valentineDeals[0].id,
          title: valentineDeals[0].title,
          is_deal: valentineDeals[0].is_deal,
          is_valentine: valentineDeals[0].is_valentine,
          deal_type: valentineDeals[0].deal_type
        } : null,
        sample_other: otherDeals[0] ? {
          id: otherDeals[0].id,
          title: otherDeals[0].title,
          is_deal: otherDeals[0].is_deal,
          deal_type: otherDeals[0].deal_type
        } : null
      }
    });
  } catch (error) {
    console.error('Error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});
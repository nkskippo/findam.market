import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    
    // Find all ads with mismatched kids categories
    const allAds = await base44.asServiceRole.entities.Ad.list();
    
    // Find ads with kids-related values in listing_type or category
    const kidsVariants = ['Kids', 'Kids & Family', 'KIDS', 'kids & family', 'kids_family'];
    const adsToUpdate = allAds.filter(ad => 
      kidsVariants.includes(ad.listing_type) || 
      (ad.category && kidsVariants.includes(ad.category))
    );
    
    console.log(`Found ${adsToUpdate.length} ads to migrate`);
    
    let updated = 0;
    for (const ad of adsToUpdate) {
      try {
        const updates = {};
        
        // Standardize listing_type to "kids"
        if (kidsVariants.includes(ad.listing_type)) {
          updates.listing_type = 'kids';
        }
        
        // If category is kids_family, keep it, otherwise standardize
        if (ad.category && kidsVariants.includes(ad.category) && ad.category !== 'kids_family') {
          updates.category = 'kids_family';
        }
        
        if (Object.keys(updates).length > 0) {
          await base44.asServiceRole.entities.Ad.update(ad.id, updates);
          updated++;
          console.log(`Updated ad ${ad.id}: ${JSON.stringify(updates)}`);
        }
      } catch (error) {
        console.error(`Failed to update ad ${ad.id}:`, error);
      }
    }
    
    return Response.json({
      success: true,
      message: 'Kids category migration complete',
      ads_checked: allAds.length,
      ads_updated: updated
    });
  } catch (error) {
    console.error('Migration error:', error);
    return Response.json({
      success: false,
      error: error.message
    }, { status: 500 });
  }
});
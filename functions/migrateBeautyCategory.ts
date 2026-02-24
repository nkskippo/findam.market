import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    
    // Find all ads with old beauty/cosmetics category variants
    const allAds = await base44.asServiceRole.entities.Ad.list();
    
    // Old variants to migrate
    const oldVariants = ['cosmetics', 'comestics', 'Cosmetics', 'Beauty & Cosmetics', 'beauty_cosmetics', 'cosmetic'];
    const adsToUpdate = allAds.filter(ad => 
      ad.category && oldVariants.includes(ad.category)
    );
    
    console.log(`Found ${adsToUpdate.length} ads with old beauty/cosmetics category`);
    
    let updated = 0;
    for (const ad of adsToUpdate) {
      try {
        await base44.asServiceRole.entities.Ad.update(ad.id, {
          category: 'beauty_fragrance'
        });
        updated++;
        console.log(`Updated ad ${ad.id}: ${ad.category} → beauty_fragrance`);
      } catch (error) {
        console.error(`Failed to update ad ${ad.id}:`, error);
      }
    }
    
    return Response.json({
      success: true,
      message: 'Beauty category migration complete',
      ads_checked: allAds.length,
      ads_updated: updated,
      old_values_found: adsToUpdate.map(ad => ad.category).filter((v, i, a) => a.indexOf(v) === i)
    });
  } catch (error) {
    console.error('Migration error:', error);
    return Response.json({
      success: false,
      error: error.message
    }, { status: 500 });
  }
});
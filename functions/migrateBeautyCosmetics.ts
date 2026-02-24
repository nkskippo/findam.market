import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    
    // Migrate Ads
    const allAds = await base44.asServiceRole.entities.Ad.list();
    const oldVariants = ['beauty_fragrance', 'cosmetics', 'comestics', 'Cosmetics', 'Beauty & Cosmetics', 'cosmetic', 'Beauty', 'beauty'];
    const adsToUpdate = allAds.filter(ad => 
      ad.category && oldVariants.includes(ad.category)
    );
    
    console.log(`Found ${adsToUpdate.length} ads to migrate to beauty_cosmetics`);
    
    let adsUpdated = 0;
    for (const ad of adsToUpdate) {
      try {
        // Only update category field to avoid subcategory validation issues
        const updateData = { category: 'beauty_cosmetics' };
        await base44.asServiceRole.entities.Ad.update(ad.id, updateData);
        adsUpdated++;
        console.log(`Updated ad ${ad.id}: ${ad.category} → beauty_cosmetics`);
      } catch (error) {
        console.error(`Failed to update ad ${ad.id}:`, error.message);
      }
    }
    
    // Migrate Shop categories (if Shop entity exists)
    let shopsUpdated = 0;
    try {
      const allShops = await base44.asServiceRole.entities.Shop.list();
      console.log(`Checking ${allShops.length} shops for category migration`);
      
      for (const shop of allShops) {
        if (shop.categories && Array.isArray(shop.categories)) {
          const hasOldCategory = shop.categories.some(cat => oldVariants.includes(cat));
          if (hasOldCategory) {
            const updatedCategories = shop.categories.map(cat => 
              oldVariants.includes(cat) ? 'beauty_cosmetics' : cat
            );
            await base44.asServiceRole.entities.Shop.update(shop.id, {
              categories: updatedCategories
            });
            shopsUpdated++;
            console.log(`Updated shop ${shop.id} categories`);
          }
        }
      }
    } catch (error) {
      console.log('No Shop entity or error:', error.message);
    }
    
    return Response.json({
      success: true,
      message: 'Beauty cosmetics migration complete',
      ads_checked: allAds.length,
      ads_updated: adsUpdated,
      shops_updated: shopsUpdated,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Migration error:', error);
    return Response.json({
      success: false,
      error: error.message
    }, { status: 500 });
  }
});
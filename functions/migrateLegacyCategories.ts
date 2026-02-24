import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    
    if (user?.role !== 'admin') {
      return Response.json({ error: 'Admin access required' }, { status: 403 });
    }
    
    // Fetch all ads
    const allAds = await base44.asServiceRole.entities.Ad.list();
    console.log(`Checking ${allAds.length} ads for legacy categories`);
    
    // Legacy category mappings to listing_type
    const legacyCategoryMap = {
      // Old standalone categories that should be listing_type instead
      'property': 'rent',
      'services': 'service',
      'jobs': 'job',
      // Normalize other common mistakes
      'real_estate': 'rent',
      'service': 'service' // Already correct but normalize
    };
    
    let migrated = 0;
    const updates = [];
    
    for (const ad of allAds) {
      let needsUpdate = false;
      const updates = {};
      
      // Check if category is actually a listing_type
      if (legacyCategoryMap[ad.category]) {
        console.log(`Ad ${ad.id}: Migrating category '${ad.category}' to listing_type`);
        
        // If listing_type doesn't match, update it
        const correctListingType = legacyCategoryMap[ad.category];
        if (ad.listing_type !== correctListingType) {
          updates.listing_type = correctListingType;
          console.log(`  - Set listing_type: ${correctListingType}`);
        }
        
        // Clear invalid category (will need manual recategorization)
        updates.category = '';
        updates.subcategory = '';
        needsUpdate = true;
        
        console.log(`  - Cleared category/subcategory for manual fix`);
      }
      
      // Apply updates
      if (needsUpdate) {
        try {
          await base44.asServiceRole.entities.Ad.update(ad.id, updates);
          migrated++;
          console.log(`✅ Updated ad ${ad.id}`);
        } catch (error) {
          console.error(`Failed to update ad ${ad.id}:`, error.message);
        }
      }
    }
    
    return Response.json({
      success: true,
      message: 'Legacy category migration complete',
      ads_checked: allAds.length,
      ads_migrated: migrated,
      note: 'Migrated ads have blank categories and need manual recategorization'
    });
  } catch (error) {
    console.error('Migration error:', error);
    return Response.json({
      success: false,
      error: error.message
    }, { status: 500 });
  }
});
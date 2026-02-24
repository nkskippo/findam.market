import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

/**
 * Migration: Fix ads with missing or incorrect category data
 * Maps ads to correct category_id/subcategory_id or direct_category based on listing_type
 * 
 * This helps with the "No ads found" issue caused by ads having null/wrong category fields
 */
Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (user?.role !== 'admin') {
      return Response.json({ error: 'Admin only' }, { status: 403 });
    }

    console.log('[fixAdsCategories] Starting migration...');

    // Fetch all ads with null category fields
    const allAds = await base44.entities.Ad.list();
    console.log('[fixAdsCategories] Total ads:', allAds.length);

    // Filter ads that are missing category info
    const adsNeedingFix = allAds.filter(ad => {
      const isMissingCategory = !ad.category_id && !ad.subcategory_id && !ad.direct_category;
      const isMissingOrWrongListingType = !ad.listing_type;
      return isMissingCategory || isMissingOrWrongListingType;
    });

    console.log('[fixAdsCategories] Ads needing fix:', adsNeedingFix.length);

    // Categorize by listing_type and assign defaults
    let updated = 0;
    const errors = [];

    for (const ad of adsNeedingFix) {
      try {
        const updateData = {};
        
        // Ensure listing_type is set
        if (!ad.listing_type) {
          // Try to infer from legacy fields
          if (ad.category && (ad.category.includes('house') || ad.category.includes('apartment') || ad.category.includes('room'))) {
            updateData.listing_type = 'rent';
          } else if (ad.category && ad.category.includes('job')) {
            updateData.listing_type = 'job';
          } else if (ad.category && ad.category.includes('service')) {
            updateData.listing_type = 'service';
          } else {
            updateData.listing_type = 'sale'; // Default
          }
        }

        // Assign category based on listing_type
        const listingType = ad.listing_type || updateData.listing_type;
        
        if (!ad.category_id && !ad.subcategory_id && !ad.direct_category) {
          // Set sensible defaults for each listing_type
          if (listingType === 'rent') {
            updateData.direct_category = 'apartments'; // Default rent category
          } else if (listingType === 'kids') {
            updateData.direct_category = 'baby_essentials'; // Default kids category
          } else if (listingType === 'job') {
            // Jobs usually have category_id, but if missing, just leave it
            // and let the listing_type filter handle it
            console.log(`[fixAdsCategories] Ad ${ad.id} (${listingType}) has no category, keeping listing_type filter`);
          } else if (listingType === 'service' || listingType === 'sale' || listingType === 'agriculture') {
            // These need category_id from database, we can't auto-assign
            // Just log and skip
            console.log(`[fixAdsCategories] Ad ${ad.id} (${listingType}) needs manual category assignment`);
          }
        }

        // Only update if there's something to change
        if (Object.keys(updateData).length > 0) {
          await base44.entities.Ad.update(ad.id, updateData);
          updated++;
          console.log(`[fixAdsCategories] Updated ad ${ad.id}:`, updateData);
        }
      } catch (err) {
        errors.push({ adId: ad.id, error: err.message });
        console.error(`[fixAdsCategories] Error updating ad ${ad.id}:`, err.message);
      }
    }

    return Response.json({
      status: 'success',
      message: 'Migration completed',
      stats: {
        totalAds: allAds.length,
        adsNeedingFix: adsNeedingFix.length,
        updated,
        errors: errors.length,
        errorDetails: errors
      }
    });

  } catch (error) {
    console.error('[fixAdsCategories] Error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});
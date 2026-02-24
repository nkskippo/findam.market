import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

/**
 * One-time migration: Set direct_category slug for old rent/kids ads
 * Should be run once to fix existing ads that don't have direct_category set
 */
Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    // Admin-only
    if (user?.role !== 'admin') {
      return Response.json({ error: 'Admin access required' }, { status: 403 });
    }

    // Direct category mappings (from listingCategoryOptions.js)
    const REAL_ESTATE_SLUGS = [
      'houses_rent',
      'houses_sale',
      'apartments_studios',
      'land_plots',
      'commercial_property',
      'short_stay_vacation',
      'roommates_shared',
      'office_shop_rent'
    ];

    const KIDS_SLUGS = [
      'baby_essentials',
      'kids_fashion',
      'toys_games',
      'strollers_car_seats',
      'school_supplies',
      'baby_food_feeding',
      'maternity',
      'kids_furniture'
    ];

    // Fetch all rent and kids ads
    const rentAds = await base44.entities.Ad.filter({ listing_type: 'rent' }, '-created_date', 1000);
    const kidsAds = await base44.entities.Ad.filter({ listing_type: 'kids' }, '-created_date', 1000);

    const allAds = [...rentAds, ...kidsAds];
    let updated = 0;
    let failed = 0;

    for (const ad of allAds) {
      // Skip if already has direct_category
      if (ad.direct_category) {
        console.log(`[Migration] Ad ${ad.id} already has direct_category: ${ad.direct_category}`);
        continue;
      }

      let directCategory = null;

      // Try to infer from legacy fields
      if (ad.listing_type === 'rent') {
        // For rent: try to match against real estate slugs
        // If no match, default to first slug
        if (ad.category === 'houses' || ad.subcategory?.includes('house')) {
          directCategory = 'houses_rent';
        } else if (ad.subcategory?.includes('apartment') || ad.subcategory?.includes('studio')) {
          directCategory = 'apartments_studios';
        } else if (ad.subcategory?.includes('land') || ad.subcategory?.includes('plot')) {
          directCategory = 'land_plots';
        } else if (ad.subcategory?.includes('commercial') || ad.subcategory?.includes('shop')) {
          directCategory = 'commercial_property';
        } else if (ad.subcategory?.includes('office')) {
          directCategory = 'office_shop_rent';
        } else if (ad.subcategory?.includes('room')) {
          directCategory = 'roommates_shared';
        } else {
          // Default for rent
          directCategory = 'houses_rent';
        }
      } else if (ad.listing_type === 'kids') {
        // For kids: try to match against kids slugs
        if (ad.subcategory?.includes('baby') || ad.subcategory?.includes('infant')) {
          directCategory = 'baby_essentials';
        } else if (ad.subcategory?.includes('clothing') || ad.subcategory?.includes('fashion')) {
          directCategory = 'kids_fashion';
        } else if (ad.subcategory?.includes('toy') || ad.subcategory?.includes('game')) {
          directCategory = 'toys_games';
        } else if (ad.subcategory?.includes('stroller') || ad.subcategory?.includes('car seat')) {
          directCategory = 'strollers_car_seats';
        } else if (ad.subcategory?.includes('school') || ad.subcategory?.includes('supply')) {
          directCategory = 'school_supplies';
        } else if (ad.subcategory?.includes('food') || ad.subcategory?.includes('feeding')) {
          directCategory = 'baby_food_feeding';
        } else if (ad.subcategory?.includes('maternity')) {
          directCategory = 'maternity';
        } else if (ad.subcategory?.includes('furniture')) {
          directCategory = 'kids_furniture';
        } else {
          // Default for kids
          directCategory = 'baby_essentials';
        }
      }

      if (directCategory) {
        try {
          await base44.entities.Ad.update(ad.id, { direct_category: directCategory });
          updated++;
          console.log(`[Migration] ✅ Ad ${ad.id}: set direct_category=${directCategory}`);
        } catch (err) {
          failed++;
          console.error(`[Migration] ❌ Failed to update ad ${ad.id}:`, err);
        }
      }
    }

    return Response.json({
      success: true,
      total_ads: allAds.length,
      updated,
      failed,
      message: `Migrated ${updated} ads, ${failed} failures`
    });
  } catch (error) {
    console.error('[Migration] Error:', error);
    return Response.json(
      { error: error.message },
      { status: 500 }
    );
  }
});
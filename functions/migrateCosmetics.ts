import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

/**
 * Migrate old "cosmetics" category to "beauty_fragrance"
 * and remove old Category entity records if they exist
 */
Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    // Only admin can run migrations
    if (user?.role !== 'admin') {
      return Response.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
    }

    console.log('Starting cosmetics → beauty_fragrance migration...');

    // 1. Update all Ad records with category="cosmetics" to "beauty_fragrance"
    const cosmeticsAds = await base44.asServiceRole.entities.Ad.filter({ category: 'cosmetics' });
    console.log(`Found ${cosmeticsAds.length} ads with category="cosmetics"`);

    let updatedCount = 0;
    for (const ad of cosmeticsAds) {
      await base44.asServiceRole.entities.Ad.update(ad.id, { category: 'beauty_fragrance' });
      updatedCount++;
    }
    console.log(`Updated ${updatedCount} ads to category="beauty_fragrance"`);

    // 2. Remove old Category entity records with "cosmetics" slug (if they exist)
    let deletedCategories = 0;
    try {
      const oldCategories = await base44.asServiceRole.entities.Category.filter({ slug: 'cosmetics' });
      console.log(`Found ${oldCategories.length} Category entities with slug="cosmetics"`);
      
      for (const cat of oldCategories) {
        await base44.asServiceRole.entities.Category.delete(cat.id);
        deletedCategories++;
      }
      console.log(`Deleted ${deletedCategories} old Category entities`);
    } catch (e) {
      console.log('No old Category entities to delete:', e.message);
    }

    return Response.json({
      success: true,
      message: 'Migration complete',
      ads_updated: updatedCount,
      categories_deleted: deletedCategories
    });

  } catch (error) {
    console.error('Migration error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (user?.role !== 'admin') {
      return Response.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
    }

    // Fetch all categories
    const categories = await base44.asServiceRole.entities.Category.list();
    
    // Create lookup maps
    const categoryMap = {};
    categories.forEach(cat => {
      categoryMap[cat.slug] = cat.id;
    });

    // Fetch all ads
    const ads = await base44.asServiceRole.entities.Ad.list();
    
    let updated = 0;
    let skipped = 0;
    const errors = [];

    for (const ad of ads) {
      // Skip if already migrated
      if (ad.category_id && ad.subcategory_id) {
        skipped++;
        continue;
      }

      try {
        const updateData = {};
        
        // Map category slug to category_id
        if (ad.category && !ad.category_id) {
          const categoryId = categoryMap[ad.category];
          if (categoryId) {
            updateData.category_id = categoryId;
          } else {
            // Find "Other" category for this type
            const otherCategory = categories.find(c => 
              c.slug === 'other' && 
              !c.parent_id && 
              (c.type === ad.listing_type || 
               (ad.listing_type === 'sale' && c.type === 'buy') ||
               (ad.listing_type === 'rent' && c.type === 'real_estate'))
            );
            if (otherCategory) {
              updateData.category_id = otherCategory.id;
            }
          }
        }

        // Map subcategory name to subcategory_id
        if (ad.subcategory && !ad.subcategory_id && updateData.category_id) {
          // Find subcategory with matching name under the parent
          const subcategory = categories.find(c => 
            c.parent_id === updateData.category_id &&
            (c.name.toLowerCase() === ad.subcategory.toLowerCase() ||
             c.slug === ad.subcategory.toLowerCase().replace(/[^a-z0-9]/g, '_'))
          );
          
          if (subcategory) {
            updateData.subcategory_id = subcategory.id;
          } else {
            // Find "Other" subcategory under parent
            const otherSub = categories.find(c => 
              c.parent_id === updateData.category_id && 
              c.slug === 'other'
            );
            if (otherSub) {
              updateData.subcategory_id = otherSub.id;
            }
          }
        }

        if (Object.keys(updateData).length > 0) {
          await base44.asServiceRole.entities.Ad.update(ad.id, updateData);
          updated++;
        }
      } catch (err) {
        errors.push({ ad_id: ad.id, error: err.message });
        console.error(`Failed to migrate ad ${ad.id}:`, err);
      }
    }

    return Response.json({
      success: true,
      total: ads.length,
      updated,
      skipped,
      errors: errors.length,
      error_details: errors.slice(0, 10)
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});
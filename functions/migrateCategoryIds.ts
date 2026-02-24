import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

// Legacy category/subcategory to new subcategory slug mapping
const CATEGORY_MAPPING = {
  // Property/Real Estate (rent)
  'property/apartments': 'apartments',
  'property/houses': 'houses',
  'property/rooms': 'rooms_studios',
  'property/land': 'land_lease',
  'property/shops': 'shops_commercial',
  'property/commercial': 'shops_commercial',
  
  // Vehicles
  'vehicles/cars': 'cars',
  'vehicles/motorcycles': 'motorcycles',
  'vehicles/trucks': 'trucks',
  'vehicles/parts': 'parts_accessories',
  
  // Electronics
  'electronics/phones': 'phones_accessories',
  'electronics/computers': 'phones_accessories',
  'electronics/laptops': 'phones_accessories',
  'electronics/tvs': 'electronics',
  
  // Fashion
  'fashion/mens': 'fashion',
  'fashion/womens': 'fashion',
  'fashion/kids': 'kids_fashion',
  'fashion/shoes': 'shoes_bags',
  
  // Cosmetics -> Beauty & Cosmetics
  'cosmetics/skincare': 'beauty_cosmetics',
  'cosmetics/makeup': 'beauty_cosmetics',
  'cosmetics/haircare': 'beauty_cosmetics',
  
  // Furniture -> Home & Furniture
  'furniture/sofas': 'home_furniture',
  'furniture/beds': 'home_furniture',
  'furniture/tables': 'home_furniture',
  
  // Services
  'services/cleaning': 'cleaning',
  'services/plumbing': 'repair',
  'services/electrical': 'installation',
  'services/construction': 'construction',
  
  // Jobs
  'jobs/it': 'tech_it',
  'jobs/sales': 'sales_marketing',
  'jobs/healthcare': 'healthcare',
  'jobs/education': 'teaching_education',
  'jobs/hospitality': 'hotel_hospitality',
  
  // Agriculture
  'agriculture/livestock': 'agriculture',
  'agriculture/crops': 'agriculture',
  'agriculture/equipment': 'agriculture'
};

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    
    // Admin auth check
    const user = await base44.auth.me();
    if (user?.role !== 'admin') {
      return Response.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
    }

    console.log('[Migration] Starting category ID migration...');
    
    // 1. Fetch all categories from database
    const allCategories = await base44.asServiceRole.entities.Category.list();
    console.log(`[Migration] Loaded ${allCategories.length} categories from database`);
    
    // Create lookup maps
    const categoryBySlug = new Map();
    const subcategoryBySlug = new Map();
    
    allCategories.forEach(cat => {
      if (cat.parent_id) {
        // It's a subcategory
        subcategoryBySlug.set(cat.slug, cat);
      } else {
        // It's a main category
        categoryBySlug.set(cat.slug, cat);
      }
    });
    
    console.log(`[Migration] Found ${categoryBySlug.size} main categories, ${subcategoryBySlug.size} subcategories`);
    
    // 2. Fetch all ads without category_id or subcategory_id
    const unmigrated = await base44.asServiceRole.entities.Ad.filter({
      $or: [
        { category_id: null },
        { subcategory_id: null }
      ]
    });
    
    console.log(`[Migration] Found ${unmigrated.length} ads to migrate`);
    
    let migrated = 0;
    let failed = 0;
    const errors = [];
    
    // 3. Migrate each ad
    for (const ad of unmigrated) {
      try {
        // Store legacy values
        const legacyCategory = ad.category || '';
        const legacySubcategory = ad.subcategory || '';
        
        // Skip if already has both IDs
        if (ad.category_id && ad.subcategory_id) {
          console.log(`[Migration] Skipping ad ${ad.id} - already migrated`);
          continue;
        }
        
        let matchedSubcategory = null;
        let matchedCategory = null;
        
        // Try direct mapping first
        const mappingKey = `${legacyCategory}/${legacySubcategory}`.toLowerCase();
        const targetSlug = CATEGORY_MAPPING[mappingKey];
        
        if (targetSlug) {
          matchedSubcategory = subcategoryBySlug.get(targetSlug);
        }
        
        // Fallback: Try matching by slug
        if (!matchedSubcategory && legacySubcategory) {
          const subcatSlug = legacySubcategory.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
          matchedSubcategory = subcategoryBySlug.get(subcatSlug);
        }
        
        // Fallback: Find "Other" subcategory under the main category
        if (!matchedSubcategory && legacyCategory) {
          const mainCat = categoryBySlug.get(legacyCategory);
          if (mainCat) {
            // Find "Other" subcategory under this parent
            matchedSubcategory = allCategories.find(
              cat => cat.parent_id === mainCat.id && cat.slug === 'other'
            );
            matchedCategory = mainCat;
          }
        }
        
        // Ultimate fallback: Assign to first category's "Other"
        if (!matchedSubcategory) {
          const firstMainCat = Array.from(categoryBySlug.values())[0];
          matchedSubcategory = allCategories.find(
            cat => cat.parent_id === firstMainCat.id && cat.slug === 'other'
          );
          matchedCategory = firstMainCat;
        }
        
        if (matchedSubcategory) {
          // Get parent category if not already found
          if (!matchedCategory) {
            matchedCategory = allCategories.find(cat => cat.id === matchedSubcategory.parent_id);
          }
          
          // Update ad
          await base44.asServiceRole.entities.Ad.update(ad.id, {
            category_id: matchedCategory?.id || null,
            subcategory_id: matchedSubcategory.id,
            legacy_category: legacyCategory,
            legacy_subcategory: legacySubcategory
          });
          
          migrated++;
          console.log(`[Migration] ✓ Migrated ad ${ad.id}: ${legacyCategory}/${legacySubcategory} -> ${matchedCategory?.name}/${matchedSubcategory.name}`);
        } else {
          failed++;
          const error = `No match found for ${legacyCategory}/${legacySubcategory}`;
          errors.push({ ad_id: ad.id, error });
          console.log(`[Migration] ✗ Failed ad ${ad.id}: ${error}`);
        }
      } catch (error) {
        failed++;
        errors.push({ ad_id: ad.id, error: error.message });
        console.error(`[Migration] Error migrating ad ${ad.id}:`, error);
      }
    }
    
    const result = {
      success: true,
      total: unmigrated.length,
      migrated,
      failed,
      errors: errors.length > 0 ? errors : undefined,
      summary: {
        message: `Migration complete: ${migrated} ads migrated, ${failed} failed`,
        timestamp: new Date().toISOString()
      }
    };
    
    console.log('[Migration] Complete:', result.summary.message);
    
    return Response.json(result);
  } catch (error) {
    console.error('[Migration] Fatal error:', error);
    return Response.json({
      success: false,
      error: error.message,
      stack: error.stack
    }, { status: 500 });
  }
});
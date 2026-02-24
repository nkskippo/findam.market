import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

// Keyword mappings for auto-categorization
const CATEGORY_MAPPINGS = {
  rent_property: {
    keywords: ['house', 'apartment', 'flat', 'property', 'room', 'studio', 'bedroom', 'living', 'rent', 'apartment for rent', 'house for rent'],
    listing_type: 'rent',
    main_category: 'RENT',
    subcategory: 'Properties',
    rental_type: 'property'
  },
  rent_vehicle: {
    keywords: ['car rental', 'vehicle rental', 'rent car', 'rent vehicle', 'taxi', 'hire car', 'vehicle for rent'],
    listing_type: 'rent',
    main_category: 'RENT',
    subcategory: 'Vehicles',
    rental_type: 'vehicle'
  },
  services: {
    keywords: ['plumber', 'electrician', 'repair', 'cleaning', 'makeup', 'hair', 'salon', 'painter', 'carpenter', 'mechanic', 'service', 'delivery', 'moving', 'catering', 'event', 'photography', 'videography', 'design', 'tutor', 'coach', 'consultant'],
    listing_type: 'service',
    main_category: 'SERVICES',
    subcategory: 'General Service'
  },
  jobs: {
    keywords: ['job', 'hiring', 'vacancy', 'position', 'employment', 'work', 'recruit', 'staff wanted', 'seeking', 'apply now'],
    listing_type: 'job',
    main_category: 'JOBS',
    subcategory: 'General Job'
  },
  kids: {
    keywords: ['toy', 'baby', 'kids', 'child', 'school supplies', 'daycare', 'school', 'stroller', 'crib', 'nursery'],
    listing_type: 'sale',
    main_category: 'KIDS',
    subcategory: 'Kids Products'
  },
  electronics: {
    keywords: ['phone', 'laptop', 'computer', 'tablet', 'tv', 'television', 'screen', 'monitor', 'keyboard', 'mouse', 'headphone', 'speaker', 'camera', 'electronic', 'device'],
    listing_type: 'sale',
    main_category: 'BUY',
    subcategory: 'Electronics'
  },
  fashion: {
    keywords: ['dress', 'shirt', 'pant', 'jeans', 'skirt', 'blouse', 'suit', 'coat', 'jacket', 'sweater', 'shoes', 'bag', 'purse', 'fashion', 'clothing', 'clothes', 'shoe', 'wear', 'apparel'],
    listing_type: 'sale',
    main_category: 'BUY',
    subcategory: 'Fashion'
  },
  furniture: {
    keywords: ['furniture', 'table', 'chair', 'bed', 'sofa', 'couch', 'desk', 'cabinet', 'shelf', 'door', 'window'],
    listing_type: 'sale',
    main_category: 'BUY',
    subcategory: 'Furniture'
  },
  beauty: {
    keywords: ['cosmetics', 'makeup', 'cream', 'lotion', 'perfume', 'fragrance', 'beauty', 'skincare', 'hair product'],
    listing_type: 'sale',
    main_category: 'BUY',
    subcategory: 'Beauty'
  }
};

// Function to check if text contains keywords
function matchesKeywords(text, keywords) {
  if (!text) return false;
  const lowerText = text.toLowerCase();
  return keywords.some(keyword => lowerText.includes(keyword.toLowerCase()));
}

// Function to categorize a post
function categorizePost(post) {
  const searchText = `${post.title || ''} ${post.description || ''} ${post.category || ''}`.toLowerCase();

  // Check each category mapping in priority order
  for (const [key, mapping] of Object.entries(CATEGORY_MAPPINGS)) {
    if (matchesKeywords(searchText, mapping.keywords)) {
      return {
        listing_type: mapping.listing_type,
        main_category: mapping.main_category,
        subcategory: mapping.subcategory,
        rental_type: mapping.rental_type || null,
        auto_categorized: true,
        matched_pattern: key
      };
    }
  }

  // Default fallback
  return {
    listing_type: 'sale',
    main_category: 'BUY',
    subcategory: 'Other',
    rental_type: null,
    auto_categorized: false,
    matched_pattern: 'default'
  };
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    // Only admin can run migration
    if (user?.role !== 'admin') {
      return Response.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
    }

    const body = await req.json();
    const dryRun = body.dry_run || false;

    console.log(`[Migration] Starting post categorization - Dry run: ${dryRun}`);

    // Fetch all posts
    const allPosts = await base44.asServiceRole.entities.Ad.list();
    console.log(`[Migration] Found ${allPosts.length} total posts`);

    const stats = {
      total: allPosts.length,
      updated: 0,
      skipped: 0,
      by_category: {},
      by_pattern: {},
      errors: []
    };

    const updates = [];

    // Process each post
    for (const post of allPosts) {
      try {
        // Skip if already has proper categorization
        if (post.listing_type && post.main_category) {
          stats.skipped++;
          continue;
        }

        // Categorize the post
        const categorization = categorizePost(post);

        // Prepare update
        const updateData = {
          listing_type: post.listing_type || categorization.listing_type,
          main_category: post.main_category || categorization.main_category,
          subcategory: post.subcategory || categorization.subcategory,
        };

        if (categorization.rental_type) {
          updateData.rental_type = categorization.rental_type;
        }

        updates.push({
          id: post.id,
          title: post.title,
          updateData,
          matched_pattern: categorization.matched_pattern
        });

        // Update stats
        stats.by_category[categorization.main_category] = (stats.by_category[categorization.main_category] || 0) + 1;
        stats.by_pattern[categorization.matched_pattern] = (stats.by_pattern[categorization.matched_pattern] || 0) + 1;
        stats.updated++;

      } catch (error) {
        stats.errors.push({
          post_id: post.id,
          error: error.message
        });
        console.error(`[Migration] Error processing post ${post.id}:`, error);
      }
    }

    console.log(`[Migration] Processed ${stats.updated} posts for update`);
    console.log(`[Migration] Stats:`, JSON.stringify(stats, null, 2));

    // Apply updates if not dry run
    if (!dryRun) {
      let successCount = 0;
      for (const update of updates) {
        try {
          await base44.asServiceRole.entities.Ad.update(update.id, update.updateData);
          successCount++;
        } catch (error) {
          stats.errors.push({
            post_id: update.id,
            error: `Failed to update: ${error.message}`
          });
        }
      }
      console.log(`[Migration] Successfully updated ${successCount} posts`);
      stats.successfully_updated = successCount;
    }

    return Response.json({
      success: true,
      dry_run: dryRun,
      stats,
      sample_updates: updates.slice(0, 5)
    });

  } catch (error) {
    console.error('[Migration] Fatal error:', error);
    return Response.json({
      error: error.message,
      stack: error.stack
    }, { status: 500 });
  }
});
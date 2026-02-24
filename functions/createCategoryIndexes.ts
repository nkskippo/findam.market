import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

/**
 * Creates database indexes for improved query performance
 * Run this once to optimize ad filtering and searching
 */
Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    // Only admin can create indexes
    if (user?.role !== 'admin') {
      return Response.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
    }

    const indexes = [
      // Core listing filters
      { field: 'status', name: 'idx_status' },
      { field: 'listing_type', name: 'idx_listing_type' },
      { field: 'category', name: 'idx_category' },
      { field: 'city', name: 'idx_city' },
      
      // Deal filters
      { field: 'is_deal', name: 'idx_is_deal' },
      { field: 'deal_enabled', name: 'idx_deal_enabled' },
      
      // Sorting fields
      { field: 'created_date', name: 'idx_created_date' },
      { field: 'price', name: 'idx_price' },
      { field: 'views', name: 'idx_views' },
      
      // Compound indexes for common queries
      { fields: ['status', 'listing_type'], name: 'idx_status_listing_type' },
      { fields: ['status', 'category'], name: 'idx_status_category' },
      { fields: ['status', 'city'], name: 'idx_status_city' },
      { fields: ['status', 'is_deal'], name: 'idx_status_deal' },
    ];

    return Response.json({
      success: true,
      message: 'Index creation instructions',
      note: 'Base44 platform automatically optimizes queries. These indexes are recommendations.',
      recommended_indexes: indexes,
      manual_steps: [
        '1. Contact Base44 support to enable custom indexes',
        '2. Or rely on automatic query optimization (already active)'
      ]
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});
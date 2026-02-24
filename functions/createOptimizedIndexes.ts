import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    // Only admins can create indexes
    if (user?.role !== 'admin') {
      return Response.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
    }

    const results = [];

    // Index 1: Main search queries (category, city, status, created_date)
    try {
      await base44.asServiceRole.functions.invoke('createIndex', {
        entity: 'Ad',
        fields: ['category', 'city', 'status', 'created_date'],
        name: 'idx_ad_search_main'
      });
      results.push({ index: 'idx_ad_search_main', status: 'created' });
    } catch (e) {
      results.push({ index: 'idx_ad_search_main', status: 'error', error: e.message });
    }

    // Index 2: Seller ads lookup
    try {
      await base44.asServiceRole.functions.invoke('createIndex', {
        entity: 'Ad',
        fields: ['seller_id', 'status'],
        name: 'idx_ad_seller'
      });
      results.push({ index: 'idx_ad_seller', status: 'created' });
    } catch (e) {
      results.push({ index: 'idx_ad_seller', status: 'error', error: e.message });
    }

    // Index 3: Trending/popular queries (whatsapp_clicks DESC)
    try {
      await base44.asServiceRole.functions.invoke('createIndex', {
        entity: 'Ad',
        fields: ['whatsapp_clicks'],
        name: 'idx_ad_trending',
        descending: true
      });
      results.push({ index: 'idx_ad_trending', status: 'created' });
    } catch (e) {
      results.push({ index: 'idx_ad_trending', status: 'error', error: e.message });
    }

    // Index 4: Homepage feed (listing_type, status, created_date)
    try {
      await base44.asServiceRole.functions.invoke('createIndex', {
        entity: 'Ad',
        fields: ['listing_type', 'status', 'created_date'],
        name: 'idx_ad_homepage'
      });
      results.push({ index: 'idx_ad_homepage', status: 'created' });
    } catch (e) {
      results.push({ index: 'idx_ad_homepage', status: 'error', error: e.message });
    }

    // Index 5: Subcategory filtering
    try {
      await base44.asServiceRole.functions.invoke('createIndex', {
        entity: 'Ad',
        fields: ['category', 'subcategory', 'status'],
        name: 'idx_ad_subcategory'
      });
      results.push({ index: 'idx_ad_subcategory', status: 'created' });
    } catch (e) {
      results.push({ index: 'idx_ad_subcategory', status: 'error', error: e.message });
    }

    // Index 6: Location-based queries
    try {
      await base44.asServiceRole.functions.invoke('createIndex', {
        entity: 'Ad',
        fields: ['city', 'town', 'status'],
        name: 'idx_ad_location'
      });
      results.push({ index: 'idx_ad_location', status: 'created' });
    } catch (e) {
      results.push({ index: 'idx_ad_location', status: 'error', error: e.message });
    }

    // Index 7: Views sorting
    try {
      await base44.asServiceRole.functions.invoke('createIndex', {
        entity: 'Ad',
        fields: ['views'],
        name: 'idx_ad_views',
        descending: true
      });
      results.push({ index: 'idx_ad_views', status: 'created' });
    } catch (e) {
      results.push({ index: 'idx_ad_views', status: 'error', error: e.message });
    }

    return Response.json({
      success: true,
      message: 'Database optimization indexes created',
      results
    });

  } catch (error) {
    console.error('Index creation error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});
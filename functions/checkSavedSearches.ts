import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    // This function should be called by a scheduled automation every hour
    const savedSearches = await base44.asServiceRole.entities.SavedSearch.filter({ notify: true });

    for (const search of savedSearches) {
      // Get ads created since last check
      const lastChecked = search.last_checked || search.created_date;
      const allAds = await base44.asServiceRole.entities.Ad.filter({ status: 'active' });
      
      const matchingAds = allAds.filter(ad => {
        // Filter by date
        if (new Date(ad.created_date) <= new Date(lastChecked)) return false;
        
        // Filter by search criteria
        if (search.category && ad.category !== search.category) return false;
        if (search.city && ad.city !== search.city) return false;
        if (search.min_price && ad.price < search.min_price) return false;
        if (search.max_price && ad.price > search.max_price) return false;
        if (search.keywords) {
          const kw = search.keywords.toLowerCase();
          const matchesKeywords = 
            ad.title?.toLowerCase().includes(kw) ||
            ad.description?.toLowerCase().includes(kw);
          if (!matchesKeywords) return false;
        }
        
        return true;
      });

      // Create notification if there are matches
      if (matchingAds.length > 0) {
        await base44.asServiceRole.entities.Notification.create({
          user_id: search.user_id,
          type: 'saved_search',
          title: `${matchingAds.length} New Match${matchingAds.length > 1 ? 'es' : ''}`,
          message: `"${search.name}" has ${matchingAds.length} new matching ad${matchingAds.length > 1 ? 's' : ''}`,
          link: `/SavedSearches`,
          related_id: search.id
        });
      }

      // Update last_checked
      await base44.asServiceRole.entities.SavedSearch.update(search.id, {
        last_checked: new Date().toISOString()
      });
    }

    return Response.json({ 
      success: true, 
      checked: savedSearches.length,
      message: 'Saved searches checked successfully'
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});
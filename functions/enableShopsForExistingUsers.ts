import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        // Only admins can run this migration
        if (user?.role !== 'admin') {
            return Response.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
        }

        // Get all active ads
        const allAds = await base44.asServiceRole.entities.Ad.filter({ status: 'active' });

        // Group ads by seller
        const sellerAds = {};
        for (const ad of allAds) {
            if (!ad.seller_id) continue;
            
            if (!sellerAds[ad.seller_id]) {
                sellerAds[ad.seller_id] = [];
            }
            sellerAds[ad.seller_id].push(ad);
        }

        const updates = [];
        
        // Enable shop for each seller with ads
        for (const [sellerId, ads] of Object.entries(sellerAds)) {
            try {
                // Get user details
                const users = await base44.asServiceRole.entities.User.filter({ id: sellerId });
                if (users.length === 0) continue;
                
                const seller = users[0];
                
                // Skip if shop already enabled
                if (seller.shop_enabled) continue;

                // Determine shop category based on most common category in their ads
                const categoryCounts = {};
                for (const ad of ads) {
                    categoryCounts[ad.category] = (categoryCounts[ad.category] || 0) + 1;
                }
                
                const shopCategory = Object.entries(categoryCounts)
                    .sort((a, b) => b[1] - a[1])[0][0];

                // Determine shop categories (all unique categories from their ads)
                const shopCategories = [...new Set(ads.map(ad => ad.category))].filter(Boolean);

                // Generate shop name from user's full name
                const shopName = seller.shop_name || `${seller.full_name}'s Shop`;
                const shopDescription = seller.shop_description || `Welcome to my shop! Browse my ${ads.length} listings in ${shopCategories.join(', ')}.`;

                // Update user with shop settings - preserve existing settings if any
                await base44.asServiceRole.entities.User.update(sellerId, {
                    shop_enabled: true,
                    shop_name: shopName,
                    shop_category: shopCategory,
                    shop_categories: shopCategories,
                    shop_description: shopDescription
                });

                // All existing ads are now automatically part of the shop (filtered by seller_id)
                const adsByCategory = {};
                for (const ad of ads) {
                    if (!adsByCategory[ad.category]) {
                        adsByCategory[ad.category] = [];
                    }
                    adsByCategory[ad.category].push({
                        id: ad.id,
                        title: ad.title
                    });
                }

                updates.push({
                    user_id: sellerId,
                    user_name: seller.full_name,
                    shop_name: shopName,
                    shop_category: shopCategory,
                    shop_categories: shopCategories,
                    total_ads: ads.length,
                    ads_by_category: adsByCategory
                });

            } catch (error) {
                console.error(`Error updating seller ${sellerId}:`, error);
            }
        }

        return Response.json({
            success: true,
            message: `Successfully enabled shops for ${updates.length} users`,
            updates: updates
        });

    } catch (error) {
        console.error('Migration error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});
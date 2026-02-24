import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (user?.role !== 'admin') {
            return Response.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
        }

        // Get all active paid ads
        const ads = await base44.asServiceRole.entities.Ad.filter({ 
            status: 'active' 
        });

        const now = new Date();
        const expiredAds = ads.filter(ad => {
            // Skip free ads
            if (ad.plan === 'free') return false;
            
            // Check if expired
            if (ad.expires_at) {
                const expiryDate = new Date(ad.expires_at);
                return expiryDate < now;
            }
            
            return false;
        });

        const downgradedCount = expiredAds.length;

        // Downgrade expired ads to free
        for (const ad of expiredAds) {
            await base44.asServiceRole.entities.Ad.update(ad.id, {
                plan: 'free',
                is_featured: false,
                is_urgent: false,
                urgency_label: null,
                // Keep status as 'active' so ad remains visible
            });

            // Notify seller
            if (ad.seller_id) {
                await base44.asServiceRole.entities.Notification.create({
                    user_id: ad.seller_id,
                    type: 'ad_status',
                    title: '📋 Ad Plan Expired',
                    message: `Your ad "${ad.title}" has been downgraded to Free plan. Upgrade to boost visibility!`,
                    link: `/AdDetails?id=${ad.id}`
                });
            }
        }

        return Response.json({ 
            success: true, 
            downgraded: downgradedCount,
            message: `${downgradedCount} ads downgraded to free plan`
        });
    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (user?.role !== 'admin') {
            return Response.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
        }

        const tiktokAccessToken = Deno.env.get('TIKTOK_ACCESS_TOKEN');
        const tiktokAdvertiserId = Deno.env.get('TIKTOK_ADVERTISER_ID');

        if (!tiktokAccessToken || !tiktokAdvertiserId) {
            return Response.json({
                error: 'TikTok credentials not configured'
            }, { status: 400 });
        }

        const payload = await req.json().catch(() => ({}));
        const adId = payload.ad_id;

        if (!adId) {
            return Response.json({ error: 'ad_id is required' }, { status: 400 });
        }

        // Get the ad from database
        const ad = await base44.asServiceRole.entities.Ad.filter({ id: adId });
        if (!ad || ad.length === 0) {
            return Response.json({ error: 'Ad not found' }, { status: 404 });
        }

        const adData = ad[0];
        if (!adData.tiktok_ad_id) {
            return Response.json({
                status: 'not_promoted',
                message: 'This ad has not been promoted to TikTok yet'
            });
        }

        // Check campaign status from TikTok API
        const campaignId = adData.tiktok_ad_id;
        const response = await fetch(
            `https://business-api.tiktok.com/open_api/v1.3/campaign/get/?advertiser_id=${tiktokAdvertiserId}&campaign_ids=["${campaignId}"]`,
            {
                headers: {
                    'Access-Token': tiktokAccessToken,
                    'Content-Type': 'application/json'
                }
            }
        );

        const result = await response.json();

        if (result.code !== 0) {
            return Response.json({
                status: 'error',
                message: result.message || 'Failed to fetch campaign status',
                tiktok_ad_id: campaignId,
                promoted_at: adData.tiktok_promoted_at
            });
        }

        const campaignData = result.data?.list?.[0];
        if (!campaignData) {
            return Response.json({
                status: 'not_found',
                message: 'Campaign not found on TikTok',
                tiktok_ad_id: campaignId,
                promoted_at: adData.tiktok_promoted_at
            });
        }

        return Response.json({
            status: 'success',
            campaign: {
                id: campaignData.campaign_id,
                name: campaignData.campaign_name,
                status: campaignData.operation_status, // ENABLE, DISABLE, DELETE
                budget: campaignData.budget,
                budget_mode: campaignData.budget_mode,
                created_at: adData.tiktok_promoted_at,
                objective: campaignData.objective_type
            }
        });

    } catch (error) {
        console.error('TikTok status check error:', error);
        return Response.json({
            error: error.message,
            status: 'error'
        }, { status: 500 });
    }
});
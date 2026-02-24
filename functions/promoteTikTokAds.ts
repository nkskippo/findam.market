import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        // Only admins can run this function
        if (user?.role !== 'admin') {
            return Response.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
        }

        const tiktokAccessToken = Deno.env.get('TIKTOK_ACCESS_TOKEN');
        const tiktokAdvertiserId = Deno.env.get('TIKTOK_ADVERTISER_ID');

        if (!tiktokAccessToken || !tiktokAdvertiserId) {
            return Response.json({
                error: 'TikTok credentials not configured. Please set TIKTOK_ACCESS_TOKEN and TIKTOK_ADVERTISER_ID secrets.'
            }, { status: 400 });
        }

        // Get payload
        const payload = await req.json().catch(() => ({}));
        const requestedAdIds = payload.ad_ids || [];
        const budget = payload.budget || 10; // Daily budget in USD
        const durationDays = payload.duration_days || 7;
        const targetLocation = payload.location || 'CM'; // Cameroon

        // Fetch ads eligible for TikTok promotion
        let eligibleAds = await base44.asServiceRole.entities.Ad.filter({
            status: 'active'
        });

        // Filter by requested ad IDs if provided
        if (requestedAdIds.length > 0) {
            eligibleAds = eligibleAds.filter(ad => requestedAdIds.includes(ad.id));
        }

        const results = [];
        const errors = [];

        for (const ad of eligibleAds) {
            try {
                // Skip if already promoted in the last 7 days
                if (ad.tiktok_promoted_at) {
                    const lastPromoted = new Date(ad.tiktok_promoted_at);
                    const daysSincePromotion = (Date.now() - lastPromoted.getTime()) / (1000 * 60 * 60 * 24);
                    if (daysSincePromotion < 7) {
                        continue;
                    }
                }

                const adDetailsUrl = `https://${req.headers.get('host')}/AdDetails?id=${ad.id}`;
                
                // Step 1: Create Campaign
                const campaignResponse = await fetch(
                    'https://business-api.tiktok.com/open_api/v1.3/campaign/create/',
                    {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'Access-Token': tiktokAccessToken
                        },
                        body: JSON.stringify({
                            advertiser_id: tiktokAdvertiserId,
                            campaign_name: `FindAm - ${ad.title}`,
                            objective_type: 'TRAFFIC',
                            budget_mode: 'BUDGET_MODE_TOTAL',
                            budget: budget * durationDays, // Total budget
                        })
                    }
                );

                const campaignData = await campaignResponse.json();
                if (campaignData.code !== 0) {
                    throw new Error(`Campaign creation failed: ${campaignData.message}`);
                }

                const campaignId = campaignData.data.campaign_id;

                // Step 2: Create Ad Group
                const endDate = new Date();
                endDate.setDate(endDate.getDate() + durationDays);

                const adGroupResponse = await fetch(
                    'https://business-api.tiktok.com/open_api/v1.3/adgroup/create/',
                    {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'Access-Token': tiktokAccessToken
                        },
                        body: JSON.stringify({
                            advertiser_id: tiktokAdvertiserId,
                            campaign_id: campaignId,
                            adgroup_name: `FindAm - ${ad.title} - AdGroup`,
                            placement_type: 'PLACEMENT_TYPE_AUTOMATIC',
                            location_ids: [targetLocation],
                            budget_mode: 'BUDGET_MODE_DAY',
                            budget: budget,
                            schedule_type: 'SCHEDULE_START_END',
                            schedule_start_time: new Date().toISOString(),
                            schedule_end_time: endDate.toISOString(),
                            billing_event: 'CPC',
                            bid_type: 'BID_TYPE_CUSTOM',
                            bid: 0.10, // $0.10 per click
                            optimization_goal: 'CLICK'
                        })
                    }
                );

                const adGroupData = await adGroupResponse.json();
                if (adGroupData.code !== 0) {
                    throw new Error(`Ad Group creation failed: ${adGroupData.message}`);
                }

                const adGroupId = adGroupData.data.adgroup_id;

                // Step 3: Create Ad (with image/video creative)
                const adCreateResponse = await fetch(
                    'https://business-api.tiktok.com/open_api/v1.3/ad/create/',
                    {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'Access-Token': tiktokAccessToken
                        },
                        body: JSON.stringify({
                            advertiser_id: tiktokAdvertiserId,
                            adgroup_id: adGroupId,
                            ad_name: `FindAm - ${ad.title}`,
                            ad_text: ad.description?.substring(0, 100) || ad.title,
                            call_to_action: 'LEARN_MORE',
                            landing_page_url: adDetailsUrl,
                            display_name: 'FindAm',
                            identity_type: 'CUSTOMIZED_USER',
                            identity_id: tiktokAdvertiserId,
                            creative_authorized: true
                        })
                    }
                );

                const adData = await adCreateResponse.json();
                if (adData.code !== 0) {
                    throw new Error(`Ad creation failed: ${adData.message}`);
                }

                // Update ad in database
                await base44.asServiceRole.entities.Ad.update(ad.id, {
                    tiktok_ad_id: campaignId,
                    tiktok_promoted_at: new Date().toISOString()
                });

                results.push({
                    ad_id: ad.id,
                    ad_title: ad.title,
                    campaign_id: campaignId,
                    ad_group_id: adGroupId,
                    ad_id_tiktok: adData.data.ad_id,
                    budget: `$${budget}/day for ${durationDays} days`,
                    location: targetLocation,
                    status: 'success'
                });

            } catch (error) {
                errors.push({
                    ad_id: ad.id,
                    ad_title: ad.title,
                    error: error.message
                });
            }
        }

        return Response.json({
            success: true,
            message: `Processed ${eligibleAds.length} ads`,
            promoted: results.length,
            failed: errors.length,
            results,
            errors
        });

    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});
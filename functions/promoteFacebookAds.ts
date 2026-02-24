import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        // Only admins can run this function
        if (user?.role !== 'admin') {
            return Response.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
        }

        const facebookAccessToken = Deno.env.get('FACEBOOK_ACCESS_TOKEN');
        const facebookAdAccountId = Deno.env.get('FACEBOOK_AD_ACCOUNT_ID');
        const facebookPageId = Deno.env.get('FACEBOOK_PAGE_ID');

        if (!facebookAccessToken || !facebookAdAccountId || !facebookPageId) {
            return Response.json({
                error: 'Facebook credentials not configured. Please set FACEBOOK_ACCESS_TOKEN, FACEBOOK_AD_ACCOUNT_ID, and FACEBOOK_PAGE_ID secrets.'
            }, { status: 400 });
        }

        // Fetch ads eligible for Facebook promotion
        const eligibleAds = await base44.asServiceRole.entities.Ad.filter({
            status: 'active',
            facebook_promotion_enabled: true,
            plan: 'business'
        });

        const results = [];
        const errors = [];

        for (const ad of eligibleAds) {
            try {
                // Skip if already promoted in the last 7 days
                if (ad.facebook_promoted_at) {
                    const lastPromoted = new Date(ad.facebook_promoted_at);
                    const daysSincePromotion = (Date.now() - lastPromoted.getTime()) / (1000 * 60 * 60 * 24);
                    if (daysSincePromotion < 7) {
                        continue;
                    }
                }

                const adDetailsUrl = `https://${req.headers.get('host')}/AdDetails?id=${ad.id}`;
                
                // Create Facebook ad creative
                const creativeResponse = await fetch(
                    `https://graph.facebook.com/v18.0/${facebookAdAccountId}/adcreatives`,
                    {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                        },
                        body: JSON.stringify({
                            access_token: facebookAccessToken,
                            name: `FindAm - ${ad.title}`,
                            object_story_spec: {
                                page_id: facebookPageId,
                                link_data: {
                                    link: adDetailsUrl,
                                    message: ad.description?.substring(0, 200) || ad.title,
                                    name: ad.title,
                                    description: `${ad.city} - ${ad.price ? new Intl.NumberFormat('fr-CM').format(ad.price) + ' CFA' : 'Contact for price'}`,
                                    image_url: ad.images?.[0] || null,
                                    call_to_action: {
                                        type: 'LEARN_MORE',
                                        value: {
                                            link: adDetailsUrl
                                        }
                                    }
                                }
                            }
                        })
                    }
                );

                const creativeData = await creativeResponse.json();
                
                if (!creativeResponse.ok) {
                    throw new Error(`Creative creation failed: ${JSON.stringify(creativeData)}`);
                }

                // Create Facebook ad
                const adResponse = await fetch(
                    `https://graph.facebook.com/v18.0/${facebookAdAccountId}/ads`,
                    {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                        },
                        body: JSON.stringify({
                            access_token: facebookAccessToken,
                            name: `FindAm - ${ad.title}`,
                            adset_id: 'YOUR_ADSET_ID', // You'll need to create an ad set first
                            creative: {
                                creative_id: creativeData.id
                            },
                            status: 'PAUSED' // Start as paused, admin can activate manually
                        })
                    }
                );

                const adData = await adResponse.json();

                if (!adResponse.ok) {
                    throw new Error(`Ad creation failed: ${JSON.stringify(adData)}`);
                }

                // Update ad in database
                await base44.asServiceRole.entities.Ad.update(ad.id, {
                    facebook_ad_id: adData.id,
                    facebook_promoted_at: new Date().toISOString()
                });

                results.push({
                    ad_id: ad.id,
                    ad_title: ad.title,
                    facebook_ad_id: adData.id,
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
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const { user_id } = await req.json();

    if (!user_id) {
      return Response.json({ error: 'user_id required' }, { status: 400 });
    }

    const user = await base44.asServiceRole.entities.User.get(user_id);
    if (!user) {
      return Response.json({ error: 'User not found' }, { status: 404 });
    }

    const flags = [];

    // Check 1: Rapid posting (more than 5 ads in 24 hours)
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const recentAds = await base44.asServiceRole.entities.Ad.filter({ 
      seller_id: user_id 
    });
    const adsLast24h = recentAds.filter(ad => ad.created_date > oneDayAgo);
    
    if (adsLast24h.length > 5) {
      flags.push({
        type: 'rapid_posting',
        flagged_at: new Date().toISOString(),
        details: `Posted ${adsLast24h.length} ads in 24 hours`
      });
    }

    // Check 2: Multiple fraud reports
    if ((user.fraud_reports_count || 0) >= 2) {
      flags.push({
        type: 'multiple_reports',
        flagged_at: new Date().toISOString(),
        details: `${user.fraud_reports_count} fraud reports filed`
      });
    }

    // Check 3: Duplicate content detection
    const allUserAds = await base44.asServiceRole.entities.Ad.filter({ seller_id: user_id });
    const descriptions = allUserAds.map(ad => ad.description?.toLowerCase() || '');
    const duplicates = descriptions.filter((desc, idx) => 
      desc && descriptions.indexOf(desc) !== idx
    );
    
    if (duplicates.length > 2) {
      flags.push({
        type: 'duplicate_content',
        flagged_at: new Date().toISOString(),
        details: `${duplicates.length} ads with duplicate descriptions`
      });
    }

    // Check 4: New account with high activity
    const accountAge = (Date.now() - new Date(user.created_date).getTime()) / (1000 * 60 * 60 * 24);
    if (accountAge < 7 && allUserAds.length > 10) {
      flags.push({
        type: 'account_age',
        flagged_at: new Date().toISOString(),
        details: `Account ${Math.round(accountAge)} days old with ${allUserAds.length} ads`
      });
    }

    // Check 5: Suspicious pricing (extremely low prices)
    const lowPricedAds = allUserAds.filter(ad => {
      if (!ad.price || !ad.category) return false;
      const avgPrices = {
        vehicles: 2000000,
        property: 50000,
        electronics: 50000,
        fashion: 5000
      };
      return ad.price < (avgPrices[ad.category] || 10000) * 0.2; // 80% below average
    });
    
    if (lowPricedAds.length > 2) {
      flags.push({
        type: 'suspicious_pricing',
        flagged_at: new Date().toISOString(),
        details: `${lowPricedAds.length} ads with suspiciously low prices`
      });
    }

    // Update user with flags
    if (flags.length > 0) {
      await base44.asServiceRole.entities.User.update(user_id, {
        suspicious_activity_flags: flags
      });

      // Notify admin if critical flags
      if (flags.length >= 2) {
        await base44.asServiceRole.entities.Notification.create({
          user_id: 'admin', // Send to all admins
          type: 'ad_status',
          title: '🚨 Suspicious Activity Detected',
          message: `User ${user.full_name} has ${flags.length} fraud flags`,
          link: `/UserProfile?id=${user_id}`
        });
      }
    }

    return Response.json({ 
      success: true, 
      flags_detected: flags.length,
      flags 
    });
  } catch (error) {
    console.error('Fraud detection error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});
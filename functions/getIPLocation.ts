import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get client IP from request headers
    const clientIP = req.headers.get('x-forwarded-for')?.split(',')[0] || 
                     req.headers.get('x-real-ip') || 
                     'unknown';

    // Get geolocation data from IP (using free ipapi.co service)
    // Note: Rate limited to 1,000 requests/day for free tier
    let locationData = {
      ip: clientIP,
      country: 'Unknown',
      country_code: 'XX',
      region: 'Unknown',
      city: 'Unknown',
      latitude: 0,
      longitude: 0,
      timezone: 'UTC',
      isp: 'Unknown'
    };

    try {
      // Try ipapi.co first (no API key needed, 1k/day free)
      const response = await fetch(`https://ipapi.co/${clientIP}/json/`);
      
      if (response.ok) {
        const data = await response.json();
        
        if (!data.error) {
          locationData = {
            ip: clientIP,
            country: data.country_name || 'Unknown',
            country_code: data.country_code || 'XX',
            region: data.region || 'Unknown',
            city: data.city || 'Unknown',
            latitude: data.latitude || 0,
            longitude: data.longitude || 0,
            timezone: data.timezone || 'UTC',
            isp: data.org || 'Unknown',
            is_vpn: false, // Free tier doesn't provide this
            is_proxy: false
          };
        }
      }
    } catch (apiError) {
      console.error('IP geolocation API error:', apiError);
      // Continue with default values
    }

    // Get device fingerprint from request
    const userAgent = req.headers.get('user-agent') || 'Unknown';
    
    // Calculate suspicious score
    let suspiciousScore = 0;
    const suspiciousReasons = [];

    // Check if location is from Cameroon (expected for this app)
    if (locationData.country_code !== 'CM' && locationData.country_code !== 'XX') {
      suspiciousScore += 20;
      suspiciousReasons.push(`Access from ${locationData.country} (not Cameroon)`);
    }

    // Check for multiple users from same IP
    const usersFromSameIP = await base44.asServiceRole.entities.User.list();
    const sameIPCount = usersFromSameIP.filter(u => 
      u.last_login_ip === clientIP && u.id !== user.id
    ).length;

    if (sameIPCount > 2) {
      suspiciousScore += 30;
      suspiciousReasons.push(`${sameIPCount} other accounts from same IP`);
    }

    // Check for rapid location changes (if user has recent locations)
    const recentLocations = await base44.asServiceRole.entities.UserLocation.filter(
      { user_id: user.id },
      '-created_date',
      10
    );

    if (recentLocations.length > 0) {
      const lastLocation = recentLocations[0];
      const timeDiff = Date.now() - new Date(lastLocation.created_date).getTime();
      const hoursSinceLastLocation = timeDiff / (1000 * 60 * 60);

      // If city changed in less than 1 hour (suspicious)
      if (lastLocation.city !== locationData.city && hoursSinceLastLocation < 1) {
        suspiciousScore += 40;
        suspiciousReasons.push(`Location changed from ${lastLocation.city} to ${locationData.city} in ${hoursSinceLastLocation.toFixed(1)} hours`);
      }
    }

    // Return location data
    return Response.json({
      ...locationData,
      suspicious_score: suspiciousScore,
      suspicious_reasons: suspiciousReasons,
      user_agent: userAgent
    });

  } catch (error) {
    console.error('Error getting IP location:', error);
    return Response.json({ 
      error: error.message,
      ip: 'unknown',
      country: 'Unknown'
    }, { status: 500 });
  }
});
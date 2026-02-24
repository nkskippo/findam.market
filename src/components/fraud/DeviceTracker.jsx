import { useEffect } from 'react';
import { base44 } from '@/api/base44Client';

// Generate a simple device fingerprint
const getDeviceFingerprint = () => {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  ctx.textBaseline = 'top';
  ctx.font = '14px Arial';
  ctx.fillText('fingerprint', 2, 2);
  
  const fingerprint = {
    userAgent: navigator.userAgent,
    language: navigator.language,
    platform: navigator.platform,
    screenResolution: `${screen.width}x${screen.height}`,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    canvasFingerprint: canvas.toDataURL().substring(0, 50),
    touchSupport: 'ontouchstart' in window
  };
  
  return btoa(JSON.stringify(fingerprint)).substring(0, 100);
};

// Get IP address (approximation using public API)
const getIPAddress = async () => {
  try {
    const response = await fetch('https://api.ipify.org?format=json');
    const data = await response.json();
    return data.ip;
  } catch (e) {
    return 'unknown';
  }
};

export default function DeviceTracker() {
  useEffect(() => {
    const trackDevice = async () => {
      try {
        const user = await base44.auth.me();
        if (!user) return;

        const deviceFingerprint = getDeviceFingerprint();
        const ipAddress = await getIPAddress();

        // Update user's last login info
        const updates = {
          last_login_ip: ipAddress,
          last_login_device: deviceFingerprint
        };

        // If this is first login, set signup info
        if (!user.signup_ip) {
          updates.signup_ip = ipAddress;
          updates.signup_device = deviceFingerprint;
        }

        await base44.auth.updateMe(updates);

        // Track location for fraud detection
        try {
          const locationData = await base44.functions.invoke('getIPLocation');
          
          if (locationData.data) {
            const loc = locationData.data;
            
            // Store location history
            await base44.entities.UserLocation.create({
              user_id: user.id,
              user_email: user.email,
              ip_address: loc.ip,
              country: loc.country,
              country_code: loc.country_code,
              region: loc.region,
              city: loc.city,
              latitude: loc.latitude,
              longitude: loc.longitude,
              isp: loc.isp,
              timezone: loc.timezone,
              is_vpn: loc.is_vpn || false,
              is_proxy: loc.is_proxy || false,
              device_fingerprint: deviceFingerprint,
              user_agent: loc.user_agent,
              action_type: 'page_view',
              page_url: window.location.href,
              session_id: sessionStorage.getItem('session_id') || crypto.randomUUID(),
              suspicious_score: loc.suspicious_score || 0,
              suspicious_reasons: loc.suspicious_reasons || []
            });

            // Store session ID for this session
            if (!sessionStorage.getItem('session_id')) {
              sessionStorage.setItem('session_id', crypto.randomUUID());
            }

            // If suspicious score is high, flag the account
            if (loc.suspicious_score >= 50) {
              await base44.auth.updateMe({
                is_flagged: true,
                flag_reason: `High fraud risk: ${loc.suspicious_reasons.join(', ')}`
              });
            }
          }
        } catch (locError) {
          console.error('Location tracking error:', locError);
          // Continue even if location tracking fails
        }

        // Check for duplicate accounts from same device/IP
        if (!user.signup_ip) {
          // This is a new user, check for duplicates
          const allUsers = await base44.entities.User.list();
          const duplicates = allUsers.filter(u => 
            u.id !== user.id && 
            (u.signup_ip === ipAddress || u.signup_device === deviceFingerprint)
          );

          if (duplicates.length > 0) {
            // Flag this account for review
            await base44.auth.updateMe({
              is_flagged: true,
              flag_reason: `Potential duplicate account. ${duplicates.length} other account(s) from same device/IP.`
            });
          }
        }
      } catch (e) {
        // Silently fail
      }
    };

    trackDevice();

    // Track location periodically (every 5 minutes for continuous tracking)
    const intervalId = setInterval(async () => {
      try {
        const user = await base44.auth.me();
        if (!user) return;

        const locationData = await base44.functions.invoke('getIPLocation');
        
        if (locationData.data) {
          const loc = locationData.data;
          
          await base44.entities.UserLocation.create({
            user_id: user.id,
            user_email: user.email,
            ip_address: loc.ip,
            country: loc.country,
            country_code: loc.country_code,
            region: loc.region,
            city: loc.city,
            latitude: loc.latitude,
            longitude: loc.longitude,
            isp: loc.isp,
            timezone: loc.timezone,
            is_vpn: loc.is_vpn || false,
            is_proxy: loc.is_proxy || false,
            device_fingerprint: getDeviceFingerprint(),
            user_agent: loc.user_agent,
            action_type: 'page_view',
            page_url: window.location.href,
            session_id: sessionStorage.getItem('session_id') || crypto.randomUUID(),
            suspicious_score: loc.suspicious_score || 0,
            suspicious_reasons: loc.suspicious_reasons || []
          });
        }
      } catch (e) {
        console.error('Periodic location tracking error:', e);
      }
    }, 5 * 60 * 1000); // Every 5 minutes

    return () => clearInterval(intervalId);
  }, []);

  return null;
}
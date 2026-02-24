import { base44 } from '@/api/base44Client';

// Track CompleteRegistration event to TikTok
export async function trackCompleteRegistration(userEmail, userId) {
  try {
    await base44.functions.invoke('trackTikTokEvent', {
      event_type: 'CompleteRegistration',
      user_email: userEmail,
      user_id: userId,
      page_url: window.location.href,
      properties: {
        currency: 'XAF',
        content_type: 'user'
      }
    });
    console.log('TikTok CompleteRegistration event tracked');
  } catch (error) {
    console.error('Failed to track TikTok event:', error);
  }
}

// Track other TikTok events
export async function trackTikTokEvent(eventType, userEmail, userId, properties = {}) {
  try {
    await base44.functions.invoke('trackTikTokEvent', {
      event_type: eventType,
      user_email: userEmail,
      user_id: userId,
      page_url: window.location.href,
      properties
    });
    console.log(`TikTok ${eventType} event tracked`);
  } catch (error) {
    console.error('Failed to track TikTok event:', error);
  }
}
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

// Hash email using SHA-256
async function hashEmail(email) {
  const encoder = new TextEncoder();
  const data = encoder.encode(email.toLowerCase().trim());
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const { event_type, properties, page_url, user_email, user_id, test_event_code } = await req.json();

    // Hash user email
    const hashedEmail = user_email ? await hashEmail(user_email) : null;

    // TikTok Events API with exact payload structure
    const accessToken = '0f60c378089f4118cd3e802e05529f0331fd5a75';

    const userData = {
      email: hashedEmail
    };
    if (user_id) userData.external_id = user_id;

    const eventData = {
      event: event_type,
      event_time: Math.floor(Date.now() / 1000),
      limited_data_use: true,
      user: userData,
      properties: properties || {},
      page: {
        url: page_url || ''
      }
    };

    const payload = {
      event_source: 'web',
      event_source_id: 'D62T0URC77U6E0JT70MG',
      data: [eventData]
    };

    // Add test_event_code if provided
    if (test_event_code) {
      payload.test_event_code = test_event_code;
    }

    const response = await fetch('https://business-api.tiktok.com/open_api/v1.3/event/track/', {
      method: 'POST',
      headers: {
        'Access-Token': accessToken,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    const result = await response.json();

    return Response.json({
      success: response.ok,
      result,
      hashed_email: hashedEmail
    });

  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});
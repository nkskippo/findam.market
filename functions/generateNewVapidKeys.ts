import webpush from 'npm:web-push@3.6.7';

Deno.serve(async (req) => {
  try {
    // Generate VAPID keys
    const vapidKeys = webpush.generateVAPIDKeys();
    
    // Remove padding from keys
    const publicKey = vapidKeys.publicKey.replace(/=/g, '');
    const privateKey = vapidKeys.privateKey.replace(/=/g, '');
    
    return Response.json({
      publicKey,
      privateKey,
      instructions: "Copy these keys and set them as secrets: VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY"
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});
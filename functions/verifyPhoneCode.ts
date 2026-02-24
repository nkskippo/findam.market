import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { code } = await req.json();

    if (!code) {
      return Response.json({ error: 'Verification code is required' }, { status: 400 });
    }

    // Check if code matches and hasn't expired
    if (user.verification_code !== code) {
      return Response.json({ error: 'Invalid verification code' }, { status: 400 });
    }

    const expiresAt = new Date(user.verification_code_expires);
    if (expiresAt < new Date()) {
      return Response.json({ error: 'Verification code has expired' }, { status: 400 });
    }

    // Mark phone as verified and user as verified seller
    await base44.auth.updateMe({
      phone_verified: true,
      phone_verified_at: new Date().toISOString(),
      is_verified: true,
      phone: user.verification_phone,
      verification_code: null,
      verification_code_expires: null,
      verification_phone: null
    });

    return Response.json({ 
      success: true, 
      message: 'Phone verified successfully! You are now a verified seller.' 
    });

  } catch (error) {
    console.error('Error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { referral_code } = await req.json();

    if (!referral_code || referral_code === user.referral_code) {
      return Response.json({ success: false, message: 'Invalid referral code' });
    }

    // Check if user was already referred
    if (user.referred_by) {
      return Response.json({ success: false, message: 'Already used a referral code' });
    }

    // Find the referrer
    const users = await base44.asServiceRole.entities.User.filter({ referral_code });
    
    if (users.length === 0) {
      return Response.json({ success: false, message: 'Referral code not found' });
    }

    const referrer = users[0];

    // Check if referral already exists
    const existing = await base44.asServiceRole.entities.Referral.filter({
      referrer_id: referrer.id,
      referred_user_id: user.id
    });

    if (existing.length > 0) {
      return Response.json({ success: false, message: 'Referral already recorded' });
    }

    // Create referral record
    await base44.asServiceRole.entities.Referral.create({
      referrer_id: referrer.id,
      referrer_name: referrer.full_name,
      referred_user_id: user.id,
      referred_user_name: user.full_name,
      referred_user_email: user.email,
      referral_code,
      status: 'completed'
    });

    // Update referred user
    await base44.asServiceRole.entities.User.update(user.id, {
      referred_by: referral_code
    });

    // Notify referrer
    await base44.asServiceRole.entities.Notification.create({
      user_id: referrer.id,
      type: 'ad_status',
      title: '🎉 New Referral!',
      message: `${user.full_name} joined using your referral code! Keep going to earn Featured Ad credits.`,
      link: '/Referrals'
    });

    return Response.json({ 
      success: true, 
      message: 'Referral recorded successfully',
      referrer_name: referrer.full_name
    });

  } catch (error) {
    console.error('Referral tracking error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});
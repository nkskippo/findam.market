import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const { user_id } = await req.json();

    if (!user_id) {
      return Response.json({ error: 'user_id required' }, { status: 400 });
    }

    // Get user data
    const user = await base44.asServiceRole.entities.User.get(user_id);
    if (!user) {
      return Response.json({ error: 'User not found' }, { status: 404 });
    }

    // Calculate trust score
    let score = 50; // Base score

    // Verification bonuses
    if (user.phone_verified) score += 10;
    if (user.id_verified) score += 15;
    if (user.is_verified) score += 10;

    // Review score
    const reviews = await base44.asServiceRole.entities.Review.filter({ 
      seller_id: user_id, 
      status: 'approved' 
    });
    
    if (reviews.length > 0) {
      const avgRating = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
      score += (avgRating - 3) * 5; // +10 for 5 stars, -10 for 1 star
    }

    // Successful transactions boost
    if (user.successful_transactions > 0) {
      score += Math.min(user.successful_transactions * 2, 20); // Max +20
    }

    // Fraud reports penalty
    const fraudReports = user.fraud_reports_count || 0;
    score -= fraudReports * 15; // -15 per report

    // Account age bonus (older = more trusted)
    const accountAge = (Date.now() - new Date(user.created_date).getTime()) / (1000 * 60 * 60 * 24);
    if (accountAge > 90) score += 5;
    if (accountAge > 180) score += 5;

    // Cap score between 0-100
    score = Math.max(0, Math.min(100, Math.round(score)));

    // Calculate tier
    let tier = 'none';
    let tierScore = 0;
    if (user.phone_verified) tierScore += 25;
    if (user.id_verified) tierScore += 35;
    if (user.is_verified) tierScore += 20;
    if (score >= 75) tierScore += 20;

    if (tierScore >= 80) tier = 'platinum';
    else if (tierScore >= 60) tier = 'gold';
    else if (tierScore >= 40) tier = 'silver';
    else if (tierScore >= 20) tier = 'bronze';

    // Update user
    await base44.asServiceRole.entities.User.update(user_id, {
      trust_score: score,
      verification_tier: tier,
      trust_score_updated_at: new Date().toISOString()
    });

    return Response.json({ 
      success: true, 
      trust_score: score,
      verification_tier: tier,
      breakdown: {
        base: 50,
        verifications: (user.phone_verified ? 10 : 0) + (user.id_verified ? 15 : 0) + (user.is_verified ? 10 : 0),
        reviews: reviews.length,
        avg_rating: reviews.length > 0 ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1) : 0,
        transactions: user.successful_transactions || 0,
        fraud_reports: fraudReports
      }
    });
  } catch (error) {
    console.error('Trust score calculation error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});
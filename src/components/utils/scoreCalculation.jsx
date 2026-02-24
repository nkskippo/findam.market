/**
 * Calculate findamScore for a seller/shop (0-100)
 */
export function calculateFindamScore(seller, reviews = [], ads = []) {
  if (!seller) return 0;

  let score = 0;
  const factors = {};

  // 1. Verified Status (20 points)
  // Level 2 (ID Verified) = 20 points, Level 1 = 10 points
  if (seller.verification_status === 'approved' && seller.verification_level === 2) {
    score += 20;
    factors.verified = { score: 20, level: 2 };
  } else if (seller.verification_status === 'approved' && seller.verification_level === 1) {
    score += 10;
    factors.verified = { score: 10, level: 1 };
  } else if (seller.is_verified) {
    // Legacy fallback
    score += 10;
    factors.verified = { score: 10, level: 1 };
  } else {
    factors.verified = { score: 0, level: 0 };
  }

  // 2. Profile Completeness (20 points)
  let profileComplete = 0;
  if (seller.full_name) profileComplete += 5;
  if (seller.profile_picture) profileComplete += 5;
  if (seller.shop_name && seller.shop_enabled) profileComplete += 5;
  if (seller.shop_description) profileComplete += 5;
  score += profileComplete;
  factors.profileComplete = profileComplete;

  // 3. Active Listings (15 points - reduced from 20)
  const activeListings = ads.filter(a => a.status === 'active').length;
  let listingsScore = Math.min(15, Math.floor((activeListings / 10) * 15));
  score += listingsScore;
  factors.listings = { count: activeListings, score: listingsScore };

  // 4. Average Rating (20 points)
  let ratingScore = 0;
  if (reviews.length > 0) {
    const avgRating = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
    ratingScore = Math.min(20, Math.floor((avgRating / 5) * 20));
  }
  score += ratingScore;
  factors.rating = { count: reviews.length, avg: reviews.length > 0 ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1) : 0, score: ratingScore };

  // 5. Account Age (15 points - reduced from 20)
  let ageScore = 0;
  if (seller.created_date) {
    const daysSinceCreation = Math.floor((Date.now() - new Date(seller.created_date).getTime()) / (1000 * 60 * 60 * 24));
    // 365 days = 15 points
    ageScore = Math.min(15, Math.floor((daysSinceCreation / 365) * 15));
  }
  score += ageScore;
  factors.age = { days: Math.floor((Date.now() - new Date(seller.created_date || Date.now()).getTime()) / (1000 * 60 * 60 * 24)), score: ageScore };

  // 6. Shop Shares (10 points - NEW!)
  const shareCount = seller.shop_share_count || 0;
  let shareScore = 0;
  if (shareCount >= 5) shareScore = 10;
  else if (shareCount >= 3) shareScore = 6;
  else if (shareCount >= 1) shareScore = 3;
  score += shareScore;
  factors.share = { score: shareScore, count: shareCount };

  return { score: Math.min(100, score), factors };
}

/**
 * Get badge info based on score
 */
export function getScoreBadge(score) {
  if (score >= 90) {
    return { 
      level: 'Elite', 
      shortLabel: 'Elite',
      emoji: '✅', 
      color: 'bg-yellow-100 text-yellow-800', 
      bgColor: 'bg-yellow-100 text-yellow-800',
      textColor: 'text-yellow-800', 
      borderColor: 'border-yellow-300' 
    };
  } else if (score >= 75) {
    return { 
      level: 'Trusted', 
      shortLabel: 'Trusted',
      emoji: '🟢', 
      color: 'bg-green-100 text-green-800', 
      bgColor: 'bg-green-100 text-green-800',
      textColor: 'text-green-800', 
      borderColor: 'border-green-300' 
    };
  } else if (score >= 50) {
    return { 
      level: 'Growing', 
      shortLabel: 'Growing',
      emoji: '🟡', 
      color: 'bg-amber-100 text-amber-800', 
      bgColor: 'bg-amber-100 text-amber-800',
      textColor: 'text-amber-800', 
      borderColor: 'border-amber-300' 
    };
  } else {
    return { 
      level: 'New', 
      shortLabel: 'New',
      emoji: '🔵', 
      color: 'bg-blue-100 text-blue-800', 
      bgColor: 'bg-blue-100 text-blue-800',
      textColor: 'text-blue-800', 
      borderColor: 'border-blue-300' 
    };
  }
}

/**
 * Calculate ranking weight based on score
 */
export function getScoreRankingBoost(score) {
  if (score >= 90) return 1.5; // Elite: 50% boost
  if (score >= 85) return 1.3; // High trust: 30% boost
  if (score >= 75) return 1.15; // Trusted: 15% boost
  return 1.0; // No boost for lower scores
}

/**
 * Get improvement tips based on score breakdown
 */
export function getImprovementTips(factors) {
  const tips = [];

  if (factors.verified.score === 0) {
    tips.push({
      icon: '🆔',
      title: 'Get ID Verified',
      description: '✅ ID Verification = Final verification (Blue badge). Gives 20 points and highest trust.',
      priority: 'high'
    });
  } else if (factors.verified.level === 1) {
    tips.push({
      icon: '🛡️',
      title: 'Upgrade to ID Verification',
      description: 'Complete ID card verification to get blue badge and +10 more points (20 total).',
      priority: 'high'
    });
  }

  if (factors.profileComplete < 20) {
    tips.push({
      icon: '👤',
      title: 'Complete Your Profile',
      description: `Add profile picture, shop name, and description. You have ${factors.profileComplete}/20 points here.`,
      priority: 'high'
    });
  }

  if (factors.share && factors.share.score < 10) {
    tips.push({
      icon: '📲',
      title: 'Share Your Shop',
      description: `Share your shop link on WhatsApp/Facebook to earn up to 10 points. (${factors.share.count}/5 shares)`,
      priority: 'high',
      action: 'share'
    });
  }

  if (factors.listings.count < 5) {
    tips.push({
      icon: '📦',
      title: `Post More Listings (${factors.listings.count}/10)`,
      description: 'Each listing increases visibility. Aim for 10+ active listings to maximize this score component.',
      priority: 'medium'
    });
  }

  if (factors.rating.count < 5) {
    tips.push({
      icon: '⭐',
      title: `Get More Reviews (${factors.rating.count} so far)`,
      description: 'Great reviews significantly boost your score. Provide excellent service to encourage customers to review.',
      priority: 'medium'
    });
  }

  if (factors.age.score < 10) {
    tips.push({
      icon: '⏱️',
      title: 'Build Account History',
      description: 'Your account is new. Keep active and maintain quality to build your score over time.',
      priority: 'low'
    });
  }

  return tips.sort((a, b) => {
    const priorityOrder = { high: 0, medium: 1, low: 2 };
    return priorityOrder[a.priority] - priorityOrder[b.priority];
  });
}
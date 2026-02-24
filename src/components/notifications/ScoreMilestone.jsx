import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Award, Sparkles, TrendingUp, Gift } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { createPageUrl } from '@/utils';
import { Link } from 'react-router-dom';

export default function ScoreMilestoneNotification({ user }) {
  const [milestone, setMilestone] = useState(null);

  useEffect(() => {
    if (!user?.findam_score) return;

    const score = user.findam_score;
    const lastScore = parseInt(localStorage.getItem(`last_score_${user.id}`) || '0');

    // Check for milestone crossing
    let crossed = null;
    if (lastScore < 75 && score >= 75) crossed = { level: 'trusted', score: 75 };
    else if (lastScore < 85 && score >= 85) crossed = { level: 'premium', score: 85 };
    else if (lastScore < 90 && score >= 90) crossed = { level: 'expert', score: 90 };
    else if (lastScore < 95 && score >= 95) crossed = { level: 'elite', score: 95 };

    if (crossed && !localStorage.getItem(`milestone_${crossed.level}_${user.id}`)) {
      setMilestone(crossed);
      localStorage.setItem(`milestone_${crossed.level}_${user.id}`, 'true');
    }

    localStorage.setItem(`last_score_${user.id}`, score.toString());
  }, [user]);

  const handleDismiss = () => {
    setMilestone(null);
  };

  if (!milestone) return null;

  const milestoneConfig = {
    trusted: {
      title: '🎉 Congratulations! You are now a Trusted Seller',
      description: 'Your Trust Score reached 75! Buyers see you as reliable.',
      benefit: '✨ Your listings appear higher in search results',
      icon: Award,
      gradient: 'from-emerald-500 to-teal-500'
    },
    premium: {
      title: '⭐ Premium Seller Status Unlocked!',
      description: 'You\'re in the top tier with 85+ Trust Score!',
      benefit: '🚀 Your shop gets priority placement',
      icon: Sparkles,
      gradient: 'from-purple-500 to-indigo-500'
    },
    expert: {
      title: '🏆 Expert Seller Achievement!',
      description: 'Trust Score 90+! You\'re among the best on FindAm.',
      benefit: '🎁 Free monthly boost included',
      icon: TrendingUp,
      gradient: 'from-amber-500 to-orange-500'
    },
    elite: {
      title: '👑 Elite Seller - Maximum Trust!',
      description: 'Trust Score 95+! You\'ve reached the pinnacle.',
      benefit: '💎 VIP support + all premium features free',
      icon: Gift,
      gradient: 'from-yellow-400 to-yellow-600'
    }
  };

  const config = milestoneConfig[milestone.level];
  const Icon = config.icon;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -100 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -100 }}
        className="fixed top-20 left-4 right-4 md:left-auto md:right-8 md:w-96 z-[100]"
      >
        <div className={`bg-gradient-to-r ${config.gradient} rounded-2xl shadow-2xl p-6 text-white`}>
          <div className="flex items-start gap-4">
            <div className="p-3 bg-white/20 rounded-xl backdrop-blur-sm">
              <Icon className="w-8 h-8" />
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-lg mb-1">{config.title}</h3>
              <p className="text-white/90 text-sm mb-2">{config.description}</p>
              <p className="text-white/80 text-xs mb-4">{config.benefit}</p>
              
              <div className="flex gap-2">
                <Link to={createPageUrl('PromoteAd')} className="flex-1">
                  <Button 
                    size="sm" 
                    className="w-full bg-white/20 hover:bg-white/30 text-white border-white/30"
                  >
                    Boost Your Shop
                  </Button>
                </Link>
                <Button 
                  size="sm" 
                  variant="ghost" 
                  onClick={handleDismiss}
                  className="text-white hover:bg-white/10"
                >
                  Later
                </Button>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
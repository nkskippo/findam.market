import React, { useState } from 'react';
import { Info, CheckCircle, FilesIcon, Package, Share2, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { getScoreBadge, getImprovementTips } from '@/components/utils/scoreCalculation';
import { motion } from 'framer-motion';
import { base44 } from '@/api/base44Client';
import { toast } from 'sonner';

export default function FindamScore({ score, factors, seller, isOwner = false }) {
  const [showModal, setShowModal] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const badge = getScoreBadge(score);
  const tips = getImprovementTips(factors);
  const isNew = score < 50;

  // Non-owners only see verified badge (different colors by level)
  if (!isOwner) {
    if (seller?.verification_status === 'approved' && seller?.verification_level === 2) {
      return (
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 border border-blue-200">
          <ShieldCheck className="w-4 h-4 text-blue-600" />
          <span className="text-sm font-medium text-blue-700">ID Verified</span>
        </div>
      );
    } else if (seller?.verification_status === 'approved' && seller?.verification_level === 1) {
      return (
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span className="text-sm font-medium text-emerald-700">Verified</span>
        </div>
      );
    }
    return null;
  }

  const handleShareShop = async () => {
    if (!seller?.shop_enabled) {
      toast.error('Enable your shop first to share');
      return;
    }

    setIsSharing(true);
    const shopUrl = `${window.location.origin}/shop/${seller.id}?ref=${seller.shop_share_ref_code || seller.id}`;

    try {
      // Try native share on mobile
      if (navigator.share) {
        await navigator.share({
          title: seller.shop_name || `${seller.full_name}'s Shop`,
          text: `Check out my shop on FindAm! 🛍️`,
          url: shopUrl
        });
      } else {
        // Fallback: copy to clipboard
        await navigator.clipboard.writeText(shopUrl);
        toast.success('🎉 Shop link copied! Paste it on WhatsApp');
      }

      // Track share on backend (rate-limited)
      const response = await base44.functions.invoke('trackShopShare', { platform: 'share_button' });
      
      if (response.data.success) {
        toast.success(response.data.message);
        // Reload to update score
        setTimeout(() => window.location.reload(), 1500);
      } else if (response.data.error === 'Rate limit') {
        toast.info(response.data.message);
      }
    } catch (error) {
      if (error.name !== 'AbortError') { // User cancelled share
        console.error('Share error:', error);
        toast.error('Failed to share. Try again.');
      }
    } finally {
      setIsSharing(false);
    }
  };

  return (
    <>
      {/* Score Display */}
      <div className={`border-2 rounded-xl p-4 ${badge.borderColor}`}>
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-end gap-3">
            <div className="flex flex-col items-center">
              <div className="text-3xl font-bold text-slate-800">{score}</div>
              <div className="text-xs text-slate-500 mt-1">out of 100</div>
            </div>
            <div className="flex flex-col gap-2">
              <Badge className={badge.color}>
                {badge.emoji} {badge.level}
              </Badge>
              {isNew && (
                <div className="text-xs text-blue-700 font-medium">
                  Score builds as you post
                </div>
              )}
            </div>
          </div>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setShowModal(true)}
            className="flex-shrink-0"
          >
            <Info className="w-4 h-4" />
          </Button>
        </div>

        {/* Quick Indicators */}
        <div className="grid grid-cols-3 gap-3">
          {/* Verified */}
          <div className="bg-slate-50 rounded-xl p-2 text-center">
            <div className="flex justify-center mb-1">
              {factors.verified.level === 2 ? (
                <ShieldCheck className="w-4 h-4 text-blue-600" />
              ) : factors.verified.level === 1 ? (
                <CheckCircle className="w-4 h-4 text-green-600" />
              ) : (
                <CheckCircle className="w-4 h-4 text-slate-300" />
              )}
            </div>
            <div className="text-[11px] font-medium text-slate-800">
              {factors.verified.level === 2 ? 'ID ✓' : 'Verified'}
            </div>
            <div className="text-[11px] text-slate-500 mt-1">
              {factors.verified.level === 2 ? 'Final' : factors.verified.level === 1 ? 'Basic' : 'Not yet'}
            </div>
          </div>

          {/* Profile Complete */}
          <div className="bg-slate-50 rounded-xl p-2 text-center">
            <div className="flex justify-center mb-1">
              <FilesIcon className="w-4 h-4" style={{
                color: factors.profileComplete >= 20 ? '#10b981' : factors.profileComplete >= 10 ? '#f59e0b' : '#d1d5db'
              }} />
            </div>
            <div className="text-[11px] font-medium text-slate-800">Profile</div>
            <div className="text-[11px] text-slate-500 mt-1">
              {factors.profileComplete}/20
            </div>
          </div>

          {/* Listings Count */}
          <div className="bg-slate-50 rounded-xl p-2 text-center">
            <div className="flex justify-center mb-1">
              <Package className="w-4 h-4" style={{
                color: factors.listings.count >= 10 ? '#10b981' : factors.listings.count >= 5 ? '#f59e0b' : '#d1d5db'
              }} />
            </div>
            <div className="text-[11px] font-medium text-slate-800">Listings</div>
            <div className="text-[11px] text-slate-500 mt-1">
              {factors.listings.count} active
            </div>
          </div>
        </div>
      </div>

      {/* Modal */}
      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg">
              <span className="text-xl">{badge.emoji}</span>
              Why this Score?
            </DialogTitle>
          </DialogHeader>

          <div className="max-h-[70vh] overflow-y-auto overscroll-contain space-y-4 pb-6">
            {/* Score Breakdown */}
            <div>
              <h3 className="text-sm font-semibold text-slate-800 mb-3 flex items-center gap-2">
                <span>📊</span> Your Score Breakdown
              </h3>
              <div className="space-y-2">
                <ScoreBar 
                  label={factors.verified.level === 2 ? "🛡️ ID Verified" : factors.verified.level === 1 ? "✅ Verified" : "Verified"} 
                  value={factors.verified.score} 
                  max={20} 
                />
                <ScoreBar label="Profile Complete" value={factors.profileComplete} max={20} />
                <ScoreBar label={`Shop Shares (${factors.share?.count || 0})`} value={factors.share?.score || 0} max={10} />
                <ScoreBar label={`Listings (${factors.listings.count} active)`} value={factors.listings.score} max={15} />
                <ScoreBar label={`Ratings (${factors.rating.count} reviews)`} value={factors.rating.score} max={20} />
                <ScoreBar label="Account Age" value={factors.age.score} max={15} />
              </div>
              <div className="mt-4 pt-4 border-t flex justify-between items-center">
                <span className="font-semibold text-slate-800">Total Score</span>
                <span className="text-2xl font-bold text-emerald-600">{score}/100</span>
              </div>
            </div>

            {/* Improvement Tips */}
            <div>
              <h3 className="text-sm font-semibold text-slate-800 mb-3 flex items-center gap-2">
                <span>💡</span> How to Improve Your Score
              </h3>
              <div className="space-y-3">
                {tips.length > 0 ? (
                  tips.map((tip, idx) => (
                    <motion.div
                      key={idx}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.1 }}
                      className={`p-2 rounded-lg border-l-4 ${
                        tip.priority === 'high'
                          ? 'bg-red-50 border-red-300'
                          : tip.priority === 'medium'
                          ? 'bg-amber-50 border-amber-300'
                          : 'bg-blue-50 border-blue-300'
                      }`}
                    >
                      <div className="flex gap-3 items-start">
                        <div className="text-lg flex-shrink-0">{tip.icon}</div>
                        <div className="flex-1 min-w-0">
                          <h4 className="text-sm font-medium text-slate-800">{tip.title}</h4>
                          <p className="text-xs text-slate-600 mt-1">{tip.description}</p>
                          {tip.action === 'share' && (
                            <Button
                              size="sm"
                              onClick={handleShareShop}
                              disabled={isSharing}
                              className="mt-2 bg-emerald-600 hover:bg-emerald-700 h-8 text-xs"
                            >
                              <Share2 className="w-3 h-3 mr-1" />
                              {isSharing ? 'Sharing...' : 'Share My Shop'}
                            </Button>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  ))
                ) : (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-center">
                    <div className="text-3xl mb-2">🎉</div>
                    <p className="text-green-800 font-medium">Excellent! Keep up the great work!</p>
                  </div>
                )}
              </div>
            </div>

            {/* Badge Info */}
            <div>
              <h3 className="text-sm font-semibold text-slate-800 mb-2 flex items-center gap-2">
                <span>🏅</span> Badge Levels
              </h3>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-yellow-50 p-2 rounded-lg border border-yellow-200">
                  <span className="text-lg mr-1">✅</span>
                  <span className="font-medium">Elite: 90–100</span>
                </div>
                <div className="bg-green-50 p-2 rounded-lg border border-green-200">
                  <span className="text-lg mr-1">🟢</span>
                  <span className="font-medium">Trusted: 75–89</span>
                </div>
                <div className="bg-amber-50 p-2 rounded-lg border border-amber-200">
                  <span className="text-lg mr-1">🟡</span>
                  <span className="font-medium">Growing: 50–74</span>
                </div>
                <div className="bg-blue-50 p-2 rounded-lg border border-blue-200">
                  <span className="text-lg mr-1">🔵</span>
                  <span className="font-medium">New: 0–49</span>
                </div>
              </div>
            </div>
          </div>

          <Button onClick={() => setShowModal(false)} className="w-full mt-3">
            Got it!
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
}

function ScoreBar({ label, value, max }) {
  const percentage = (value / max) * 100;
  const color = percentage >= 75 ? 'bg-green-500' : percentage >= 50 ? 'bg-amber-500' : 'bg-slate-300';

  return (
    <div>
      <div className="flex justify-between items-center mb-1">
        <span className="text-xs font-medium text-slate-700">{label}</span>
        <span className="text-xs text-slate-600">{value}/{max}</span>
      </div>
      <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
        <motion.div
          className={`h-full ${color}`}
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.5 }}
        />
      </div>
    </div>
  );
}
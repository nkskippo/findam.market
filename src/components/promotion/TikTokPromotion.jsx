import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Music, CheckCircle, Clock, TrendingUp, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';

export default function TikTokPromotion({ ad, onUpdate }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isEnabling, setIsEnabling] = useState(false);

  const handleEnablePromotion = async () => {
    setIsEnabling(true);
    try {
      // Enable TikTok promotion for this ad
      await base44.entities.Ad.update(ad.id, {
        tiktok_promotion_enabled: true
      });

      toast.success('TikTok promotion enabled! Your ad will be promoted in the next cycle.');
      setIsOpen(false);
      if (onUpdate) onUpdate();
    } catch (error) {
      toast.error('Failed to enable TikTok promotion');
    } finally {
      setIsEnabling(false);
    }
  };

  const handleDisablePromotion = async () => {
    try {
      await base44.entities.Ad.update(ad.id, {
        tiktok_promotion_enabled: false
      });
      toast.success('TikTok promotion disabled');
      if (onUpdate) onUpdate();
    } catch (error) {
      toast.error('Failed to disable TikTok promotion');
    }
  };

  return (
    <>
      <div className="bg-gradient-to-br from-black via-slate-900 to-purple-900 rounded-2xl p-6 text-white">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center">
              <Music className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-lg">TikTok Ads</h3>
              <p className="text-white/70 text-sm">Reach millions on TikTok</p>
            </div>
          </div>
          {ad.tiktok_promotion_enabled && (
            <Badge className="bg-emerald-500 text-white">
              <CheckCircle className="w-3 h-3 mr-1" />
              Active
            </Badge>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="bg-white/10 rounded-lg p-3">
            <TrendingUp className="w-5 h-5 mb-2 text-purple-300" />
            <p className="text-xs text-white/70">Viral Reach</p>
            <p className="font-semibold">10x Visibility</p>
          </div>
          <div className="bg-white/10 rounded-lg p-3">
            <Sparkles className="w-5 h-5 mb-2 text-purple-300" />
            <p className="text-xs text-white/70">Engagement</p>
            <p className="font-semibold">5x Higher</p>
          </div>
        </div>

        {ad.tiktok_promotion_enabled ? (
          <div className="space-y-3">
            {ad.tiktok_promoted_at && (
              <div className="flex items-center gap-2 text-sm text-white/80">
                <Clock className="w-4 h-4" />
                Last promoted: {new Date(ad.tiktok_promoted_at).toLocaleDateString()}
              </div>
            )}
            {ad.tiktok_ad_id && (
              <div className="text-xs text-white/60">
                TikTok Ad ID: {ad.tiktok_ad_id}
              </div>
            )}
            <Button
              onClick={handleDisablePromotion}
              variant="outline"
              className="w-full border-white/20 text-white hover:bg-white/10"
            >
              Disable Promotion
            </Button>
          </div>
        ) : (
          <Button
            onClick={() => setIsOpen(true)}
            className="w-full bg-white text-black hover:bg-white/90"
          >
            Enable TikTok Promotion
          </Button>
        )}

        <p className="text-xs text-white/60 mt-4 text-center">
          * Requires Business Plan subscription
        </p>
      </div>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Enable TikTok Promotion</DialogTitle>
            <DialogDescription>
              Your ad will be automatically promoted on TikTok to reach millions of potential buyers.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
              <h4 className="font-semibold text-slate-800 mb-2">What you get:</h4>
              <ul className="space-y-2 text-sm text-slate-600">
                <li className="flex items-start gap-2">
                  <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                  <span>Your ad shown to TikTok's massive audience</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                  <span>Automatic targeting to relevant users</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                  <span>Promotion refreshed every 7 days</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                  <span>Direct traffic to your listing</span>
                </li>
              </ul>
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-sm text-amber-800">
              <strong>Note:</strong> TikTok promotion is only available for Business Plan ads. Make sure your ad has images for best results.
            </div>
          </div>

          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={() => setIsOpen(false)}
              className="flex-1"
              disabled={isEnabling}
            >
              Cancel
            </Button>
            <Button
              onClick={handleEnablePromotion}
              className="flex-1 bg-purple-600 hover:bg-purple-700"
              disabled={isEnabling}
            >
              {isEnabling ? 'Enabling...' : 'Enable Promotion'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
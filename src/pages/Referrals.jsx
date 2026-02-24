import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Users, Gift, Share2, Copy, CheckCircle, Star } from 'lucide-react';
import { toast } from 'sonner';
import confetti from 'canvas-confetti';

export default function Referrals() {
  const [user, setUser] = useState(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const u = await base44.auth.me();
      if (!u.referral_code) {
        const code = `${u.full_name?.substring(0, 3).toUpperCase() || 'REF'}${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
        await base44.auth.updateMe({ referral_code: code });
        u.referral_code = code;
      }
      setUser(u);
    } catch (e) {
      base44.auth.redirectToLogin(window.location.href);
    }
  };

  const { data: referrals = [] } = useQuery({
    queryKey: ['my-referrals', user?.id],
    queryFn: () => base44.entities.Referral.filter({ referrer_id: user.id }, '-created_date'),
    enabled: !!user
  });

  const completedReferrals = referrals.filter(r => r.status === 'completed' || r.status === 'rewarded').length;
  const progress = Math.min((completedReferrals / 5) * 100, 100);
  const canClaim = completedReferrals >= 5 && referrals.filter(r => r.status === 'completed').length > 0;

  const claimRewardMutation = useMutation({
    mutationFn: async () => {
      const unclaimedReferrals = referrals.filter(r => r.status === 'completed').slice(0, 5);
      
      for (const ref of unclaimedReferrals) {
        await base44.entities.Referral.update(ref.id, { status: 'rewarded', reward_claimed: true });
      }

      const newCredits = (user.referral_credits || 0) + 1;
      const newTotal = (user.total_referrals || 0) + 5;
      
      await base44.auth.updateMe({
        referral_credits: newCredits,
        total_referrals: newTotal
      });

      await base44.entities.Notification.create({
        user_id: user.id,
        type: 'ad_status',
        title: '🎁 Referral Reward Claimed!',
        message: 'You earned 1 Featured Ad credit! Use it when posting your next ad.',
        link: '/PostAd'
      });

      return newCredits;
    },
    onSuccess: (newCredits) => {
      queryClient.invalidateQueries({ queryKey: ['my-referrals'] });
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 }
      });
      toast.success(`🎉 Reward claimed! You now have ${newCredits} featured ad credit(s)`);
      loadUser();
    }
  });

  const referralUrl = `${window.location.origin}?ref=${user?.referral_code || ''}`;

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    toast.success('Copied to clipboard!');
  };

  const shareOnWhatsApp = () => {
    const message = `🎉 Join FindAm and start buying & selling in Cameroon!\n\nUse my referral code: ${user.referral_code}\n\n${referralUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank');
  };

  if (!user) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <div className="animate-spin w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full mx-auto" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-16 h-16 bg-emerald-100 rounded-full mb-4">
          <Gift className="w-8 h-8 text-emerald-600" />
        </div>
        <h1 className="text-3xl font-bold text-slate-800 mb-2">Referral Program</h1>
        <p className="text-slate-600">Invite 5 friends, get 1 Featured Ad FREE!</p>
      </div>

      {/* Progress Card */}
      <Card className="p-6 mb-6 bg-gradient-to-br from-emerald-50 to-teal-50 border-emerald-200">
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-sm text-slate-600 mb-1">Your Progress</p>
            <p className="text-3xl font-bold text-emerald-600">{completedReferrals} / 5</p>
            <p className="text-sm text-slate-600">friends joined</p>
          </div>
          <div className="text-right">
            <div className="flex items-center gap-2 mb-2">
              <Star className="w-5 h-5 text-orange-500 fill-orange-500" />
              <span className="text-lg font-bold text-slate-800">{user.referral_credits || 0}</span>
            </div>
            <p className="text-sm text-slate-600">Featured Ad Credits</p>
          </div>
        </div>

        <div className="mb-4">
          <div className="h-3 bg-white rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {canClaim && (
          <Button 
            onClick={() => claimRewardMutation.mutate()}
            disabled={claimRewardMutation.isPending}
            className="w-full bg-emerald-600 hover:bg-emerald-700"
          >
            {claimRewardMutation.isPending ? (
              'Claiming...'
            ) : (
              <>
                <Gift className="w-4 h-4 mr-2" />
                Claim Your Featured Ad Reward!
              </>
            )}
          </Button>
        )}

        {completedReferrals < 5 && (
          <p className="text-center text-sm text-slate-600">
            {5 - completedReferrals} more {5 - completedReferrals === 1 ? 'friend' : 'friends'} to go!
          </p>
        )}
      </Card>

      {/* Share Card */}
      <Card className="p-6 mb-6">
        <h3 className="text-lg font-bold text-slate-800 mb-4">Share Your Referral Code</h3>
        
        <div className="space-y-3">
          <div>
            <label className="text-sm text-slate-600 mb-2 block">Your Referral Code</label>
            <div className="flex gap-2">
              <Input 
                value={user.referral_code} 
                readOnly 
                className="font-mono font-bold text-lg"
              />
              <Button 
                variant="outline" 
                onClick={() => copyToClipboard(user.referral_code)}
              >
                <Copy className="w-4 h-4" />
              </Button>
            </div>
          </div>

          <div>
            <label className="text-sm text-slate-600 mb-2 block">Referral Link</label>
            <div className="flex gap-2">
              <Input 
                value={referralUrl} 
                readOnly 
                className="text-sm"
              />
              <Button 
                variant="outline" 
                onClick={() => copyToClipboard(referralUrl)}
              >
                <Copy className="w-4 h-4" />
              </Button>
            </div>
          </div>

          <Button 
            onClick={shareOnWhatsApp}
            className="w-full bg-green-600 hover:bg-green-700"
          >
            <Share2 className="w-4 h-4 mr-2" />
            Share on WhatsApp
          </Button>
        </div>
      </Card>

      {/* How it Works */}
      <Card className="p-6 mb-6">
        <h3 className="text-lg font-bold text-slate-800 mb-4">How It Works</h3>
        <div className="space-y-3">
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
              <span className="font-bold text-emerald-600">1</span>
            </div>
            <div>
              <p className="font-medium text-slate-800">Share your code</p>
              <p className="text-sm text-slate-600">Send your referral code or link to friends</p>
            </div>
          </div>
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
              <span className="font-bold text-emerald-600">2</span>
            </div>
            <div>
              <p className="font-medium text-slate-800">Friend signs up</p>
              <p className="text-sm text-slate-600">They register using your referral code</p>
            </div>
          </div>
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
              <span className="font-bold text-emerald-600">3</span>
            </div>
            <div>
              <p className="font-medium text-slate-800">Get rewarded</p>
              <p className="text-sm text-slate-600">Every 5 referrals = 1 Featured Ad credit (worth 2000 CFA!)</p>
            </div>
          </div>
        </div>
      </Card>

      {/* Referrals List */}
      {referrals.length > 0 && (
        <Card className="p-6">
          <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
            <Users className="w-5 h-5" />
            Your Referrals ({referrals.length})
          </h3>
          <div className="space-y-2">
            {referrals.map(ref => (
              <div key={ref.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                <div>
                  <p className="font-medium text-slate-800">{ref.referred_user_name || 'New User'}</p>
                  <p className="text-sm text-slate-500">{ref.referred_user_email}</p>
                </div>
                <Badge className={
                  ref.status === 'rewarded' ? 'bg-purple-100 text-purple-700' :
                  ref.status === 'completed' ? 'bg-green-100 text-green-700' :
                  'bg-yellow-100 text-yellow-700'
                }>
                  {ref.status === 'rewarded' ? (
                    <><CheckCircle className="w-3 h-3 mr-1" /> Rewarded</>
                  ) : ref.status === 'completed' ? (
                    <><CheckCircle className="w-3 h-3 mr-1" /> Joined</>
                  ) : (
                    'Pending'
                  )}
                </Badge>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
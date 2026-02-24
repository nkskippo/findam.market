import React from 'react';
import { Shield, Star, CheckCircle, AlertTriangle, TrendingUp } from 'lucide-react';
import { Progress } from '@/components/ui/progress';

export default function TrustScoreCard({ user, reviews, ads }) {
  if (!user) return null;

  const trustScore = user.trust_score || 50;
  const successfulDeals = user.successful_transactions || 0;
  const avgRating = reviews?.length > 0 
    ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length 
    : 0;

  const verifications = [
    { 
      label: 'Phone Verified', 
      verified: user.phone_verified, 
      points: '+25 pts' 
    },
    { 
      label: 'ID Verified', 
      verified: user.id_verified, 
      points: '+35 pts' 
    },
    { 
      label: 'Seller Verified', 
      verified: user.is_verified, 
      points: '+20 pts' 
    }
  ];

  const scoreColor = trustScore >= 75 ? 'text-green-600' :
                     trustScore >= 50 ? 'text-yellow-600' :
                     'text-red-600';

  const scoreLabel = trustScore >= 75 ? 'Excellent' :
                     trustScore >= 50 ? 'Good' :
                     'Needs Improvement';

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-3 bg-emerald-100 rounded-xl">
          <Shield className="w-6 h-6 text-emerald-600" />
        </div>
        <div>
          <h3 className="font-bold text-slate-800">Trust Score</h3>
          <p className="text-sm text-slate-500">Based on verified info & behavior</p>
        </div>
      </div>

      <div className="text-center mb-6">
        <div className={`text-5xl font-bold ${scoreColor} mb-2`}>
          {trustScore}
          <span className="text-2xl text-slate-400">/100</span>
        </div>
        <p className={`text-sm font-medium ${scoreColor}`}>{scoreLabel}</p>
      </div>

      <Progress value={trustScore} className="mb-6 h-2" />

      <div className="space-y-4">
        <div>
          <h4 className="font-semibold text-slate-700 mb-3">Verifications</h4>
          <div className="space-y-2">
            {verifications.map((item) => (
              <div key={item.label} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  {item.verified ? (
                    <CheckCircle className="w-4 h-4 text-green-600" />
                  ) : (
                    <div className="w-4 h-4 rounded-full border-2 border-slate-300" />
                  )}
                  <span className={item.verified ? 'text-slate-800' : 'text-slate-400'}>
                    {item.label}
                  </span>
                </div>
                <span className="text-emerald-600 font-medium">{item.points}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-slate-500 mb-1">Successful Deals</p>
              <p className="text-xl font-bold text-slate-800">{successfulDeals}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500 mb-1">Avg Rating</p>
              <div className="flex items-center gap-1">
                <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                <p className="text-xl font-bold text-slate-800">
                  {avgRating > 0 ? avgRating.toFixed(1) : 'N/A'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {user.suspicious_activity_flags?.length > 0 && (
          <div className="pt-4 border-t border-slate-100">
            <div className="bg-red-50 rounded-lg p-3 flex items-start gap-2">
              <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-red-800 text-sm">Flagged Activity</p>
                <p className="text-xs text-red-600">
                  {user.suspicious_activity_flags.length} suspicious pattern(s) detected
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
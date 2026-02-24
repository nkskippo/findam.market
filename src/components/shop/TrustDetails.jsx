import React from 'react';
import { CheckCircle, AlertCircle, Calendar, Package, Star } from 'lucide-react';
import { format } from 'date-fns';

export default function TrustDetails({ seller, score, factors }) {
  const getRiskLevel = (score) => {
    if (score >= 85) return { text: 'Very Low Risk', color: 'text-green-600', bg: 'bg-green-50' };
    if (score >= 75) return { text: 'Low Risk', color: 'text-emerald-600', bg: 'bg-emerald-50' };
    if (score >= 60) return { text: 'Moderate Risk', color: 'text-amber-600', bg: 'bg-amber-50' };
    return { text: 'Higher Risk', color: 'text-orange-600', bg: 'bg-orange-50' };
  };

  const risk = getRiskLevel(score);

  return (
    <div className="bg-slate-50 dark:bg-slate-800 rounded-xl p-4 border border-slate-200 dark:border-slate-700">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-slate-800 dark:text-slate-100">Findam Trust Score:</span>
          <span className="text-2xl font-bold text-emerald-600">{score}/100</span>
        </div>
        <div className={`px-3 py-1 rounded-full text-sm font-semibold ${risk.bg} ${risk.color}`}>
          {risk.text}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="flex items-center gap-2">
          {seller?.is_verified ? (
            <CheckCircle className="w-4 h-4 text-green-600 flex-shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-slate-400 flex-shrink-0" />
          )}
          <span className={seller?.is_verified ? 'text-slate-700 dark:text-slate-300' : 'text-slate-500'}>
            {seller?.is_verified ? 'Verified' : 'Not verified'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Package className="w-4 h-4 text-slate-600 dark:text-slate-400 flex-shrink-0" />
          <span className="text-slate-700 dark:text-slate-300">
            {factors?.listings?.count || 0} Active Listings
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Star className="w-4 h-4 text-amber-500 flex-shrink-0" />
          <span className="text-slate-700 dark:text-slate-300">
            {factors?.rating?.count || 0} Reviews
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-slate-600 dark:text-slate-400 flex-shrink-0" />
          <span className="text-slate-700 dark:text-slate-300">
            Member {seller?.created_date ? format(new Date(seller.created_date), 'MMM yyyy') : 'Recently'}
          </span>
        </div>
      </div>
    </div>
  );
}
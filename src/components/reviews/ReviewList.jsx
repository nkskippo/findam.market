import React from 'react';
import { Star, User } from 'lucide-react';
import { cn } from '@/lib/utils';
import moment from 'moment';

export default function ReviewList({ reviews, showAll = false }) {
  // Filter to only show approved reviews unless showAll is true
  const displayReviews = showAll ? reviews : reviews.filter(r => r.status === 'approved');

  if (!displayReviews || displayReviews.length === 0) {
    return (
      <div className="text-center py-8 text-slate-500">
        No reviews yet. Be the first to review!
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {displayReviews.map((review) => (
        <div key={review.id} className="border-b border-slate-100 pb-4">
          <div className="flex items-start gap-3">
            {review.reviewer_profile_picture ? (
              <img
                src={review.reviewer_profile_picture}
                alt={review.reviewer_name}
                className="w-10 h-10 rounded-full object-cover flex-shrink-0"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
                <User className="w-5 h-5 text-emerald-600" />
              </div>
            )}
            <div className="flex-1">
              <div className="flex items-center justify-between mb-1">
                <h4 className="font-medium text-slate-800">
                  {review.reviewer_name || 'Anonymous'}
                </h4>
                <span className="text-xs text-slate-500">
                  {moment(review.created_date).fromNow()}
                </span>
              </div>
              <div className="flex gap-1 mb-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={cn(
                      'w-4 h-4',
                      star <= review.rating
                        ? 'fill-yellow-400 text-yellow-400'
                        : 'text-slate-300'
                    )}
                  />
                ))}
              </div>
              {review.comment && (
                <p className="text-sm text-slate-600">{review.comment}</p>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
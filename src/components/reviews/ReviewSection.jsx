import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Star, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import moment from 'moment';

export default function ReviewSection({ sellerId, adId, currentUser }) {
  const queryClient = useQueryClient();
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [comment, setComment] = useState('');
  const [canReview, setCanReview] = useState(null);

  const { data: reviews = [] } = useQuery({
    queryKey: ['seller-reviews', sellerId],
    queryFn: () => base44.entities.Review.filter({ 
      seller_id: sellerId,
      status: 'approved' 
    }, '-created_date')
  });

  const { data: userReview = null } = useQuery({
    queryKey: ['user-review', sellerId, currentUser?.id],
    queryFn: async () => {
      if (!currentUser) return null;
      const userReviews = await base44.entities.Review.filter({
        seller_id: sellerId,
        reviewer_id: currentUser.id
      });
      return userReviews[0] || null;
    },
    enabled: !!currentUser
  });

  // Check if user can review (has messaged seller)
  React.useEffect(() => {
    const checkCanReview = async () => {
      if (!currentUser || !sellerId || currentUser.id === sellerId) {
        setCanReview(false);
        return;
      }

      try {
        const conversations = await base44.entities.Conversation.filter({
          seller_id: sellerId,
          buyer_id: currentUser.id
        });

        setCanReview(conversations.length > 0);
      } catch (error) {
        console.error('Error checking review eligibility:', error);
        // Allow review anyway if check fails
        setCanReview(true);
      }
    };

    // Debounce to prevent rate limiting
    const timer = setTimeout(checkCanReview, 300);
    return () => clearTimeout(timer);
  }, [currentUser, sellerId]);

  const submitReviewMutation = useMutation({
    mutationFn: async (reviewData) => {
      const review = await base44.entities.Review.create(reviewData);
      
      // Notify seller
      await base44.entities.Notification.create({
        user_id: sellerId,
        type: 'review',
        title: '⭐ New Review Received',
        message: `${currentUser.full_name} left a ${reviewData.rating}-star review for you`,
        link: `/UserProfile?id=${sellerId}`
      });
      
      return review;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['seller-reviews', sellerId] });
      queryClient.invalidateQueries({ queryKey: ['user-review', sellerId, currentUser?.id] });
      setRating(0);
      setComment('');
      toast.success('Review submitted and pending approval');
    }
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!currentUser) {
      base44.auth.redirectToLogin(window.location.href);
      return;
    }
    if (rating === 0) return;

    submitReviewMutation.mutate({
      ad_id: adId,
      seller_id: sellerId,
      reviewer_id: currentUser.id,
      reviewer_name: currentUser.full_name,
      rating,
      comment: comment.trim(),
      status: 'pending'
    });
  };

  const avgRating = reviews.length > 0
    ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
    : 0;

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-6">
      <div className="flex items-center gap-3 mb-6">
        <Star className="w-6 h-6 text-yellow-400" />
        <h2 className="text-xl font-bold text-slate-800">
          Seller Reviews ({reviews.length})
        </h2>
      </div>

      {/* Overall Rating */}
      {reviews.length > 0 && (
        <div className="bg-slate-50 rounded-lg p-4 mb-6">
          <div className="flex items-center gap-4">
            <div>
              <div className="text-3xl font-bold text-slate-800">{avgRating.toFixed(1)}</div>
              <div className="flex gap-1 mt-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={cn(
                      'w-4 h-4',
                      star <= avgRating ? 'fill-yellow-400 text-yellow-400' : 'text-slate-300'
                    )}
                  />
                ))}
              </div>
            </div>
            <div className="text-sm text-slate-600">
              Based on {reviews.length} review{reviews.length !== 1 ? 's' : ''}
            </div>
          </div>
        </div>
      )}

      {/* Write Review */}
      {currentUser && currentUser.id !== sellerId && !userReview && (
        <form onSubmit={handleSubmit} className="mb-6 pb-6 border-b border-slate-100">
          <h3 className="font-semibold text-slate-800 mb-3">Write a Review</h3>
          
          {canReview === false && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mb-4 text-sm text-amber-700">
              You need to message this seller before leaving a review
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Your Rating *
              </label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHoveredRating(star)}
                    onMouseLeave={() => setHoveredRating(0)}
                    className="focus:outline-none"
                    disabled={canReview === false}
                  >
                    <Star
                      className={cn(
                        'w-8 h-8 transition-colors',
                        (hoveredRating || rating) >= star
                          ? 'fill-yellow-400 text-yellow-400'
                          : 'text-slate-300'
                      )}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Your Review (Optional)
              </label>
              <Textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share your experience with this seller..."
                rows={3}
                disabled={canReview === false}
              />
            </div>

            <Button
              type="submit"
              disabled={rating === 0 || canReview === false || submitReviewMutation.isPending}
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              {submitReviewMutation.isPending ? 'Submitting...' : 'Submit Review'}
            </Button>
            {canReview !== false && (
              <p className="text-xs text-slate-500 mt-2">
                Reviews are moderated and will appear after approval
              </p>
            )}
          </div>
        </form>
      )}

      {userReview && (
        <div className="mb-6 pb-6 border-b border-slate-100 bg-blue-50 rounded-lg p-4">
          <p className="text-sm text-blue-700 font-medium">
            You've already reviewed this seller ({userReview.status === 'pending' ? 'pending approval' : 'approved'})
          </p>
        </div>
      )}

      {/* Reviews List */}
      {reviews.length === 0 ? (
        <div className="text-center py-8 text-slate-500">
          <Star className="w-12 h-12 mx-auto mb-2 text-slate-300" />
          <p>No reviews yet. Be the first to review this seller!</p>
        </div>
      ) : (
        <div className="space-y-4">
          {reviews.map((review) => (
            <div key={review.id} className="border-b border-slate-100 pb-4 last:border-0">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
                  <User className="w-5 h-5 text-emerald-600" />
                </div>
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
      )}
    </div>
  );
}
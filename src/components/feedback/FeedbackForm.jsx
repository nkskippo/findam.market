import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Star, Send, CheckCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function FeedbackForm({ onSuccess }) {
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [message, setMessage] = useState('');
  const [improvement, setImprovement] = useState('');
  const [showThankYou, setShowThankYou] = useState(false);

  const submitMutation = useMutation({
    mutationFn: async (data) => {
      const user = await base44.auth.me();
      return base44.entities.Feedback.create({
        user_id: user.id,
        user_name: user.full_name,
        city: user.preferred_city,
        ...data
      });
    },
    onSuccess: () => {
      setShowThankYou(true);
      setTimeout(() => {
        if (onSuccess) onSuccess();
      }, 2000);
    }
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (rating === 0) return;
    
    submitMutation.mutate({
      rating,
      message: message.trim() || null,
      improvement_suggestion: improvement.trim() || null
    });
  };

  if (showThankYou) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="text-center py-12"
      >
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.2, type: 'spring' }}
        >
          <CheckCircle className="w-16 h-16 text-emerald-500 mx-auto mb-4" />
        </motion.div>
        <h3 className="text-2xl font-bold text-slate-800 mb-2">Thank You!</h3>
        <p className="text-slate-600">Your feedback helps us improve FindAm for everyone.</p>
      </motion.div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Rating */}
      <div className="text-center">
        <label className="block text-lg font-semibold text-slate-800 mb-3">
          How would you rate your experience?
        </label>
        <div className="flex justify-center gap-2">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              onClick={() => setRating(star)}
              onMouseEnter={() => setHoveredRating(star)}
              onMouseLeave={() => setHoveredRating(0)}
              className="transition-transform hover:scale-110 active:scale-95"
            >
              <Star
                className={`w-10 h-10 transition-colors ${
                  star <= (hoveredRating || rating)
                    ? 'fill-yellow-400 text-yellow-400'
                    : 'text-slate-300'
                }`}
              />
            </button>
          ))}
        </div>
        {rating > 0 && (
          <motion.p
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-sm text-slate-500 mt-2"
          >
            {rating === 5 && '⭐ Excellent!'}
            {rating === 4 && '😊 Great!'}
            {rating === 3 && '👍 Good'}
            {rating === 2 && '😐 Could be better'}
            {rating === 1 && '😞 Needs improvement'}
          </motion.p>
        )}
      </div>

      <AnimatePresence>
        {rating > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="space-y-4"
          >
            {/* What do you like */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                What do you like about FindAm? (Optional)
              </label>
              <Textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell us what you enjoy..."
                className="resize-none h-24"
              />
            </div>

            {/* What can we improve */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                What can we improve? (Optional)
              </label>
              <Textarea
                value={improvement}
                onChange={(e) => setImprovement(e.target.value)}
                placeholder="Share your suggestions..."
                className="resize-none h-24"
              />
            </div>

            {/* Submit */}
            <Button
              type="submit"
              disabled={submitMutation.isPending}
              className="w-full bg-emerald-600 hover:bg-emerald-700"
            >
              {submitMutation.isPending ? (
                'Submitting...'
              ) : (
                <>
                  <Send className="w-4 h-4 mr-2" />
                  Submit Feedback
                </>
              )}
            </Button>

            {submitMutation.isError && (
              <p className="text-sm text-red-600 text-center">
                Failed to submit. Please try again.
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </form>
  );
}
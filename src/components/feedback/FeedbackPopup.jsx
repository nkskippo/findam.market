import React, { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Star, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const BROWSING_TIME_MS = 3 * 60 * 1000; // 3 minutes
const IDLE_TIME_MS = 75 * 1000; // 75 seconds (middle of 60-90)
const WEEK_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const MIN_LISTING_VIEWS = 3;
const MIN_WHATSAPP_CLICKS = 1;

const TRACKED_PAGES = ['Home', 'Listings', 'Browse', 'Properties', 'Vehicles', 'Jobs', 'ShopsDirectory'];

export default function FeedbackPopup({ currentPageName, user }) {
  const [showPopup, setShowPopup] = useState(false);
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [improvement, setImprovement] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const browsingTimeRef = useRef(0);
  const lastActivityRef = useRef(Date.now());
  const intervalRef = useRef(null);

  useEffect(() => {
    // Only track on relevant pages
    if (!TRACKED_PAGES.includes(currentPageName)) {
      return;
    }

    // Check if popup should be shown
    const shouldShow = checkIfShouldShow();
    if (!shouldShow) {
      return;
    }

    // Track browsing time and activity
    const startTracking = () => {
      intervalRef.current = setInterval(() => {
        const now = Date.now();
        const timeSinceLastActivity = now - lastActivityRef.current;

        // Don't count time if idle or tab hidden
        if (timeSinceLastActivity < IDLE_TIME_MS && !document.hidden) {
          browsingTimeRef.current += 1000;

          // Show popup after 3 minutes of active browsing
          if (browsingTimeRef.current >= BROWSING_TIME_MS && !showPopup) {
            setShowPopup(true);
          }
        }
      }, 1000);
    };

    // Track user activity
    const handleActivity = () => {
      lastActivityRef.current = Date.now();
    };

    // Track visibility changes
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        lastActivityRef.current = Date.now();
      }
    };

    // Add event listeners
    window.addEventListener('mousemove', handleActivity);
    window.addEventListener('click', handleActivity);
    window.addEventListener('keydown', handleActivity);
    window.addEventListener('scroll', handleActivity);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    startTracking();

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      window.removeEventListener('mousemove', handleActivity);
      window.removeEventListener('click', handleActivity);
      window.removeEventListener('keydown', handleActivity);
      window.removeEventListener('scroll', handleActivity);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [currentPageName, showPopup]);

  const checkIfShouldShow = () => {
    // Check engagement threshold first (3+ listing views OR 1+ WhatsApp clicks)
    const listingViews = parseInt(localStorage.getItem('listing_views_count') || '0');
    const whatsappClicks = parseInt(localStorage.getItem('whatsapp_click_count') || '0');
    
    const hasMinEngagement = listingViews >= MIN_LISTING_VIEWS || whatsappClicks >= MIN_WHATSAPP_CLICKS;
    if (!hasMinEngagement) return false;

    // Check weekly frequency limit
    if (user) {
      // Logged in user - check last_feedback_popup_at
      if (!user.last_feedback_popup_at) return true;
      
      const lastShown = new Date(user.last_feedback_popup_at).getTime();
      const now = Date.now();
      return (now - lastShown) >= WEEK_MS;
    } else {
      // Anonymous user - check localStorage
      const lastShown = localStorage.getItem('last_feedback_popup_at');
      if (!lastShown) return true;

      const now = Date.now();
      return (now - parseInt(lastShown)) >= WEEK_MS;
    }
  };

  const updateLastShownTime = async () => {
    const now = new Date().toISOString();
    
    if (user) {
      // Update user record
      try {
        await base44.entities.User.update(user.id, {
          last_feedback_popup_at: now
        });
      } catch (err) {
        console.error('Failed to update user:', err);
      }
    } else {
      // Update localStorage
      localStorage.setItem('last_feedback_popup_at', Date.now().toString());
    }
  };

  const submitMutation = useMutation({
    mutationFn: async (data) => {
      if (!user) {
        // Anonymous feedback - save without user_id
        return base44.entities.Feedback.create({
          user_id: 'anonymous',
          user_name: 'Anonymous User',
          ...data
        });
      }
      
      return base44.entities.Feedback.create({
        user_id: user.id,
        user_name: user.full_name,
        city: user.preferred_city,
        ...data
      });
    },
    onSuccess: async () => {
      await updateLastShownTime();
      setSubmitted(true);
      setTimeout(() => {
        setShowPopup(false);
      }, 2000);
    }
  });

  const handleDismiss = async () => {
    await updateLastShownTime();
    setShowPopup(false);
  };

  const handleSubmit = () => {
    if (rating === 0) return;
    
    submitMutation.mutate({
      rating,
      improvement_suggestion: improvement.trim() || null
    });
  };

  return (
    <AnimatePresence>
      {showPopup && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-50"
            onClick={handleDismiss}
          />

          {/* Popup */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md z-50 p-4"
          >
            <div className="bg-white rounded-2xl shadow-2xl p-6 relative">
              {/* Close button */}
              <button
                onClick={handleDismiss}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>

              {submitted ? (
                <div className="text-center py-8">
                  <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Star className="w-8 h-8 text-emerald-600 fill-emerald-600" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-800 mb-2">Thank You!</h3>
                  <p className="text-slate-600">Your feedback helps us improve FindAm.</p>
                </div>
              ) : (
                <>
                  <div className="text-center mb-6">
                    <h3 className="text-xl font-bold text-slate-800 mb-2">
                      How's your experience?
                    </h3>
                    <p className="text-sm text-slate-600">
                      Help us improve FindAm with your feedback
                    </p>
                  </div>

                  {/* Star Rating */}
                  <div className="flex justify-center gap-2 mb-6">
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
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className="mb-6"
                    >
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        What can we improve? (Optional)
                      </label>
                      <Textarea
                        value={improvement}
                        onChange={(e) => setImprovement(e.target.value)}
                        placeholder="Share your thoughts..."
                        className="resize-none h-24"
                      />
                    </motion.div>
                  )}

                  {/* Actions */}
                  <div className="flex gap-3">
                    <Button
                      variant="outline"
                      onClick={handleDismiss}
                      className="flex-1"
                    >
                      Not now
                    </Button>
                    <Button
                      onClick={handleSubmit}
                      disabled={rating === 0 || submitMutation.isPending}
                      className="flex-1 bg-emerald-600 hover:bg-emerald-700"
                    >
                      {submitMutation.isPending ? 'Submitting...' : 'Submit'}
                    </Button>
                  </div>
                </>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
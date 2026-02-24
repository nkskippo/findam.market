import React from 'react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { MessageSquareHeart } from 'lucide-react';
import FeedbackForm from '@/components/feedback/FeedbackForm';
import SEOHead from '@/components/seo/SEOHead';

export default function Feedback() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-slate-50 py-8">
      <SEOHead
        title="Send Feedback - FindAm"
        description="Share your thoughts and help us improve FindAm"
      />

      <div className="max-w-2xl mx-auto px-4">
        <div className="bg-white rounded-2xl shadow-lg p-8">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-emerald-100 rounded-full mb-4">
              <MessageSquareHeart className="w-8 h-8 text-emerald-600" />
            </div>
            <h1 className="text-3xl font-bold text-slate-800 mb-2">
              We Value Your Feedback
            </h1>
            <p className="text-slate-600">
              Help us make FindAm better for everyone in Cameroon
            </p>
          </div>

          {/* Form */}
          <FeedbackForm onSuccess={() => navigate(createPageUrl('Dashboard'))} />
        </div>
      </div>
    </div>
  );
}
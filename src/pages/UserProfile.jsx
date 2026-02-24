import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { User, MapPin, Star, Calendar, Mail, Phone, MessageCircle, Facebook, Instagram, Twitter, Edit, Eye, Heart, Activity, ShieldCheck, TrendingUp, CreditCard, Settings, Flag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import AdCard from '@/components/ads/AdCard';
import ReviewList from '@/components/reviews/ReviewList';
import ReviewForm from '@/components/reviews/ReviewForm';
import RatingDisplay from '@/components/reviews/RatingDisplay';
import FollowButton from '@/components/profile/FollowButton';
import TrustScoreBadge from '@/components/profile/TrustScoreBadge';
import TrustScoreCard from '@/components/profile/TrustScoreCard';
import BusinessAccountBadge from '@/components/profile/BusinessAccountBadge';
import { format } from 'date-fns';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

export default function UserProfile() {
  const urlParams = new URLSearchParams(window.location.search);
  const userId = urlParams.get('id');
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [currentUser, setCurrentUser] = useState(null);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [showReportDialog, setShowReportDialog] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportDescription, setReportDescription] = useState('');

  useEffect(() => {
    loadCurrentUser();
  }, []);

  const loadCurrentUser = async () => {
    try {
      const u = await base44.auth.me();
      setCurrentUser(u);
    } catch (e) {
      setCurrentUser(null);
    }
  };

  const { data: profileUser, isLoading: loadingUser, error } = useQuery({
    queryKey: ['user-profile', userId],
    queryFn: async () => {
      if (!userId) throw new Error('No user ID provided');
      
      // If viewing own profile, use me()
      if (currentUser?.id === userId) {
        return currentUser;
      }
      
      // For other users, try to get from User entity first
      try {
        const users = await base44.entities.User.filter({ id: userId });
        if (users.length > 0) {
          return users[0];
        }
      } catch (e) {
        console.log('Could not fetch user from User entity, trying from ads');
      }
      
      // Fallback: get from ads to find seller info
      const userAds = await base44.entities.Ad.filter({ seller_id: userId }, '-created_date', 1);
      if (userAds.length > 0 && userAds[0].seller_id === userId) {
        // Construct basic user info from ad
        return {
          id: userId,
          full_name: userAds[0].seller_name || 'User',
          display_name: userAds[0].seller_name || 'User',
          created_date: new Date().toISOString(),
          // Other fields will be fetched if they exist
        };
      }
      
      throw new Error('User not found');
    },
    enabled: !!userId,
    retry: 2
  });

  const { data: userAds = [] } = useQuery({
    queryKey: ['user-ads', userId],
    queryFn: () => base44.entities.Ad.filter({ seller_id: userId, status: 'active' }, '-created_date'),
    enabled: !!userId
  });

  const { data: userReviews = [] } = useQuery({
    queryKey: ['user-reviews', userId],
    queryFn: () => base44.entities.Review.filter({ seller_id: userId, status: 'approved' }, '-created_date'),
    enabled: !!userId
  });

  const isOwnProfile = currentUser?.id === userId;

  const { data: viewedAds = [] } = useQuery({
    queryKey: ['view-history', userId],
    queryFn: () => base44.entities.ViewHistory.filter({ user_id: userId }, '-created_date', 10),
    enabled: !!userId && isOwnProfile
  });

  const { data: savedAds = [] } = useQuery({
    queryKey: ['saved-ads', userId],
    queryFn: () => base44.entities.SavedAd.filter({ user_id: userId }, '-created_date'),
    enabled: !!userId && isOwnProfile
  });

  const { data: savedAdDetails = [] } = useQuery({
    queryKey: ['saved-ads-details', savedAds],
    queryFn: async () => {
      const adIds = savedAds.map(s => s.ad_id);
      if (adIds.length === 0) return [];
      const ads = await base44.entities.Ad.filter({ status: 'active' }, '-created_date', 50);
      return ads.filter(ad => adIds.includes(ad.id));
    },
    enabled: savedAds.length > 0 && isOwnProfile
  });

  const { data: userPayments = [] } = useQuery({
    queryKey: ['user-payments', userId],
    queryFn: () => base44.entities.Payment.filter({ user_id: userId }, '-created_date'),
    enabled: !!userId && isOwnProfile
  });

  const { data: viewedAdDetails = [] } = useQuery({
    queryKey: ['viewed-ads-details', viewedAds],
    queryFn: async () => {
      const adIds = [...new Set(viewedAds.map(v => v.ad_id))];
      if (adIds.length === 0) return [];
      const ads = await base44.entities.Ad.filter({ status: 'active' }, '-created_date', 50);
      return ads.filter(ad => adIds.includes(ad.id));
    },
    enabled: viewedAds.length > 0 && isOwnProfile
  });

  const averageRating = userReviews.length > 0
    ? userReviews.reduce((sum, r) => sum + r.rating, 0) / userReviews.length
    : 0;

  const hasUserReviewed = userReviews.some(r => r.reviewer_id === currentUser?.id);

  const submitReportMutation = useMutation({
    mutationFn: async () => {
      if (!reportReason) {
        throw new Error('Please select a reason');
      }

      return await base44.entities.UserReport.create({
        reported_user_id: userId,
        reported_user_name: profileUser?.full_name || 'Unknown',
        reporter_id: currentUser?.id,
        reporter_email: currentUser?.email,
        reason: reportReason,
        description: reportDescription,
        status: 'pending'
      });
    },
    onSuccess: async () => {
      setShowReportDialog(false);
      setReportReason('');
      setReportDescription('');
      toast.success('Report submitted. We will review it shortly.');
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to submit report');
    }
  });

  const submitReviewMutation = useMutation({
    mutationFn: async ({ rating, comment }) => {
      if (!currentUser) {
        throw new Error('Please login to leave a review');
      }
      
      if (hasUserReviewed) {
        throw new Error('You have already reviewed this seller');
      }

      if (currentUser.id === userId) {
        throw new Error('You cannot review yourself');
      }

      return base44.entities.Review.create({
        seller_id: userId,
        reviewer_id: currentUser.id,
        reviewer_name: currentUser.full_name,
        rating,
        comment,
        status: 'approved'
      });
    },
    onSuccess: async (review) => {
      queryClient.invalidateQueries({ queryKey: ['user-reviews', userId] });
      setShowReviewForm(false);
      toast.success('Review submitted successfully!');

      // Notify the seller
      await base44.entities.Notification.create({
        user_id: userId,
        type: 'review',
        title: '⭐ New Review',
        message: `${currentUser.full_name} left you a ${review.rating}-star review`,
        link: `/UserProfile?id=${userId}`,
        related_id: review.id
      });
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to submit review');
    }
  });

  if (!userId) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <h2 className="text-2xl font-bold text-slate-800 mb-4">No user specified</h2>
        <p className="text-slate-600 mb-4">Please select a user to view their profile</p>
        <Button onClick={() => navigate(createPageUrl('Home'))}>Go Home</Button>
      </div>
    );
  }

  if (loadingUser) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <div className="animate-spin w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full mx-auto mb-4" />
        <p className="text-slate-600">Loading profile...</p>
      </div>
    );
  }

  if (error || !profileUser) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <h2 className="text-2xl font-bold text-slate-800 mb-4">User not found</h2>
        <p className="text-slate-600 mb-4">{error?.message || 'This user profile could not be loaded'}</p>
        <Button onClick={() => navigate(-1)}>Go Back</Button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 md:py-8">
      {/* Profile Header */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden mb-6 md:mb-8">
        <div className="h-24 md:h-32 bg-gradient-to-r from-emerald-500 to-emerald-600" />
        <div className="px-4 md:px-6 pb-6 md:pb-6">
          <div className="flex flex-col md:flex-row gap-4 md:gap-6 -mt-12 md:-mt-16">
            {/* Avatar */}
            <div className="flex-shrink-0">
              {profileUser.profile_picture ? (
                <img
                  src={profileUser.profile_picture}
                  alt={profileUser.full_name}
                  className="w-24 h-24 md:w-32 md:h-32 rounded-2xl border-4 border-white shadow-lg object-cover"
                />
              ) : (
                <div className="w-24 h-24 md:w-32 md:h-32 rounded-2xl border-4 border-white shadow-lg bg-emerald-100 flex items-center justify-center">
                  <User className="w-12 h-12 md:w-16 md:h-16 text-emerald-600" />
                </div>
              )}
            </div>

            {/* Info */}
            <div className="flex-1 mt-2 md:mt-12">
              <div className="flex flex-col md:flex-row md:items-start md:justify-between mb-5 md:mb-4 gap-4">
                <div>
                   <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-3 mb-3 md:mb-2 flex-wrap">
                     <h1 className="text-xl md:text-2xl font-bold text-slate-800 leading-tight">{profileUser.display_name || profileUser.full_name}</h1>
                     <TrustScoreBadge user={profileUser} showScore={true} size="default" />
                     {profileUser.accountType && (
                       <BusinessAccountBadge accountType={profileUser.accountType} showLabel={true} size="sm" />
                     )}
                   </div>
                  <div className="flex flex-col md:flex-row md:flex-wrap md:items-center gap-3 md:gap-4 text-sm md:text-sm text-slate-600">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-4 h-4 flex-shrink-0" />
                      <span>Joined {format(new Date(profileUser.created_date), 'MMMM yyyy')}</span>
                    </div>
                    <RatingDisplay rating={averageRating} reviewCount={userReviews.length} />
                    {profileUser.completed_transactions > 0 && (
                      <div className="flex items-center gap-1.5 text-emerald-600">
                        <TrendingUp className="w-4 h-4 flex-shrink-0" />
                        <span className="font-medium">{profileUser.completed_transactions} sales</span>
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex flex-col md:flex-row gap-2">
                  {isOwnProfile ? (
                    <Button
                      onClick={() => navigate(createPageUrl('EditProfile'))}
                      variant="outline"
                      className="gap-2 w-full md:w-auto h-11 md:h-9"
                    >
                      <Edit className="w-4 h-4" />
                      <span className="md:inline">Edit Profile</span>
                    </Button>
                  ) : (
                    <FollowButton 
                      sellerId={userId} 
                      sellerName={profileUser.full_name} 
                      currentUser={currentUser} 
                    />
                  )}
                </div>
              </div>

              {/* Bio */}
              {profileUser.bio && (
                <p className="text-slate-700 mb-5 md:mb-4 text-base leading-relaxed">{profileUser.bio}</p>
              )}

              {/* Contact & Social */}
              <div className="flex flex-wrap gap-2.5 md:gap-3">
                {currentUser && currentUser.id !== userId && (
                  <Button
                    variant="outline"
                    onClick={() => setShowReportDialog(true)}
                    className="text-red-600 hover:text-red-700 hover:bg-red-50 h-11 md:h-9"
                  >
                    <Flag className="w-4 h-4 mr-2" />
                    Report User
                  </Button>
                )}
                {profileUser.email && (
                  <Badge variant="secondary" className="gap-2 py-2 md:py-1 px-3">
                    <Mail className="w-3.5 h-3.5 md:w-3 md:h-3" />
                    <span className="text-sm">{profileUser.email}</span>
                  </Badge>
                )}
                {profileUser.whatsapp && (
                  <a
                    href={`https://wa.me/${profileUser.whatsapp.replace(/\D/g, '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Badge className="bg-green-500 text-white hover:bg-green-600 gap-2 cursor-pointer py-2 md:py-1 px-3">
                      <MessageCircle className="w-3.5 h-3.5 md:w-3 md:h-3" />
                      <span className="text-sm">WhatsApp</span>
                    </Badge>
                  </a>
                )}
                {profileUser.facebook && (
                  <a href={profileUser.facebook} target="_blank" rel="noopener noreferrer">
                    <Badge className="bg-blue-600 text-white hover:bg-blue-700 gap-2 cursor-pointer py-2 md:py-1 px-3">
                      <Facebook className="w-3.5 h-3.5 md:w-3 md:h-3" />
                      <span className="text-sm">Facebook</span>
                    </Badge>
                  </a>
                )}
                {profileUser.instagram && (
                  <a href={`https://instagram.com/${profileUser.instagram.replace('@', '')}`} target="_blank" rel="noopener noreferrer">
                    <Badge className="bg-pink-600 text-white hover:bg-pink-700 gap-2 cursor-pointer py-2 md:py-1 px-3">
                      <Instagram className="w-3.5 h-3.5 md:w-3 md:h-3" />
                      <span className="text-sm">Instagram</span>
                    </Badge>
                  </a>
                )}
                {profileUser.twitter && (
                  <a href={`https://twitter.com/${profileUser.twitter.replace('@', '')}`} target="_blank" rel="noopener noreferrer">
                    <Badge className="bg-sky-500 text-white hover:bg-sky-600 gap-2 cursor-pointer py-2 md:py-1 px-3">
                      <Twitter className="w-3.5 h-3.5 md:w-3 md:h-3" />
                      <span className="text-sm">Twitter</span>
                    </Badge>
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Trust Score Card - Only for public profiles */}
      {!isOwnProfile && (
        <div className="mb-6">
          <TrustScoreCard user={profileUser} reviews={userReviews} ads={userAds} />
        </div>
      )}

      {/* Tabs */}
      <Tabs defaultValue="ads" className="space-y-6">
        <div className="overflow-x-auto -mx-4 px-4 md:mx-0 md:px-0">
          <TabsList className={`${isOwnProfile ? 'inline-flex' : 'grid grid-cols-2'} md:grid w-full ${isOwnProfile ? 'md:grid-cols-6' : 'md:grid-cols-2'} gap-2 md:gap-0 min-w-max md:min-w-0`}>
            <TabsTrigger value="ads" className="gap-2 h-12 md:h-10 px-4 md:px-3 text-sm md:text-sm whitespace-nowrap">
              <Activity className="w-4 h-4" />
              <span className="hidden sm:inline">Ads</span> ({userAds.length})
            </TabsTrigger>
            <TabsTrigger value="reviews" className="gap-2 h-12 md:h-10 px-4 md:px-3 text-sm md:text-sm whitespace-nowrap">
              <Star className="w-4 h-4" />
              <span className="hidden sm:inline">Reviews</span> ({userReviews.length})
            </TabsTrigger>
            {isOwnProfile && (
              <>
                <TabsTrigger value="viewed" className="gap-2 h-12 md:h-10 px-4 md:px-3 text-sm md:text-sm whitespace-nowrap">
                  <Eye className="w-4 h-4" />
                  <span className="hidden sm:inline">Viewed</span>
                </TabsTrigger>
                <TabsTrigger value="saved" className="gap-2 h-12 md:h-10 px-4 md:px-3 text-sm md:text-sm whitespace-nowrap">
                  <Heart className="w-4 h-4" />
                  <span className="hidden sm:inline">Saved</span>
                </TabsTrigger>
                <TabsTrigger value="transactions" className="gap-2 h-12 md:h-10 px-4 md:px-3 text-sm md:text-sm whitespace-nowrap">
                  <CreditCard className="w-4 h-4" />
                  <span className="hidden sm:inline">Transactions</span>
                </TabsTrigger>
                <TabsTrigger value="settings" className="gap-2 h-12 md:h-10 px-4 md:px-3 text-sm md:text-sm whitespace-nowrap">
                  <Settings className="w-4 h-4" />
                  <span className="hidden sm:inline">Settings</span>
                </TabsTrigger>
              </>
            )}
          </TabsList>
        </div>

        {/* Active Ads Tab */}
        <TabsContent value="ads">
          {userAds.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
              {userAds.map((ad) => (
                <AdCard key={ad.id} ad={ad} />
              ))}
            </div>
          ) : (
            <div className="text-center py-16 md:py-12 bg-white rounded-2xl border border-slate-100">
              <Activity className="w-12 h-12 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-500 text-base">No active ads at the moment</p>
            </div>
          )}
        </TabsContent>

        {/* Reviews Tab */}
        <TabsContent value="reviews">
          <div className="space-y-5 md:space-y-6">
            {/* Review Summary */}
            <div className="bg-white rounded-2xl border border-slate-100 p-5 md:p-6">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5 md:gap-0 mb-6">
                <div>
                  <h3 className="text-lg md:text-xl font-bold text-slate-800 mb-3 md:mb-2">Reviews & Ratings</h3>
                  <div className="flex items-center gap-5 md:gap-4">
                    <div className="text-3xl md:text-4xl font-bold text-emerald-600">
                      {averageRating > 0 ? averageRating.toFixed(1) : 'N/A'}
                    </div>
                    <div>
                      <RatingDisplay rating={averageRating} reviewCount={userReviews.length} size="lg" />
                      <p className="text-sm text-slate-500 mt-1.5">{userReviews.length} reviews</p>
                    </div>
                  </div>
                </div>
                {!isOwnProfile && currentUser && !hasUserReviewed && (
                  <Button
                    onClick={() => setShowReviewForm(!showReviewForm)}
                    className="bg-emerald-600 hover:bg-emerald-700 w-full md:w-auto h-11 md:h-9"
                  >
                    <Star className="w-4 h-4 mr-2" />
                    Write a Review
                  </Button>
                )}
              </div>

              {/* Review Form */}
              {showReviewForm && !isOwnProfile && currentUser && (
                <div className="border-t border-slate-200 pt-6 mt-6">
                  <h4 className="font-semibold text-slate-800 mb-5 md:mb-4 text-base">Share Your Experience</h4>
                  <ReviewForm
                    onSubmit={(data) => submitReviewMutation.mutate(data)}
                    isLoading={submitReviewMutation.isPending}
                  />
                </div>
              )}
            </div>

            {/* Reviews List */}
            <div className="bg-white rounded-2xl border border-slate-100 p-5 md:p-6">
              {userReviews.length > 0 ? (
                <ReviewList reviews={userReviews} />
              ) : (
                <div className="text-center py-12 md:py-8">
                  <Star className="w-12 h-12 text-slate-300 mx-auto mb-4 md:mb-3" />
                  <p className="text-slate-500 mb-2 text-base">No reviews yet</p>
                  {!isOwnProfile && currentUser && (
                    <p className="text-sm text-slate-400">Be the first to review this seller!</p>
                  )}
                </div>
              )}
            </div>
          </div>
        </TabsContent>

        {/* Viewed Ads Tab */}
        {isOwnProfile && (
          <TabsContent value="viewed">
            {viewedAdDetails.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
                {viewedAdDetails.map((ad) => (
                  <AdCard key={ad.id} ad={ad} />
                ))}
              </div>
            ) : (
              <div className="text-center py-16 md:py-12 bg-white rounded-2xl border border-slate-100">
                <Eye className="w-12 h-12 text-slate-300 mx-auto mb-4 md:mb-3" />
                <p className="text-slate-500 text-base">No recently viewed ads</p>
              </div>
            )}
          </TabsContent>
        )}

        {/* Saved Ads Tab */}
        {isOwnProfile && (
          <TabsContent value="saved">
            {savedAdDetails.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
                {savedAdDetails.map((ad) => (
                  <AdCard key={ad.id} ad={ad} />
                ))}
              </div>
            ) : (
              <div className="text-center py-16 md:py-12 bg-white rounded-2xl border border-slate-100">
                <Heart className="w-12 h-12 text-slate-300 mx-auto mb-4 md:mb-3" />
                <p className="text-slate-500 text-base">No saved ads yet</p>
              </div>
            )}
          </TabsContent>
        )}

        {/* Transactions Tab */}
        {isOwnProfile && (
          <TabsContent value="transactions">
            <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
              <div className="p-5 md:p-6 border-b border-slate-100">
                <h3 className="text-lg md:text-xl font-bold text-slate-800 mb-2">Payment History</h3>
                <p className="text-sm text-slate-500">Your ad promotion purchases and transactions</p>
              </div>
              {userPayments.length > 0 ? (
                <div className="divide-y divide-slate-100">
                  {userPayments.map((payment) => (
                    <div key={payment.id} className="p-5 md:p-6 hover:bg-slate-50 transition-colors">
                      <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 md:gap-0 mb-4 md:mb-3">
                        <div className="flex-1">
                          <div className="flex flex-wrap items-center gap-2 mb-2 md:mb-1">
                            <h4 className="font-semibold text-slate-800 text-base">{payment.plan.toUpperCase()} Plan</h4>
                            <Badge 
                              variant={payment.status === 'approved' ? 'default' : payment.status === 'pending' ? 'secondary' : 'destructive'}
                              className={payment.status === 'approved' ? 'bg-green-100 text-green-700' : ''}
                            >
                              {payment.status}
                            </Badge>
                          </div>
                          <p className="text-sm text-slate-600 mb-1.5">
                            {payment.payment_method === 'mtn_momo' ? 'MTN Mobile Money' : 'Orange Money'}
                          </p>
                          <p className="text-xs text-slate-500">
                            {format(new Date(payment.created_date), 'MMM dd, yyyy • hh:mm a')}
                          </p>
                        </div>
                        <div className="text-left md:text-right">
                          <div className="text-xl md:text-lg font-bold text-slate-800">{payment.amount} CFA</div>
                          {payment.transaction_id && (
                            <p className="text-xs text-slate-500 mt-1">ID: {payment.transaction_id}</p>
                          )}
                        </div>
                      </div>
                      {payment.notes && (
                        <p className="text-sm text-slate-600 bg-slate-50 rounded-lg p-3.5 md:p-3">{payment.notes}</p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-16 md:py-12">
                  <CreditCard className="w-12 h-12 text-slate-300 mx-auto mb-4 md:mb-3" />
                  <p className="text-slate-500 mb-2 text-base">No transactions yet</p>
                  <p className="text-sm text-slate-400">Your payment history will appear here</p>
                </div>
              )}
            </div>
          </TabsContent>
        )}

        {/* Settings Tab */}
        {isOwnProfile && (
          <TabsContent value="settings">
            <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
              <div className="p-5 md:p-6 border-b border-slate-100">
                <h3 className="text-lg md:text-xl font-bold text-slate-800 mb-2">Account Settings</h3>
                <p className="text-sm text-slate-500">Manage your profile and preferences</p>
              </div>
              <div className="divide-y divide-slate-100">
                {/* Profile Section */}
                <div className="p-5 md:p-6">
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-5 md:mb-4">
                    <div>
                      <h4 className="font-semibold text-slate-800 mb-2 md:mb-1 text-base">Profile Information</h4>
                      <p className="text-sm text-slate-500">Update your personal details and profile picture</p>
                    </div>
                    <Button
                      onClick={() => navigate(createPageUrl('EditProfile'))}
                      variant="outline"
                      className="gap-2 w-full md:w-auto h-11 md:h-9"
                    >
                      <Edit className="w-4 h-4" />
                      Edit Profile
                    </Button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5 md:gap-4 text-sm">
                    <div>
                      <span className="text-slate-500 text-sm">Display Name:</span>
                      <p className="font-medium text-slate-800 mt-1.5 md:mt-0 text-base md:text-sm">{profileUser.display_name || profileUser.full_name}</p>
                    </div>
                    <div>
                      <span className="text-slate-500 text-sm">Account Email:</span>
                      <p className="font-medium text-slate-800 mt-1.5 md:mt-0 text-base md:text-sm break-all">{profileUser.email}</p>
                    </div>

                    {profileUser.whatsapp && (
                      <div>
                        <span className="text-slate-500 text-sm">WhatsApp:</span>
                        <p className="font-medium text-slate-800 mt-1.5 md:mt-0 text-base md:text-sm">{profileUser.whatsapp}</p>
                      </div>
                    )}
                    {profileUser.city && (
                      <div>
                        <span className="text-slate-500 text-sm">City:</span>
                        <p className="font-medium text-slate-800 mt-1.5 md:mt-0 text-base md:text-sm">{profileUser.city}</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Account Stats */}
                <div className="p-5 md:p-6">
                  <h4 className="font-semibold text-slate-800 mb-5 md:mb-4 text-base">Account Statistics</h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
                    <div className="bg-emerald-50 rounded-xl p-4 md:p-4 text-center">
                      <Activity className="w-7 h-7 md:w-6 md:h-6 text-emerald-600 mx-auto mb-3 md:mb-2" />
                      <div className="text-2xl md:text-2xl font-bold text-slate-800">{userAds.length}</div>
                      <div className="text-xs text-slate-600 mt-1">Active Ads</div>
                    </div>
                    <div className="bg-blue-50 rounded-xl p-4 md:p-4 text-center">
                      <Star className="w-7 h-7 md:w-6 md:h-6 text-blue-600 mx-auto mb-3 md:mb-2" />
                      <div className="text-2xl md:text-2xl font-bold text-slate-800">{userReviews.length}</div>
                      <div className="text-xs text-slate-600 mt-1">Reviews</div>
                    </div>
                    <div className="bg-purple-50 rounded-xl p-4 md:p-4 text-center">
                      <Heart className="w-7 h-7 md:w-6 md:h-6 text-purple-600 mx-auto mb-3 md:mb-2" />
                      <div className="text-2xl md:text-2xl font-bold text-slate-800">{savedAds.length}</div>
                      <div className="text-xs text-slate-600 mt-1">Saved Ads</div>
                    </div>
                    <div className="bg-orange-50 rounded-xl p-4 md:p-4 text-center">
                      <CreditCard className="w-7 h-7 md:w-6 md:h-6 text-orange-600 mx-auto mb-3 md:mb-2" />
                      <div className="text-2xl md:text-2xl font-bold text-slate-800">{userPayments.length}</div>
                      <div className="text-xs text-slate-600 mt-1">Transactions</div>
                    </div>
                  </div>
                </div>

                {/* Verification Status */}
                <div className="p-5 md:p-6">
                  <h4 className="font-semibold text-slate-800 mb-5 md:mb-4 text-base">Verification Status</h4>
                  {profileUser.is_verified ? (
                    <div className="flex items-start gap-3 md:gap-3 p-4 md:p-4 bg-emerald-50 border border-emerald-200 rounded-xl">
                      <ShieldCheck className="w-6 h-6 md:w-6 md:h-6 text-emerald-600 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="font-medium text-emerald-800 text-base md:text-sm mb-1">Verified Account</p>
                        <p className="text-sm text-emerald-600">Your account is verified and trusted</p>
                      </div>
                    </div>
                  ) : profileUser.verification_status === 'pending' ? (
                    <div className="flex items-start gap-3 md:gap-3 p-4 md:p-4 bg-yellow-50 border border-yellow-200 rounded-xl">
                      <ShieldCheck className="w-6 h-6 md:w-6 md:h-6 text-yellow-600 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="font-medium text-yellow-800 text-base md:text-sm mb-1">Verification Pending</p>
                        <p className="text-sm text-yellow-600">We're reviewing your verification request</p>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 md:gap-4 p-4 md:p-4 bg-slate-50 border border-slate-200 rounded-xl">
                      <div className="flex items-start gap-3 md:gap-3">
                        <ShieldCheck className="w-6 h-6 md:w-6 md:h-6 text-slate-400 flex-shrink-0 mt-0.5" />
                        <div>
                          <p className="font-medium text-slate-800 text-base md:text-sm mb-1">Not Verified</p>
                          <p className="text-sm text-slate-600">Get verified to build trust with buyers</p>
                        </div>
                      </div>
                      <Button
                        onClick={() => navigate(createPageUrl('VerifySeller'))}
                        className="bg-emerald-600 hover:bg-emerald-700 whitespace-nowrap w-full md:w-auto h-11 md:h-9"
                      >
                        Get Verified
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </TabsContent>
        )}
      </Tabs>

      {/* Report User Dialog */}
      <Dialog open={showReportDialog} onOpenChange={setShowReportDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Report User</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-slate-600">
              Help us keep FindAm safe. Report suspicious or fraudulent activity.
            </p>
            <div className="grid grid-cols-2 gap-2">
              {['scam', 'fraud', 'fake_profile', 'harassment', 'spam', 'inappropriate', 'other'].map((reason) => (
                <button
                  key={reason}
                  onClick={() => setReportReason(reason)}
                  className={`p-3 rounded-xl border text-sm capitalize ${
                    reportReason === reason
                      ? 'border-red-500 bg-red-50 text-red-700'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {reason.replace('_', ' ')}
                </button>
              ))}
            </div>
            <Textarea
              placeholder="Please provide details about the issue..."
              value={reportDescription}
              onChange={(e) => setReportDescription(e.target.value)}
              rows={4}
            />
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-sm text-amber-800">
              ⚠️ False reports may result in suspension of your account.
            </div>
            <Button
              onClick={() => submitReportMutation.mutate()}
              className="w-full bg-red-600 hover:bg-red-700"
              disabled={!reportReason || submitReportMutation.isPending}
            >
              {submitReportMutation.isPending ? 'Submitting...' : 'Submit Report'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
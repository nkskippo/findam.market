import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format, formatDistanceToNow, isPast } from 'date-fns';
import {
  Plus, Eye, Edit, Trash2, RefreshCw, Star, Clock,
  CheckCircle, XCircle, AlertCircle, Loader2, MoreVertical,
  LayoutGrid, List, TrendingUp, Zap, Heart, MessageSquare,
  BarChart3, User, Bookmark, Settings
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { toast } from 'sonner';
import SellerInsights from '@/components/analytics/SellerInsights';
import UpgradeAccount from '@/components/dashboard/UpgradeAccount';
import VerificationRequest from '@/components/dashboard/VerificationRequest';
import AccountTypeSelector from '@/components/settings/AccountTypeSelector';
import { useLanguage } from '@/components/language/LanguageProvider';
import SellerChecklist from '@/components/onboarding/SellerChecklist';
import ShopProgress from '@/components/onboarding/ShopProgress';

const statusConfig = {
  active: { label: 'Active', icon: CheckCircle, color: 'bg-green-100 text-green-700' },
  pending: { label: 'Pending', icon: Clock, color: 'bg-yellow-100 text-yellow-700' },
  expired: { label: 'Expired', icon: AlertCircle, color: 'bg-red-100 text-red-700' },
  rejected: { label: 'Rejected', icon: XCircle, color: 'bg-red-100 text-red-700' },
  sold: { label: 'Sold', icon: CheckCircle, color: 'bg-slate-100 text-slate-700' }
};

const formatPrice = (price) => {
  if (!price) return 'N/A';
  return new Intl.NumberFormat('fr-CM').format(price) + ' CFA';
};

export default function Dashboard() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [deleteAdId, setDeleteAdId] = useState(null);
  const [activeTab, setActiveTab] = useState('all');

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const u = await base44.auth.me();
      setUser(u);
    } catch (e) {
      base44.auth.redirectToLogin(window.location.href);
    }
  };

  const handleUpgradeComplete = () => {
    checkAuth(); // Refresh user data
    queryClient.invalidateQueries({ queryKey: ['my-ads'] });
  };

  const updateAccountTypeMutation = useMutation({
    mutationFn: (accountType) => base44.entities.User.update(user.id, { accountType }),
    onSuccess: () => {
      checkAuth();
      toast.success('Account type updated!');
    },
    onError: () => {
      toast.error('Failed to update account type');
    }
  });

  const { data: myAds = [], isLoading } = useQuery({
    queryKey: ['my-ads', user?.id],
    queryFn: () => base44.entities.Ad.filter({ seller_id: user.id }, '-created_date'),
    enabled: !!user?.id
  });

  const { data: myPayments = [] } = useQuery({
    queryKey: ['my-payments', user?.id],
    queryFn: () => base44.entities.Payment.filter({ user_id: user.id }, '-created_date'),
    enabled: !!user?.id
  });

  const { data: myReviews = [] } = useQuery({
    queryKey: ['my-reviews', user?.id],
    queryFn: () => base44.entities.Review.filter({ seller_id: user.id }, '-created_date'),
    enabled: !!user?.id
  });

  const { data: mySavedAds = [] } = useQuery({
    queryKey: ['user-saved-ads', user?.id],
    queryFn: () => base44.entities.SavedAd.filter({ user_id: user.id }, '-created_date'),
    enabled: !!user?.id
  });

  const { data: savedAds = [] } = useQuery({
    queryKey: ['saved-my-ads', user?.id],
    queryFn: async () => {
      const saves = await base44.entities.SavedAd.filter({}, '-created_date');
      return saves.filter(save => {
        const ad = myAds.find(a => a.id === save.ad_id);
        return ad !== undefined;
      });
    },
    enabled: !!user?.id && myAds.length > 0
  });

  const { data: conversations = [] } = useQuery({
    queryKey: ['my-conversations', user?.id],
    queryFn: async () => {
      const allConvos = await base44.entities.Conversation.filter({}, '-last_message_time');
      return allConvos.filter(convo => 
        myAds.some(ad => ad.id === convo.ad_id)
      );
    },
    enabled: !!user?.id && myAds.length > 0
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Ad.delete(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ['my-ads'] });
      const previousAds = queryClient.getQueryData(['my-ads', user?.id]);
      queryClient.setQueryData(['my-ads', user?.id], (old = []) =>
        old.filter(ad => ad.id !== id)
      );
      return { previousAds };
    },
    onError: (err, id, context) => {
      queryClient.setQueryData(['my-ads', user?.id], context.previousAds);
      toast.error('Failed to delete ad');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-ads'] });
      toast.success('Ad deleted successfully');
      setDeleteAdId(null);
    }
  });

  const renewMutation = useMutation({
    mutationFn: async (ad) => {
      const newExpiry = new Date();
      newExpiry.setDate(newExpiry.getDate() + 7);
      return base44.entities.Ad.update(ad.id, {
        status: 'active',
        expires_at: newExpiry.toISOString()
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-ads'] });
      toast.success('Ad renewed for 7 days');
    }
  });

  const boostMutation = useMutation({
    mutationFn: (ad) => base44.entities.Ad.update(ad.id, { boosted_at: new Date().toISOString() }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-ads'] });
      toast.success('Ad boosted to the top!');
    }
  });

  const markAsSoldMutation = useMutation({
    mutationFn: (ad) => base44.entities.Ad.update(ad.id, { status: 'sold' }),
    onMutate: async (ad) => {
      await queryClient.cancelQueries({ queryKey: ['my-ads'] });
      const previousAds = queryClient.getQueryData(['my-ads', user?.id]);
      queryClient.setQueryData(['my-ads', user?.id], (old = []) =>
        old.map(a => a.id === ad.id ? { ...a, status: 'sold' } : a)
      );
      return { previousAds };
    },
    onError: (err, ad, context) => {
      queryClient.setQueryData(['my-ads', user?.id], context.previousAds);
      toast.error('Failed to mark as sold');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-ads'] });
      toast.success('Ad marked as sold!');
    }
  });

  const filteredAds = activeTab === 'all' 
    ? myAds 
    : activeTab === 'saved'
    ? []
    : myAds.filter(ad => ad.status === activeTab);

  const stats = {
    total: myAds.length,
    active: myAds.filter(a => a.status === 'active').length,
    pending: myAds.filter(a => a.status === 'pending').length,
    views: myAds.reduce((sum, a) => sum + (a.views || 0), 0),
    saves: savedAds.length,
    messages: conversations.length,
    reviews: myReviews.length,
    avgRating: myReviews.length > 0 
      ? (myReviews.reduce((sum, r) => sum + r.rating, 0) / myReviews.length).toFixed(1)
      : 0
  };

  if (!user) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <Loader2 className="w-8 h-8 animate-spin mx-auto text-emerald-600" />
        <p className="mt-4 text-slate-600">Loading...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-800">My Dashboard</h1>
          <p className="text-slate-600 mt-1">Welcome back, {user.full_name}</p>
        </div>
        <div className="flex gap-2">
          <Link to={createPageUrl('EditProfile')}>
            <Button variant="outline">
              <Settings className="w-4 h-4 mr-2" />
              Settings
            </Button>
          </Link>
          <Link to={createPageUrl('PostAd')}>
            <Button className="bg-emerald-600 hover:bg-emerald-700">
              <Plus className="w-4 h-4 mr-2" />
              Post New Ad
            </Button>
          </Link>
        </div>
      </div>

      {/* Account Type Selection */}
      <div className="mb-8 bg-white rounded-2xl border border-slate-100 p-6">
        <h2 className="text-lg font-semibold text-slate-800 mb-4">Account Type</h2>
        <AccountTypeSelector 
          value={user.accountType || 'personal'}
          onChange={(type) => updateAccountTypeMutation.mutate(type)}
        />
      </div>

      {/* Upgrade Account Section - For Buyers */}
      {user.account_type === 'buyer' && (
        <div className="mb-8">
          <UpgradeAccount user={user} onUpgradeComplete={handleUpgradeComplete} />
        </div>
      )}

      {/* Verification Request - For Sellers */}
      {(user.account_type === 'seller' || user.account_type === 'service_provider') && (
        <div className="mb-8">
          <VerificationRequest user={user} />
        </div>
      )}

      {/* Onboarding Checklist & Shop Progress */}
      <div className="grid md:grid-cols-2 gap-6 mb-8">
        <SellerChecklist user={user} ads={myAds} />
        {user?.shop_enabled && <ShopProgress user={user} />}
      </div>

      {/* Seller Insights */}
      {myAds.length > 0 && (
        <SellerInsights 
          myAds={myAds} 
          savedAds={savedAds} 
          conversations={conversations} 
        />
      )}

      {/* My Shop Banner - only for shop categories */}
      {myAds.some(ad => ['services', 'cosmetics', 'electronics', 'fashion'].includes(ad.category)) && (
        <div className="bg-gradient-to-r from-emerald-500 to-emerald-600 rounded-2xl p-6 text-white mb-8">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <h3 className="text-xl font-bold mb-2">📦 Your Vendor Shop</h3>
              {user.shop_enabled ? (
                <>
                  <p className="text-emerald-50 mb-4">
                    Your shop is live with {myAds.filter(ad => ['services', 'cosmetics', 'electronics', 'fashion'].includes(ad.category)).length} products
                  </p>
                  <div className="flex gap-3">
                    <Link to={createPageUrl('VendorShop') + `?seller=${user.id}`}>
                      <Button variant="secondary" className="bg-white text-emerald-600 hover:bg-white/90">
                        View My Shop
                      </Button>
                    </Link>
                    <Link to={createPageUrl('EditProfile') + '#shop'}>
                      <Button variant="outline" className="border-white bg-transparent text-white hover:bg-white hover:text-emerald-600">
                        Customize Shop
                      </Button>
                    </Link>
                  </div>
                </>
              ) : (
                <>
                  <p className="text-emerald-50 mb-4">
                    You have {myAds.filter(ad => ['services', 'cosmetics', 'electronics', 'fashion'].includes(ad.category)).length} products. Enable your shop to showcase them!
                  </p>
                  <Link to={createPageUrl('EditProfile') + '#shop'}>
                    <Button variant="secondary" className="bg-white text-emerald-600 hover:bg-white/90">
                      Enable My Shop
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
        <Link to={createPageUrl('Messages')}>
          <div className="bg-white rounded-xl p-4 border border-slate-100 hover:shadow-md transition-all hover:border-emerald-200 cursor-pointer">
            <MessageSquare className="w-6 h-6 text-emerald-600 mb-2" />
            <p className="text-sm font-medium text-slate-800">Messages</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1">{stats.messages}</p>
          </div>
        </Link>
        <Link to={createPageUrl('Dashboard') + '#saved'}>
          <div className="bg-white rounded-xl p-4 border border-slate-100 hover:shadow-md transition-all hover:border-pink-200 cursor-pointer">
            <Bookmark className="w-6 h-6 text-pink-600 mb-2" />
            <p className="text-sm font-medium text-slate-800">Saved Ads</p>
            <p className="text-2xl font-bold text-pink-600 mt-1">{mySavedAds.length}</p>
          </div>
        </Link>
        <Link to={createPageUrl('UserProfile') + `?id=${user.id}`}>
          <div className="bg-white rounded-xl p-4 border border-slate-100 hover:shadow-md transition-all hover:border-blue-200 cursor-pointer">
            <User className="w-6 h-6 text-blue-600 mb-2" />
            <p className="text-sm font-medium text-slate-800">My Profile</p>
            <p className="text-xs text-slate-500 mt-1">View public profile</p>
          </div>
        </Link>
        <Link to={createPageUrl('Feedback')}>
          <div className="bg-white rounded-xl p-4 border border-slate-100 hover:shadow-md transition-all hover:border-orange-200 cursor-pointer">
            <MessageSquare className="w-6 h-6 text-orange-600 mb-2" />
            <p className="text-sm font-medium text-slate-800">Send Feedback</p>
            <p className="text-xs text-slate-500 mt-1">Help us improve</p>
          </div>
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4 mb-8">
        <div className="bg-white rounded-2xl p-6 border border-slate-100">
          <div className="flex items-center gap-2 mb-2">
            <LayoutGrid className="w-4 h-4 text-slate-400" />
            <p className="text-sm text-slate-500">Total Ads</p>
          </div>
          <p className="text-3xl font-bold text-slate-800">{stats.total}</p>
        </div>
        <div className="bg-white rounded-2xl p-6 border border-slate-100">
          <div className="flex items-center gap-2 mb-2">
            <CheckCircle className="w-4 h-4 text-green-500" />
            <p className="text-sm text-slate-500">Active</p>
          </div>
          <p className="text-3xl font-bold text-green-600">{stats.active}</p>
        </div>
        <div className="bg-white rounded-2xl p-6 border border-slate-100">
          <div className="flex items-center gap-2 mb-2">
            <Eye className="w-4 h-4 text-emerald-500" />
            <p className="text-sm text-slate-500">Views</p>
          </div>
          <p className="text-3xl font-bold text-emerald-600">{stats.views}</p>
        </div>
        <div className="bg-white rounded-2xl p-6 border border-slate-100">
          <div className="flex items-center gap-2 mb-2">
            <Heart className="w-4 h-4 text-pink-500" />
            <p className="text-sm text-slate-500">Saves</p>
          </div>
          <p className="text-3xl font-bold text-pink-600">{stats.saves}</p>
        </div>
        <div className="bg-white rounded-2xl p-6 border border-slate-100">
          <div className="flex items-center gap-2 mb-2">
            <MessageSquare className="w-4 h-4 text-blue-500" />
            <p className="text-sm text-slate-500">Messages</p>
          </div>
          <p className="text-3xl font-bold text-blue-600">{stats.messages}</p>
        </div>
        <div className="bg-white rounded-2xl p-6 border border-slate-100">
          <div className="flex items-center gap-2 mb-2">
            <Star className="w-4 h-4 text-yellow-500" />
            <p className="text-sm text-slate-500">Reviews</p>
          </div>
          <p className="text-3xl font-bold text-yellow-600">{stats.reviews}</p>
        </div>
        <div className="bg-white rounded-2xl p-6 border border-slate-100">
          <div className="flex items-center gap-2 mb-2">
            <BarChart3 className="w-4 h-4 text-purple-500" />
            <p className="text-sm text-slate-500">Avg Rating</p>
          </div>
          <p className="text-3xl font-bold text-purple-600">{stats.avgRating || 'N/A'}</p>
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-6">
        <TabsList>
          <TabsTrigger value="all">All Ads ({myAds.length})</TabsTrigger>
          <TabsTrigger value="active">Active ({stats.active})</TabsTrigger>
          <TabsTrigger value="pending">Pending ({stats.pending})</TabsTrigger>
          <TabsTrigger value="expired">Expired</TabsTrigger>
          <TabsTrigger value="saved">Saved ({mySavedAds.length})</TabsTrigger>
        </TabsList>
      </Tabs>

      {/* Saved Ads Section */}
      {activeTab === 'saved' ? (
        mySavedAds.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-2xl border border-slate-100">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-slate-100 flex items-center justify-center">
              <Bookmark className="w-8 h-8 text-slate-300" />
            </div>
            <h3 className="text-lg font-medium text-slate-800 mb-2">No saved ads</h3>
            <p className="text-slate-500 mb-6">Browse ads and save your favorites</p>
            <Link to={createPageUrl('Listings')}>
              <Button>
                <Eye className="w-4 h-4 mr-2" />
                Browse Ads
              </Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {mySavedAds.map((saved) => (
              <Link 
                key={saved.id} 
                to={createPageUrl('AdDetails') + `?id=${saved.ad_id}`}
                className="bg-white rounded-2xl border border-slate-100 overflow-hidden hover:shadow-lg transition-shadow"
              >
                <div className="aspect-video bg-slate-100">
                  {saved.ad_image ? (
                    <img 
                      src={saved.ad_image} 
                      alt={saved.ad_title} 
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-300">
                      No image
                    </div>
                  )}
                </div>
                <div className="p-4">
                  <h3 className="font-semibold text-slate-800 line-clamp-2 mb-2">
                    {saved.ad_title}
                  </h3>
                  <p className="text-emerald-600 font-bold">
                    {formatPrice(saved.ad_price)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )
      ) : (
        <>
          {/* My Ads List */}
          {isLoading ? (
            <div className="text-center py-20">
              <Loader2 className="w-8 h-8 animate-spin mx-auto text-emerald-600" />
            </div>
          ) : filteredAds.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-slate-100">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-slate-100 flex items-center justify-center">
            <LayoutGrid className="w-8 h-8 text-slate-300" />
          </div>
          <h3 className="text-lg font-medium text-slate-800 mb-2">No ads yet</h3>
          <p className="text-slate-500 mb-6">Start by posting your first ad</p>
          <Link to={createPageUrl('PostAd')}>
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              Post Your First Ad
            </Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredAds.map((ad) => {
            const status = statusConfig[ad.status] || statusConfig.pending;
            const StatusIcon = status.icon;
            const isExpired = ad.expires_at && isPast(new Date(ad.expires_at));

            return (
              <div 
                key={ad.id} 
                className="bg-white rounded-2xl border border-slate-100 overflow-hidden hover:shadow-md transition-shadow"
              >
                <div className="flex flex-col sm:flex-row">
                  {/* Image */}
                  <div className="sm:w-48 h-40 sm:h-auto flex-shrink-0 bg-slate-100">
                    {ad.images?.[0] ? (
                      <img 
                        src={ad.images[0]} 
                        alt={ad.title} 
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-300">
                        No image
                      </div>
                    )}
                  </div>

                  {/* Content */}
                  <div className="flex-1 p-4 sm:p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <Badge className={status.color}>
                            <StatusIcon className="w-3 h-3 mr-1" />
                            {status.label}
                          </Badge>
                          {ad.is_featured && (
                            <Badge className="bg-orange-100 text-orange-700">
                              <Star className="w-3 h-3 mr-1 fill-current" />
                              Featured
                            </Badge>
                          )}
                          {ad.is_urgent && (
                            <Badge className="bg-red-100 text-red-700">
                              <Zap className="w-3 h-3 mr-1 fill-current" />
                              Urgent
                            </Badge>
                          )}
                          {isExpired && ad.status === 'active' && (
                            <Badge className="bg-red-100 text-red-700">Expired</Badge>
                          )}
                        </div>
                        <Link 
                          to={createPageUrl('AdDetails') + `?id=${ad.id}`}
                          className="text-lg font-semibold text-slate-800 hover:text-emerald-600 line-clamp-1"
                        >
                          {ad.title}
                        </Link>
                        <p className="text-emerald-600 font-semibold mt-1">
                          {formatPrice(ad.price)}
                        </p>
                        <div className="flex flex-wrap items-center gap-4 mt-2 text-sm text-slate-500">
                          <span className="flex items-center gap-1">
                            <Eye className="w-4 h-4" />
                            {ad.views || 0}
                          </span>
                          <span className="flex items-center gap-1">
                            <Heart className="w-4 h-4" />
                            {savedAds.filter(s => s.ad_id === ad.id).length}
                          </span>
                          <span className="flex items-center gap-1">
                            <MessageSquare className="w-4 h-4" />
                            {conversations.filter(c => c.ad_id === ad.id).length}
                          </span>
                          <span className="text-slate-400">•</span>
                          <span>
                            {formatDistanceToNow(new Date(ad.created_date), { addSuffix: true })}
                          </span>
                        </div>
                        
                        {/* Quick Actions */}
                        {ad.status === 'active' && (
                          <div className="flex flex-wrap gap-2 mt-3">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => navigate(createPageUrl('EditAd') + `?id=${ad.id}`)}
                            >
                              <Edit className="w-3 h-3 mr-1" />
                              Edit
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => boostMutation.mutate(ad)}
                              disabled={boostMutation.isPending}
                            >
                              <TrendingUp className="w-3 h-3 mr-1" />
                              Boost
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => navigate(createPageUrl('PromoteAd') + `?id=${ad.id}`)}
                            >
                              <Zap className="w-3 h-3 mr-1" />
                              Promote
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => markAsSoldMutation.mutate(ad)}
                              disabled={markAsSoldMutation.isPending}
                            >
                              <CheckCircle className="w-3 h-3 mr-1" />
                              Mark as Sold
                            </Button>
                          </div>
                        )}
                        {(ad.status === 'expired' || ad.status === 'sold') && (
                          <div className="mt-3">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => renewMutation.mutate(ad)}
                              disabled={renewMutation.isPending}
                            >
                              <RefreshCw className="w-3 h-3 mr-1" />
                              Relist
                            </Button>
                          </div>
                        )}
                      </div>

                      {/* Actions */}
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreVertical className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => navigate(createPageUrl('AdDetails') + `?id=${ad.id}`)}>
                            <Eye className="w-4 h-4 mr-2" />
                            View Ad
                          </DropdownMenuItem>
                          <DropdownMenuItem 
                            onClick={() => navigate(createPageUrl('PromoteAd') + `?id=${ad.id}`)}
                            className="text-emerald-600"
                          >
                            <TrendingUp className="w-4 h-4 mr-2" />
                            Promote Ad
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => navigate(createPageUrl('EditAd') + `?id=${ad.id}`)}>
                            <Edit className="w-4 h-4 mr-2" />
                            Edit
                          </DropdownMenuItem>
                          {(ad.status === 'expired' || isExpired) && (
                            <DropdownMenuItem onClick={() => renewMutation.mutate(ad)}>
                              <RefreshCw className="w-4 h-4 mr-2" />
                              Renew Ad
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem 
                            onClick={() => setDeleteAdId(ad.id)}
                            className="text-red-600"
                          >
                            <Trash2 className="w-4 h-4 mr-2" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
        </>
      )}

      {/* Reviews Section */}
      {myReviews.length > 0 && (
        <div className="mt-12">
          <h2 className="text-xl font-bold text-slate-800 mb-4">Recent Reviews</h2>
          <div className="bg-white rounded-2xl border border-slate-100 p-6">
            <div className="space-y-4">
              {myReviews.slice(0, 5).map((review) => (
                <div key={review.id} className="border-b border-slate-100 pb-4 last:border-0 last:pb-0">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="flex">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              className={`w-4 h-4 ${
                                star <= review.rating
                                  ? 'fill-yellow-400 text-yellow-400'
                                  : 'text-slate-300'
                              }`}
                            />
                          ))}
                        </div>
                        <span className="text-sm font-medium text-slate-800">
                          {review.reviewer_name}
                        </span>
                        <span className="text-sm text-slate-400">•</span>
                        <span className="text-sm text-slate-500">
                          {formatDistanceToNow(new Date(review.created_date), { addSuffix: true })}
                        </span>
                      </div>
                      {review.comment && (
                        <p className="text-sm text-slate-600">{review.comment}</p>
                      )}
                    </div>
                    <Badge className={
                      review.status === 'approved'
                        ? 'bg-green-100 text-green-700'
                        : review.status === 'rejected'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-yellow-100 text-yellow-700'
                    }>
                      {review.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-6 text-center">
              <Button
                variant="outline"
                onClick={() => navigate(createPageUrl('UserProfile') + `?id=${user.id}`)}
              >
                View All Reviews
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Payments Section */}
      {myPayments.length > 0 && (
        <div className="mt-12">
          <h2 className="text-xl font-bold text-slate-800 mb-4">Payment History</h2>
          <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-sm font-medium text-slate-600">Date</th>
                    <th className="px-6 py-3 text-left text-sm font-medium text-slate-600">Plan</th>
                    <th className="px-6 py-3 text-left text-sm font-medium text-slate-600">Amount</th>
                    <th className="px-6 py-3 text-left text-sm font-medium text-slate-600">Method</th>
                    <th className="px-6 py-3 text-left text-sm font-medium text-slate-600">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {myPayments.map((payment) => (
                    <tr key={payment.id}>
                      <td className="px-6 py-4 text-sm text-slate-600">
                        {format(new Date(payment.created_date), 'MMM d, yyyy')}
                      </td>
                      <td className="px-6 py-4 text-sm font-medium text-slate-800 capitalize">
                        {payment.plan}
                      </td>
                      <td className="px-6 py-4 text-sm font-medium text-slate-800">
                        {formatPrice(payment.amount)}
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-600">
                        {payment.payment_method === 'mtn_momo' ? 'MTN MoMo' : 'Orange Money'}
                      </td>
                      <td className="px-6 py-4">
                        <Badge className={
                          payment.status === 'approved' 
                            ? 'bg-green-100 text-green-700'
                            : payment.status === 'rejected'
                              ? 'bg-red-100 text-red-700'
                              : 'bg-yellow-100 text-yellow-700'
                        }>
                          {payment.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirmation */}
      <AlertDialog open={!!deleteAdId} onOpenChange={() => setDeleteAdId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this ad?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. The ad will be permanently deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={() => deleteMutation.mutate(deleteAdId)}
              className="bg-red-600 hover:bg-red-700"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
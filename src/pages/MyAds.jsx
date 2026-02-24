import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Plus, Edit, Trash2, Eye, TrendingUp, RefreshCw, CheckCircle,
  Clock, XCircle, AlertCircle, Loader2, Info
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { toast } from 'sonner';
import { useLanguage } from '@/components/language/LanguageProvider';

const statusConfig = {
  active: { label: 'Active', icon: CheckCircle, color: 'bg-green-100 text-green-700' },
  pending: { label: 'Pending', icon: Clock, color: 'bg-yellow-100 text-yellow-700' },
  expired: { label: 'Expired', icon: AlertCircle, color: 'bg-red-100 text-red-700' },
  sold: { label: 'Sold', icon: CheckCircle, color: 'bg-blue-100 text-blue-700' },
  rejected: { label: 'Rejected', icon: XCircle, color: 'bg-gray-100 text-gray-700' }
};

export default function MyAds() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [deleteAdId, setDeleteAdId] = useState(null);

  useEffect(() => {
    console.log('MyAds component mounted');
    checkAuth();
  }, []);

  useEffect(() => {
    console.log('User state changed:', user);
  }, [user]);

  const checkAuth = async () => {
    try {
      const u = await base44.auth.me();
      console.log('Logged in user:', u);
      console.log('User ID:', u.id);
      setUser(u);
    } catch (e) {
      console.log('Auth error:', e);
      base44.auth.redirectToLogin(window.location.href);
    }
  };

  const { data: ads = [], isLoading } = useQuery({
    queryKey: ['my-ads', user?.id],
    queryFn: async () => {
      console.log('=== QUERY STARTING ===');
      console.log('user object:', user);
      console.log('user.id:', user.id);
      console.log('Query filter:', { seller_id: user.id });
      
      const results = await base44.entities.Ad.filter({ seller_id: user.id }, '-created_date');
      
      console.log('=== QUERY RESULTS ===');
      console.log('Number of ads found:', results.length);
      console.log('Full results:', results);
      
      return results;
    },
    enabled: !!user
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Ad.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-ads'] });
      toast.success('Ad deleted successfully');
      setDeleteAdId(null);
    }
  });

  const markAsSoldMutation = useMutation({
    mutationFn: async (ad) => {
      await base44.entities.Ad.update(ad.id, { status: 'sold' });
      
      // Notify user
      await base44.entities.Notification.create({
        user_id: user.id,
        type: 'ad_status',
        title: '✅ Ad Marked as Sold',
        message: `Your ad "${ad.title}" has been marked as sold. You can relist it anytime.`,
        link: `/AdDetails?id=${ad.id}`,
        related_id: ad.id
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-ads'] });
      toast.success('Ad marked as sold! Congratulations on your sale! 🎉');
    }
  });

  const boostMutation = useMutation({
    mutationFn: async (ad) => {
      // Check if ad was recently boosted (within last 24 hours)
      if (ad.boosted_at) {
        const lastBoost = new Date(ad.boosted_at).getTime();
        const now = Date.now();
        const hoursSinceBoost = (now - lastBoost) / (1000 * 60 * 60);
        
        if (hoursSinceBoost < 24) {
          throw new Error('You can boost this ad again in ' + Math.ceil(24 - hoursSinceBoost) + ' hours');
        }
      }
      
      await base44.entities.Ad.update(ad.id, { boosted_at: new Date().toISOString() });
      
      // Notify user
      await base44.entities.Notification.create({
        user_id: user.id,
        type: 'ad_status',
        title: '🚀 Ad Boosted!',
        message: `Your ad "${ad.title}" has been moved to the top of search results.`,
        link: `/AdDetails?id=${ad.id}`,
        related_id: ad.id
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-ads'] });
      toast.success('Ad boosted to the top! It will appear first in search results.');
    },
    onError: (error) => {
      toast.error(error.message);
    }
  });

  const relistMutation = useMutation({
    mutationFn: async (ad) => {
      const newExpiry = new Date();
      const daysToAdd = ad.plan === 'free' ? 7 : ad.plan === 'standard' ? 14 : 30;
      newExpiry.setDate(newExpiry.getDate() + daysToAdd);
      
      await base44.entities.Ad.update(ad.id, {
        status: 'active',
        expires_at: newExpiry.toISOString(),
        boosted_at: new Date().toISOString()
      });
      
      // Notify user
      await base44.entities.Notification.create({
        user_id: user.id,
        type: 'ad_status',
        title: '🔄 Ad Relisted',
        message: `Your ad "${ad.title}" is now active again for ${daysToAdd} days!`,
        link: `/AdDetails?id=${ad.id}`,
        related_id: ad.id
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-ads'] });
      toast.success('Ad relisted and boosted to the top! 🎉');
    }
  });

  const filteredAds = statusFilter === 'all' 
    ? ads 
    : ads.filter(ad => ad.status === statusFilter);

  const stats = {
    total: ads.length,
    active: ads.filter(a => a.status === 'active').length,
    pending: ads.filter(a => a.status === 'pending').length,
    sold: ads.filter(a => a.status === 'sold').length,
    expired: ads.filter(a => a.status === 'expired').length
  };

  if (!user) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-20 text-center">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-600 mx-auto" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 mb-2">My Ads</h1>
          <p className="text-slate-600">Manage all your listings in one place</p>
        </div>
        <Button
          onClick={() => navigate(createPageUrl('PostAd'))}
          className="bg-emerald-600 hover:bg-emerald-700"
        >
          <Plus className="w-4 h-4 mr-2" />
          Post New Ad
        </Button>
      </div>

      {/* Quick Tips */}
      <div className="bg-gradient-to-r from-emerald-50 to-blue-50 rounded-xl p-4 mb-8 border border-emerald-100">
        <div className="flex items-start gap-3">
          <Info className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <h3 className="font-semibold text-slate-800 mb-1">💡 Pro Tips for Better Sales</h3>
            <ul className="text-sm text-slate-600 space-y-1">
              <li>• <strong>Boost</strong> your ads every 24 hours to stay at the top of search results</li>
              <li>• <strong>Edit</strong> regularly to update prices or add new photos</li>
              <li>• <strong>Relist</strong> expired or sold items instantly to reach new buyers</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
        <div className="bg-white rounded-xl p-4 border border-slate-200">
          <div className="text-2xl font-bold text-slate-800">{stats.total}</div>
          <div className="text-sm text-slate-500">Total Ads</div>
        </div>
        <div className="bg-green-50 rounded-xl p-4 border border-green-200">
          <div className="text-2xl font-bold text-green-700">{stats.active}</div>
          <div className="text-sm text-green-600">Active</div>
        </div>
        <div className="bg-yellow-50 rounded-xl p-4 border border-yellow-200">
          <div className="text-2xl font-bold text-yellow-700">{stats.pending}</div>
          <div className="text-sm text-yellow-600">Pending</div>
        </div>
        <div className="bg-blue-50 rounded-xl p-4 border border-blue-200">
          <div className="text-2xl font-bold text-blue-700">{stats.sold}</div>
          <div className="text-sm text-blue-600">Sold</div>
        </div>
        <div className="bg-red-50 rounded-xl p-4 border border-red-200">
          <div className="text-2xl font-bold text-red-700">{stats.expired}</div>
          <div className="text-sm text-red-600">Expired</div>
        </div>
      </div>

      {/* Filter */}
      <div className="flex items-center gap-4 mb-6">
        <span className="text-sm text-slate-600">Filter by:</span>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Ads</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="sold">Sold</SelectItem>
            <SelectItem value="expired">Expired</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Ads List */}
      {isLoading ? (
        <div className="text-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-600 mx-auto" />
        </div>
      ) : filteredAds.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-slate-200">
          <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-slate-100 flex items-center justify-center">
            <Plus className="w-10 h-10 text-slate-300" />
          </div>
          <h3 className="text-lg font-medium text-slate-800 mb-2">
            {statusFilter === 'all' ? 'No ads yet' : `No ${statusFilter} ads`}
          </h3>
          <p className="text-slate-500 mb-6">Start selling by posting your first ad</p>
          <Button onClick={() => navigate(createPageUrl('PostAd'))}>
            <Plus className="w-4 h-4 mr-2" />
            Post Your First Ad
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredAds.map((ad) => {
            const StatusIcon = statusConfig[ad.status]?.icon || AlertCircle;
            return (
              <div key={ad.id} className="bg-white rounded-2xl border border-slate-200 p-4 md:p-6 hover:shadow-md transition-shadow">
                <div className="flex flex-col md:flex-row gap-4">
                  {/* Image */}
                  <img
                    src={ad.images?.[0] || 'https://via.placeholder.com/200'}
                    alt={ad.title}
                    className="w-full md:w-32 h-32 object-cover rounded-xl"
                  />

                  {/* Content */}
                  <div className="flex-1">
                    <div className="flex items-start justify-between gap-4 mb-2">
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold text-slate-800 mb-1">{ad.title}</h3>
                        <p className="text-slate-600 text-sm line-clamp-2">{ad.description}</p>
                      </div>
                      <Badge className={statusConfig[ad.status]?.color}>
                        <StatusIcon className="w-3 h-3 mr-1" />
                        {statusConfig[ad.status]?.label}
                      </Badge>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-sm text-slate-500 mb-4">
                      <span className="font-semibold text-emerald-600">
                        {ad.price ? `${ad.price.toLocaleString()} CFA` : 'Contact for price'}
                      </span>
                      <span>📍 {ad.city}</span>
                      <span>👁️ {ad.views || 0} views</span>
                      <span>📅 {new Date(ad.created_date).toLocaleDateString()}</span>
                      {ad.is_featured && <Badge variant="outline">⭐ Featured</Badge>}
                      {ad.is_urgent && <Badge variant="outline">🔥 Urgent</Badge>}
                    </div>

                    {/* Actions */}
                    <TooltipProvider>
                      <div className="flex flex-wrap gap-2">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => navigate(createPageUrl('AdDetails') + `?id=${ad.id}`)}
                            >
                              <Eye className="w-3 h-3 mr-1" />
                              View
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>View your ad as buyers see it</TooltipContent>
                        </Tooltip>
                        
                        {ad.status !== 'sold' && (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => navigate(createPageUrl('EditAd') + `?id=${ad.id}`)}
                              >
                                <Edit className="w-3 h-3 mr-1" />
                                Edit
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Update ad details, price, or images</TooltipContent>
                          </Tooltip>
                        )}

                        {ad.status === 'active' && (
                          <>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200"
                                  onClick={() => boostMutation.mutate(ad)}
                                  disabled={boostMutation.isPending}
                                >
                                  <TrendingUp className="w-3 h-3 mr-1" />
                                  Boost
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>
                                <div className="text-center">
                                  <p className="font-medium mb-1">Move ad to top of search</p>
                                  <p className="text-xs text-slate-400">Can boost once every 24 hours</p>
                                </div>
                              </TooltipContent>
                            </Tooltip>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => markAsSoldMutation.mutate(ad)}
                                  disabled={markAsSoldMutation.isPending}
                                >
                                  <CheckCircle className="w-3 h-3 mr-1" />
                                  Mark as Sold
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>Item sold? Mark it and relist later if needed</TooltipContent>
                            </Tooltip>
                          </>
                        )}

                        {(ad.status === 'expired' || ad.status === 'sold') && (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                size="sm"
                                variant="outline"
                                className="bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-200"
                                onClick={() => relistMutation.mutate(ad)}
                                disabled={relistMutation.isPending}
                              >
                                <RefreshCw className="w-3 h-3 mr-1" />
                                Relist
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                              <div className="text-center">
                                <p className="font-medium mb-1">Reactivate this ad</p>
                                <p className="text-xs text-slate-400">Extends for {ad.plan === 'free' ? '7' : ad.plan === 'standard' ? '14' : '30'} days & boosts to top</p>
                              </div>
                            </TooltipContent>
                          </Tooltip>
                        )}

                        {ad.status === 'active' && (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => navigate(createPageUrl('PromoteAd') + `?id=${ad.id}`)}
                              >
                                <TrendingUp className="w-3 h-3 mr-1" />
                                Promote
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Upgrade to featured or business plan</TooltipContent>
                          </Tooltip>
                        )}

                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-red-600 hover:text-red-700 hover:bg-red-50"
                              onClick={() => setDeleteAdId(ad.id)}
                            >
                              <Trash2 className="w-3 h-3 mr-1" />
                              Delete
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Permanently remove this ad</TooltipContent>
                        </Tooltip>
                      </div>
                    </TooltipProvider>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteAdId} onOpenChange={() => setDeleteAdId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Ad?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. Your ad will be permanently deleted.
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
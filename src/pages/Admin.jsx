import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import AIBlogGenerator from '@/components/admin/AIBlogGenerator';
import BlogManager from '@/components/admin/BlogManager';
import {
  Shield, Users, FileText, DollarSign, AlertTriangle,
  CheckCircle, XCircle, Star, Trash2, Eye, Ban,
  Loader2, BarChart3, TrendingUp, Bell, Plus, Copy, Edit, Heart, MessageCircle, Phone
} from 'lucide-react';
import { createPageUrl } from '@/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';

const formatPrice = (price) => {
  if (!price) return 'N/A';
  return new Intl.NumberFormat('fr-CM').format(price) + ' CFA';
};

export default function Admin() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [deleteDialog, setDeleteDialog] = useState({ open: false, type: '', id: '' });
  const [assignDialog, setAssignDialog] = useState({ open: false, ad: null });
  const [selectedUserId, setSelectedUserId] = useState('');

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const u = await base44.auth.me();
      if (u.role !== 'admin') {
        navigate('/');
        return;
      }
      setUser(u);
    } catch (e) {
      navigate('/');
    }
  };

  const { data: allAds = [], isLoading: loadingAds } = useQuery({
    queryKey: ['admin-ads'],
    queryFn: () => base44.entities.Ad.list('-created_date'),
    enabled: !!user
  });

  const { data: allPayments = [], isLoading: loadingPayments } = useQuery({
    queryKey: ['admin-payments'],
    queryFn: () => base44.entities.Payment.list('-created_date'),
    enabled: !!user
  });

  const { data: allReports = [] } = useQuery({
    queryKey: ['admin-reports'],
    queryFn: () => base44.entities.Report.filter({ status: 'pending' }),
    enabled: !!user
  });

  const { data: allReviews = [] } = useQuery({
    queryKey: ['admin-reviews'],
    queryFn: () => base44.entities.Review.list('-created_date'),
    enabled: !!user
  });

  const { data: allUsers = [] } = useQuery({
    queryKey: ['admin-users'],
    queryFn: () => base44.entities.User.list('-created_date'),
    enabled: !!user
  });

  const pendingVerifications = allUsers.filter(u => u.verification_status === 'pending');

  const { data: visitorLogs = [] } = useQuery({
    queryKey: ['admin-visitors'],
    queryFn: () => base44.entities.VisitorLog.list('-date', 30),
    enabled: !!user
  });

  const updateAdMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      console.log('[Admin] Updating ad:', id, 'with data:', data);
      const result = await base44.entities.Ad.update(id, data);
      console.log('[Admin] Update result:', result);
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-ads'] });
      toast.success('Ad updated');
    },
    onError: (error) => {
      console.error('[Admin] Update failed:', error);
      toast.error('Failed to update ad: ' + error.message);
    }
  });

  const updateAdPlanMutation = useMutation({
    mutationFn: ({ id, plan }) => base44.entities.Ad.update(id, { plan }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-ads'] });
      toast.success('Ad plan updated');
    }
  });

  const toggleValentineMutation = useMutation({
    mutationFn: ({ id, is_valentine }) => base44.entities.Ad.update(id, { is_valentine }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-ads'] });
      toast.success('Valentine status updated');
    }
  });

  const updatePaymentMutation = useMutation({
    mutationFn: async ({ id, status, adId }) => {
      await base44.entities.Payment.update(id, { status });
      if (status === 'approved' && adId) {
        await base44.entities.Ad.update(adId, { status: 'active' });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-payments'] });
      queryClient.invalidateQueries({ queryKey: ['admin-ads'] });
      toast.success('Payment updated');
    }
  });

  const deleteAdMutation = useMutation({
    mutationFn: (id) => base44.entities.Ad.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-ads'] });
      toast.success('Ad deleted');
      setDeleteDialog({ open: false, type: '', id: '' });
    }
  });

  const resolveReportMutation = useMutation({
    mutationFn: async ({ id, notes, status = 'resolved' }) => {
      const report = allReports.find(r => r.id === id);
      await base44.entities.Report.update(id, { 
        status, 
        admin_notes: notes,
        reviewed_by: user.id,
        reviewed_at: new Date().toISOString()
      });
      
      // Notify reporter if they're a registered user
      if (report?.reporter_id) {
        await base44.entities.Notification.create({
          user_id: report.reporter_id,
          type: 'report',
          title: status === 'resolved' ? '✅ Report Resolved' : '📋 Report Update',
          message: notes || 'Your report has been reviewed by our team.',
          link: '/MyReports',
          related_id: report.ad_id
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-reports'] });
      toast.success('Report resolved and user notified');
    }
  });

  const updateReviewMutation = useMutation({
    mutationFn: async ({ id, status }) => {
      await base44.entities.Review.update(id, { status });
      
      // Notify reviewer and seller
      const review = allReviews.find(r => r.id === id);
      if (review) {
        if (status === 'approved') {
          // Notify reviewer
          await base44.entities.Notification.create({
            user_id: review.reviewer_id,
            type: 'review',
            title: '✅ Review Approved',
            message: `Your review has been approved and is now visible to others`,
            link: `/UserProfile?id=${review.seller_id}`
          });
        } else if (status === 'rejected') {
          // Notify reviewer
          await base44.entities.Notification.create({
            user_id: review.reviewer_id,
            type: 'review',
            title: '❌ Review Not Approved',
            message: `Your review did not meet our community guidelines`,
            link: '/Dashboard'
          });
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-reviews'] });
      toast.success('Review updated');
    }
  });

  const deleteReviewMutation = useMutation({
    mutationFn: (id) => base44.entities.Review.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-reviews'] });
      toast.success('Review deleted');
    }
  });

  const assignAdMutation = useMutation({
    mutationFn: async ({ adId, userId }) => {
      const selectedUser = allUsers.find(u => u.id === userId);
      if (!selectedUser) throw new Error('User not found');
      
      await base44.entities.Ad.update(adId, {
        claimed_by: userId,
        seller_id: userId,
        seller_name: selectedUser.full_name,
        seller_email: selectedUser.email,
        claimed_at: new Date().toISOString(),
        claimable: false
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-ads'] });
      toast.success('Ad assigned to user successfully');
      setAssignDialog({ open: false, ad: null });
      setSelectedUserId('');
    },
    onError: (error) => {
      toast.error('Failed to assign ad: ' + error.message);
    }
  });

  const updateVerificationMutation = useMutation({
    mutationFn: async ({ userId, status, notes }) => {
      await base44.entities.User.update(userId, {
        verification_status: status,
        is_verified: status === 'approved',
        verification_reviewed_at: new Date().toISOString(),
        verification_notes: notes
      });

      // Notify user
      const userToNotify = allUsers.find(u => u.id === userId);
      if (userToNotify) {
        await base44.entities.Notification.create({
          user_id: userId,
          type: 'ad_status',
          title: status === 'approved' ? '✅ Verification Approved!' : '❌ Verification Rejected',
          message: status === 'approved' 
            ? 'Your seller account is now verified! Buyers will see a verified badge on your profile.'
            : `Your verification request was not approved. ${notes || 'Please contact support for more information.'}`,
          link: '/EditProfile'
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      toast.success('Verification status updated');
    }
  });

  const updateAccountTypeMutation = useMutation({
    mutationFn: async ({ userId, accountType }) => {
      await base44.entities.User.update(userId, {
        account_type: accountType
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      toast.success('Account type updated');
    }
  });

  if (!user) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <Loader2 className="w-8 h-8 animate-spin mx-auto text-emerald-600" />
      </div>
    );
  }

  const today = new Date().toISOString().split('T')[0];
  const todayLog = visitorLogs.find(log => log.date === today);
  const totalVisitors = visitorLogs.reduce((sum, log) => sum + (log.unique_visitors || 0), 0);

  const stats = {
    totalAds: allAds.length,
    activeAds: allAds.filter(a => a.status === 'active').length,
    pendingAds: allAds.filter(a => a.status === 'pending').length,
    totalRevenue: allPayments.filter(p => p.status === 'approved').reduce((sum, p) => sum + (p.amount || 0), 0),
    pendingPayments: allPayments.filter(p => p.status === 'pending').length,
    totalUsers: allUsers.length,
    pendingReports: allReports.length,
    todayVisitors: todayLog?.unique_visitors || 0,
    totalVisitors
  };

  const filteredAds = searchTerm && searchTerm.trim()
    ? allAds.filter(ad => 
        ad.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        ad.seller_name?.toLowerCase().includes(searchTerm.toLowerCase())
      )
    : allAds;

  return (
    <div className="w-full min-h-screen overflow-x-hidden">
      <div className="w-full max-w-7xl mx-auto px-4 py-4 md:py-8">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6 md:mb-8">
          <div className="p-2 md:p-3 bg-emerald-100 rounded-xl">
            <Shield className="w-5 h-5 md:w-6 md:h-6 text-emerald-600" />
          </div>
          <div>
            <h1 className="text-xl md:text-2xl font-bold text-slate-800">Admin Dashboard</h1>
            <p className="text-sm md:text-base text-slate-600">Manage ads, payments, and users</p>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mb-6 flex flex-col sm:flex-row gap-3">
          <Button 
            onClick={() => navigate(createPageUrl('AdminPostAd'))}
            className="bg-purple-600 hover:bg-purple-700 w-full sm:w-auto"
          >
            <Plus className="w-4 h-4 mr-2" />
            <span className="hidden sm:inline">Post Ad for Seller</span>
            <span className="sm:hidden">Post Ad</span>
          </Button>
          <Button 
            onClick={() => navigate(createPageUrl('AdminPushNotifications'))}
            className="bg-emerald-600 hover:bg-emerald-700 w-full sm:w-auto"
          >
            <Bell className="w-4 h-4 mr-2" />
            <span className="hidden sm:inline">Send Push Notification</span>
            <span className="sm:hidden">Send Notification</span>
          </Button>
          <Button 
            onClick={() => navigate(createPageUrl('AdminFraud'))}
            className="bg-red-600 hover:bg-red-700 w-full sm:w-auto"
          >
            <Shield className="w-4 h-4 mr-2" />
            <span className="hidden sm:inline">Fraud Management</span>
            <span className="sm:hidden">Fraud</span>
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 mb-6 md:mb-8">
          <div className="bg-white rounded-2xl p-5 md:p-6 border border-slate-100">
            <div className="flex items-center gap-3 mb-3">
              <FileText className="w-5 h-5 text-blue-500" />
              <span className="text-sm md:text-sm text-slate-500">Total Ads</span>
            </div>
            <p className="text-3xl md:text-3xl font-bold text-slate-800">{stats.totalAds}</p>
            <p className="text-sm md:text-sm text-slate-500">{stats.activeAds} active, {stats.pendingAds} pending</p>
          </div>
          <div className="bg-white rounded-2xl p-5 md:p-6 border border-slate-100">
            <div className="flex items-center gap-3 mb-3">
              <DollarSign className="w-5 h-5 text-green-500" />
              <span className="text-sm md:text-sm text-slate-500">Revenue</span>
            </div>
            <p className="text-2xl md:text-3xl font-bold text-emerald-600 break-words">{formatPrice(stats.totalRevenue)}</p>
            <p className="text-sm md:text-sm text-slate-500">{stats.pendingPayments} pending</p>
          </div>
          <div className="bg-white rounded-2xl p-5 md:p-6 border border-slate-100">
            <div className="flex items-center gap-3 mb-3">
              <Users className="w-5 h-5 text-purple-500" />
              <span className="text-sm md:text-sm text-slate-500">Users</span>
            </div>
            <p className="text-3xl md:text-3xl font-bold text-slate-800">{stats.totalUsers}</p>
          </div>
          <div className="bg-white rounded-2xl p-5 md:p-6 border border-slate-100">
            <div className="flex items-center gap-3 mb-3">
              <TrendingUp className="w-5 h-5 text-blue-500" />
              <span className="text-sm md:text-sm text-slate-500">Today's Visitors</span>
            </div>
            <p className="text-3xl md:text-3xl font-bold text-blue-600">{stats.todayVisitors}</p>
            <p className="text-sm md:text-sm text-slate-500">{stats.totalVisitors} total</p>
          </div>
          <div className="bg-white rounded-2xl p-5 md:p-6 border border-slate-100">
            <div className="flex items-center gap-3 mb-3">
              <AlertTriangle className="w-5 h-5 text-orange-500" />
              <span className="text-sm md:text-sm text-slate-500">Reports</span>
            </div>
            <p className="text-3xl md:text-3xl font-bold text-orange-600">{stats.pendingReports}</p>
            <p className="text-sm md:text-sm text-slate-500">pending review</p>
          </div>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="visitors" className="space-y-6">
          <div className="overflow-x-auto -mx-4 px-4">
            <TabsList className="inline-flex w-auto min-w-full">
              <TabsTrigger value="visitors" className="whitespace-nowrap">Visitors</TabsTrigger>
              <TabsTrigger value="verifications" className="whitespace-nowrap">
                <span className="hidden sm:inline">Verifications</span>
                <span className="sm:hidden">Verify</span>
                <span className="ml-1">({pendingVerifications.length})</span>
              </TabsTrigger>
              <TabsTrigger value="blog" className="whitespace-nowrap">Blog AI</TabsTrigger>
              <TabsTrigger value="ads" className="whitespace-nowrap">Ads ({allAds.length})</TabsTrigger>
              <TabsTrigger value="admin-posted" className="whitespace-nowrap">
                <span className="hidden md:inline">Admin Posted</span>
                <span className="md:hidden">Admin</span>
                <span className="ml-1">({allAds.filter(ad => ad.posted_by_admin).length})</span>
              </TabsTrigger>
              <TabsTrigger value="payments" className="whitespace-nowrap">
                Pay ({stats.pendingPayments})
              </TabsTrigger>
              <TabsTrigger value="reports" className="whitespace-nowrap">Reports ({stats.pendingReports})</TabsTrigger>
              <TabsTrigger value="reviews" className="whitespace-nowrap">Reviews ({allReviews.length})</TabsTrigger>
              <TabsTrigger value="users" className="whitespace-nowrap">Users</TabsTrigger>
            </TabsList>
          </div>

          {/* Visitors Tab */}
          <TabsContent value="visitors">
            <div className="space-y-6">
              {/* Top Performing Ads by WhatsApp Clicks */}
              <div className="bg-white rounded-2xl border border-slate-100 p-4 md:p-6">
                <h3 className="text-base md:text-lg font-bold text-slate-800 mb-4 md:mb-6">🔥 Top Ads by WhatsApp Clicks</h3>
                <div className="space-y-3">
                  {[...allAds]
                    .filter(ad => ad.whatsapp_clicks > 0)
                    .sort((a, b) => (b.whatsapp_clicks || 0) - (a.whatsapp_clicks || 0))
                    .slice(0, 10)
                    .map((ad, index) => (
                      <div key={ad.id} className="flex items-center justify-between p-3 md:p-4 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors">
                        <div className="flex items-center gap-2 md:gap-4 flex-1 min-w-0">
                          <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0 font-bold text-emerald-600">
                            {index + 1}
                          </div>
                          {ad.images?.[0] && (
                            <img 
                              src={ad.images[0]} 
                              alt="" 
                              className="w-10 h-10 md:w-12 md:h-12 rounded-lg object-cover flex-shrink-0"
                            />
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="font-medium text-slate-800 text-sm md:text-base truncate">
                              {ad.title}
                            </p>
                            <p className="text-xs md:text-sm text-slate-500">
                              {ad.category} • {ad.city}
                            </p>
                          </div>
                        </div>
                        <div className="text-right flex-shrink-0 ml-2">
                          <p className="text-xl md:text-2xl font-bold text-green-600">{ad.whatsapp_clicks}</p>
                          <p className="text-xs md:text-sm text-slate-500 whitespace-nowrap">WhatsApp</p>
                        </div>
                      </div>
                    ))}
                  {allAds.filter(ad => ad.whatsapp_clicks > 0).length === 0 && (
                    <div className="text-center py-12 text-slate-500">
                      <MessageCircle className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                      <p>No WhatsApp clicks tracked yet</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-100 p-4 md:p-6">
                <h3 className="text-base md:text-lg font-bold text-slate-800 mb-4 md:mb-6">Daily Visitors (Last 30 Days)</h3>
                <div className="space-y-3">
                  {visitorLogs.map((log) => (
                    <div key={log.id} className="flex items-center justify-between p-3 md:p-4 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors">
                      <div className="flex items-center gap-2 md:gap-4 flex-1 min-w-0">
                        <div className="w-10 h-10 md:w-12 md:h-12 rounded-lg bg-blue-100 flex items-center justify-center flex-shrink-0">
                          <BarChart3 className="w-5 h-5 md:w-6 md:h-6 text-blue-600" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-slate-800 text-sm md:text-base truncate">
                            {format(new Date(log.date), 'MMM d, yyyy')}
                          </p>
                          <p className="text-xs md:text-sm text-slate-500">
                            {log.total_visits} visits
                          </p>
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0 ml-2">
                        <p className="text-xl md:text-2xl font-bold text-blue-600">{log.unique_visitors}</p>
                        <p className="text-xs md:text-sm text-slate-500 whitespace-nowrap">unique</p>
                      </div>
                    </div>
                  ))}
                {visitorLogs.length === 0 && (
                  <div className="text-center py-12 text-slate-500">
                    <BarChart3 className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                    <p>No visitor data yet</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </TabsContent>

          {/* Verifications Tab */}
          <TabsContent value="verifications">
            <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
              <div className="md:overflow-x-auto -mx-4 md:mx-0">
                {/* Mobile: Card Layout */}
                <div className="md:hidden space-y-4 px-4">
                  {pendingVerifications.map((u) => (
                    <div key={u.id} className="bg-slate-50 rounded-xl p-4 space-y-3">
                      <div>
                        <p className="font-semibold text-base text-slate-800 break-words">{u.full_name}</p>
                        <p className="text-sm text-slate-600 break-all">{u.email}</p>
                      </div>
                      <div className="space-y-2 text-sm">
                        <div>
                          <span className="text-slate-500">Submitted: </span>
                          <span className="text-slate-700">
                            {u.verification_submitted_at 
                              ? format(new Date(u.verification_submitted_at), 'MMM d, yyyy')
                              : 'N/A'}
                          </span>
                        </div>
                        {u.verification_documents && u.verification_documents.length > 0 && (
                          <div>
                            <span className="text-slate-500">Documents: </span>
                            <div className="flex flex-wrap gap-2 mt-1">
                              {u.verification_documents.map((url, idx) => (
                                <a 
                                  key={idx}
                                  href={url} 
                                  target="_blank" 
                                  rel="noopener noreferrer"
                                  className="text-sm text-emerald-600 hover:underline"
                                >
                                  Doc {idx + 1}
                                </a>
                              ))}
                            </div>
                          </div>
                        )}
                        {u.verification_notes && (
                          <div>
                            <span className="text-slate-500">Notes: </span>
                            <span className="text-slate-700 break-words">{u.verification_notes}</span>
                          </div>
                        )}
                      </div>
                      <div className="flex gap-2 pt-2">
                        <Button
                          size="sm"
                          className="flex-1 bg-green-600 hover:bg-green-700"
                          onClick={() => updateVerificationMutation.mutate({ 
                            userId: u.id, 
                            status: 'approved'
                          })}
                        >
                          <CheckCircle className="w-4 h-4 mr-2" />
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="flex-1 border-red-200 text-red-600 hover:bg-red-50"
                          onClick={() => {
                            const notes = prompt('Reason for rejection (optional):');
                            updateVerificationMutation.mutate({ 
                              userId: u.id, 
                              status: 'rejected',
                              notes: notes || ''
                            });
                          }}
                        >
                          <XCircle className="w-4 h-4 mr-2" />
                          Reject
                        </Button>
                      </div>
                    </div>
                  ))}
                  {pendingVerifications.length === 0 && (
                    <div className="text-center py-12 text-slate-500">
                      No pending verification requests
                    </div>
                  )}
                </div>

                {/* Desktop: Table Layout */}
                <div className="hidden md:block overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>User</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Submitted</TableHead>
                        <TableHead>Documents</TableHead>
                        <TableHead>Notes</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {pendingVerifications.map((u) => (
                        <TableRow key={u.id}>
                          <TableCell className="font-medium">{u.full_name}</TableCell>
                          <TableCell>{u.email}</TableCell>
                          <TableCell className="text-sm text-slate-500">
                            {u.verification_submitted_at 
                              ? format(new Date(u.verification_submitted_at), 'MMM d, yyyy')
                              : 'N/A'}
                          </TableCell>
                          <TableCell>
                            {u.verification_documents && u.verification_documents.length > 0 ? (
                              <div className="flex gap-1">
                                {u.verification_documents.map((url, idx) => (
                                  <a 
                                    key={idx}
                                    href={url} 
                                    target="_blank" 
                                    rel="noopener noreferrer"
                                    className="text-xs text-emerald-600 hover:underline"
                                  >
                                    Doc {idx + 1}
                                  </a>
                                ))}
                              </div>
                            ) : (
                              <span className="text-slate-400">-</span>
                            )}
                          </TableCell>
                          <TableCell className="max-w-[200px] truncate text-sm">
                            {u.verification_notes || '-'}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => updateVerificationMutation.mutate({ 
                                  userId: u.id, 
                                  status: 'approved'
                                })}
                              >
                                <CheckCircle className="w-4 h-4 text-green-600" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => {
                                  const notes = prompt('Reason for rejection (optional):');
                                  updateVerificationMutation.mutate({ 
                                    userId: u.id, 
                                    status: 'rejected',
                                    notes: notes || ''
                                  });
                                }}
                              >
                                <XCircle className="w-4 h-4 text-red-600" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                      {pendingVerifications.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={6} className="text-center py-8 text-slate-500">
                            No pending verification requests
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>
          </div>
        </TabsContent>

        {/* Blog AI Tab */}
        <TabsContent value="blog">
          <div className="space-y-6">
            <AIBlogGenerator />
            <BlogManager />
          </div>
        </TabsContent>

          {/* Admin Posted Ads Tab */}
          <TabsContent value="admin-posted">
            <div className="bg-white rounded-xl p-4 md:p-6">
              <h2 className="text-lg md:text-xl font-bold text-slate-800 mb-4 md:mb-6">Admin Posted Ads</h2>
              {/* Mobile: Card Layout */}
              <div className="md:hidden space-y-4 px-4 mb-6">
                {allAds.filter(ad => ad.posted_by_admin).map((ad) => (
                  <div key={ad.id} className="bg-slate-50 rounded-xl p-4 space-y-3">
                    <div className="flex gap-3">
                      {ad.media?.[0]?.url || ad.images?.[0] ? (
                        <img 
                          src={ad.media?.[0]?.url || ad.images[0]} 
                          alt="" 
                          className="w-16 h-16 rounded-lg object-cover flex-shrink-0"
                        />
                      ) : (
                        <div className="w-16 h-16 rounded-lg bg-slate-200 flex-shrink-0" />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-base text-slate-800 break-words line-clamp-2">{ad.title}</p>
                        <p className="text-sm text-slate-500">{ad.category}</p>
                      </div>
                    </div>
                    
                    <div className="space-y-2 text-sm">
                      <div>
                        <p className="text-slate-500">Seller Info:</p>
                        <p className="font-medium text-slate-700 break-words">{ad.seller_name}</p>
                        <p className="text-slate-600 break-all">{ad.whatsapp}</p>
                        {ad.seller_email && (
                          <p className="text-slate-600 break-all">{ad.seller_email}</p>
                        )}
                      </div>
                      
                      <div className="flex flex-wrap gap-2">
                        <Badge 
                          className={
                            ad.status === 'active' ? 'bg-green-100 text-green-700' : 
                            ad.status === 'pending' ? 'bg-yellow-100 text-yellow-700' : 
                            'bg-slate-100 text-slate-700'
                          }
                        >
                          {ad.status}
                        </Badge>
                        {ad.claimable && !ad.claimed_by && (
                          <Badge className="bg-blue-100 text-blue-700">Claimable</Badge>
                        )}
                        {ad.claimed_by && (
                          <Badge className="bg-emerald-100 text-emerald-700">Claimed</Badge>
                        )}
                      </div>
                      
                      <p className="text-slate-500">
                        Created: {format(new Date(ad.created_date), 'MMM d, yyyy')}
                      </p>
                    </div>
                    
                    <div className="flex gap-2 pt-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex-1"
                        onClick={() => {
                          const link = `${window.location.origin}${createPageUrl('AdDetails')}?id=${ad.id}`;
                          navigator.clipboard.writeText(link);
                          toast.success('Ad link copied!');
                        }}
                      >
                        <Copy className="w-4 h-4 mr-1" />
                        Copy Link
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex-1"
                        onClick={() => setAssignDialog({ open: true, ad: ad })}
                      >
                        Assign
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex-1"
                        onClick={() => navigate(createPageUrl('AdDetails') + `?id=${ad.id}`)}
                      >
                        View
                      </Button>
                    </div>
                  </div>
                ))}
                {allAds.filter(ad => ad.posted_by_admin).length === 0 && (
                  <div className="text-center py-12 text-slate-500">
                    No admin-posted ads yet
                  </div>
                )}
              </div>

              {/* Desktop: Table Layout */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="text-left py-3 px-4 font-medium text-slate-600">Ad</th>
                    <th className="text-left py-3 px-4 font-medium text-slate-600">Seller Info</th>
                    <th className="text-left py-3 px-4 font-medium text-slate-600">Status</th>
                    <th className="text-left py-3 px-4 font-medium text-slate-600">Created</th>
                    <th className="text-left py-3 px-4 font-medium text-slate-600">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {allAds.filter(ad => ad.posted_by_admin).map((ad) => (
                    <tr key={ad.id} className="border-b border-slate-100 hidden md:table-row">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          {ad.media?.[0]?.url || ad.images?.[0] ? (
                            <img 
                              src={ad.media?.[0]?.url || ad.images[0]} 
                              alt="" 
                              className="w-12 h-12 rounded-lg object-cover"
                            />
                          ) : null}
                          <div>
                            <p className="font-medium text-slate-800">{ad.title}</p>
                            <p className="text-sm text-slate-500">{ad.category}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-sm">
                          <p className="font-medium text-slate-700">{ad.seller_name}</p>
                          <p className="text-slate-500">{ad.whatsapp}</p>
                          {ad.seller_email && (
                            <p className="text-slate-500">{ad.seller_email}</p>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="space-y-1">
                          <Badge 
                            className={
                              ad.status === 'active' ? 'bg-green-100 text-green-700' : 
                              ad.status === 'pending' ? 'bg-yellow-100 text-yellow-700' : 
                              'bg-slate-100 text-slate-700'
                            }
                          >
                            {ad.status}
                          </Badge>
                          {ad.claimable && !ad.claimed_by && (
                            <Badge className="bg-blue-100 text-blue-700">
                              Claimable
                            </Badge>
                          )}
                          {ad.claimed_by && (
                            <Badge className="bg-emerald-100 text-emerald-700">
                              Claimed
                            </Badge>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-sm text-slate-500">
                        {format(new Date(ad.created_date), 'MMM d, yyyy')}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              const link = `${window.location.origin}${createPageUrl('AdDetails')}?id=${ad.id}`;
                              navigator.clipboard.writeText(link);
                              toast.success('Ad link copied!');
                            }}
                          >
                            <Copy className="w-4 h-4 mr-1" />
                            Copy Link
                          </Button>
                          <Button
                           size="sm"
                           variant="outline"
                           onClick={() => setAssignDialog({ open: true, ad: ad })}
                          >
                           Assign
                          </Button>
                          <Button
                           size="sm"
                           variant="ghost"
                           onClick={() => navigate(createPageUrl('AdDetails') + `?id=${ad.id}`)}
                          >
                           View
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  </tbody>
                </table>
              </div>
          </div>
        </TabsContent>

          {/* Ads Tab */}
          <TabsContent value="ads">
            <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
              <div className="p-4 border-b border-slate-100">
                <Input
                  id="search-ads"
                  name="search-ads"
                  placeholder="Search ads..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full"
                />
              </div>
              <div className="overflow-x-auto -mx-4 md:mx-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Ad</TableHead>
                    <TableHead>Seller</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Plan</TableHead>
                    <TableHead>Engagement</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAds.map((ad) => (
                    <TableRow key={ad.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-lg bg-slate-100 overflow-hidden">
                            {ad.images?.[0] ? (
                              <img src={ad.images[0]} alt="" className="w-full h-full object-cover" />
                            ) : null}
                          </div>
                          <span className="font-medium line-clamp-1 max-w-[200px]">{ad.title}</span>
                        </div>
                      </TableCell>
                      <TableCell>{ad.seller_name || 'N/A'}</TableCell>
                      <TableCell>{formatPrice(ad.price)}</TableCell>
                      <TableCell>
                        <Badge className={
                          ad.status === 'active' ? 'bg-green-100 text-green-700' :
                          ad.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                          'bg-slate-100 text-slate-700'
                        }>
                          {ad.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                       <div className="space-y-2">
                         <Select
                           value={ad.plan || 'free'}
                           onValueChange={(value) => updateAdPlanMutation.mutate({ id: ad.id, plan: value })}
                         >
                           <SelectTrigger className="w-[120px] h-8">
                             <SelectValue />
                           </SelectTrigger>
                           <SelectContent>
                             <SelectItem value="free">Free</SelectItem>
                             <SelectItem value="standard">Standard</SelectItem>
                             <SelectItem value="featured">Featured</SelectItem>
                           </SelectContent>
                         </Select>
                         {ad.is_valentine && (
                           <Badge className="bg-gradient-to-r from-pink-500 to-red-500 text-white text-xs">
                             💝 Valentine {ad.valentine_discount && `${ad.valentine_discount}%`}
                           </Badge>
                         )}
                       </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm space-y-1">
                          <div className="flex items-center gap-1 text-slate-600">
                            <Eye className="w-3 h-3" />
                            <span>{ad.views || 0}</span>
                          </div>
                          <div className="flex items-center gap-1 text-green-600 font-medium">
                            <MessageCircle className="w-3 h-3" />
                            <span>{ad.whatsapp_clicks || 0}</span>
                          </div>
                          {ad.phone_clicks > 0 && (
                            <div className="flex items-center gap-1 text-blue-600">
                              <Phone className="w-3 h-3" />
                              <span>{ad.phone_clicks || 0}</span>
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-slate-500">
                        {format(new Date(ad.created_date), 'MMM d, yyyy')}
                      </TableCell>
                      <TableCell>
                       <div className="flex items-center gap-1">
                         {(ad.status === 'pending' || ad.status === 'draft') && (
                           <Button
                             size="sm"
                             variant="ghost"
                             onClick={() => updateAdMutation.mutate({ id: ad.id, data: { status: 'active' } })}
                           >
                             <CheckCircle className="w-4 h-4 text-green-600" />
                           </Button>
                         )}
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => navigate(createPageUrl('EditAd') + `?id=${ad.id}`)}
                          >
                            <Edit className="w-4 h-4 text-blue-600" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => updateAdMutation.mutate({ 
                              id: ad.id, 
                              data: { is_featured: !ad.is_featured } 
                            })}
                          >
                            <Star className={`w-4 h-4 ${ad.is_featured ? 'text-orange-500 fill-orange-500' : 'text-slate-400'}`} />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => toggleValentineMutation.mutate({ 
                              id: ad.id, 
                              is_valentine: !ad.is_valentine 
                            })}
                          >
                            <Heart className={`w-4 h-4 ${ad.is_valentine ? 'text-pink-500 fill-pink-500' : 'text-slate-400'}`} />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setDeleteDialog({ open: true, type: 'ad', id: ad.id })}
                          >
                            <Trash2 className="w-4 h-4 text-red-500" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        </TabsContent>

          {/* Payments Tab */}
          <TabsContent value="payments">
            <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
              <div className="overflow-x-auto -mx-4 md:mx-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>User</TableHead>
                    <TableHead>Plan</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {allPayments.map((payment) => (
                    <TableRow key={payment.id}>
                      <TableCell className="text-sm">
                        {format(new Date(payment.created_date), 'MMM d, yyyy')}
                      </TableCell>
                      <TableCell>{payment.user_id}</TableCell>
                      <TableCell className="capitalize">{payment.plan}</TableCell>
                      <TableCell className="font-medium">{formatPrice(payment.amount)}</TableCell>
                      <TableCell>
                        {payment.payment_method === 'mtn_momo' ? 'MTN MoMo' : 'Orange Money'}
                      </TableCell>
                      <TableCell>{payment.phone_number}</TableCell>
                      <TableCell>
                        <Badge className={
                          payment.status === 'approved' ? 'bg-green-100 text-green-700' :
                          payment.status === 'rejected' ? 'bg-red-100 text-red-700' :
                          'bg-yellow-100 text-yellow-700'
                        }>
                          {payment.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {payment.status === 'pending' && (
                          <div className="flex items-center gap-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => updatePaymentMutation.mutate({ 
                                id: payment.id, 
                                status: 'approved',
                                adId: payment.ad_id
                              })}
                            >
                              <CheckCircle className="w-4 h-4 text-green-600" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => updatePaymentMutation.mutate({ 
                                id: payment.id, 
                                status: 'rejected' 
                              })}
                            >
                              <XCircle className="w-4 h-4 text-red-600" />
                            </Button>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        </TabsContent>

          {/* Reports Tab */}
          <TabsContent value="reports">
            <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
              <div className="overflow-x-auto -mx-4 md:mx-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Ad ID</TableHead>
                    <TableHead>Reason</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {allReports.map((report) => (
                    <TableRow key={report.id}>
                      <TableCell className="text-sm">
                        {format(new Date(report.created_date), 'MMM d, yyyy')}
                      </TableCell>
                      <TableCell className="font-mono text-sm">{report.ad_id}</TableCell>
                      <TableCell className="capitalize">{report.reason}</TableCell>
                      <TableCell className="max-w-[300px] truncate">{report.description || '-'}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              const notes = prompt('Resolution notes (optional - will be sent to reporter):');
                              if (notes !== null) {
                                resolveReportMutation.mutate({ id: report.id, notes, status: 'resolved' });
                              }
                            }}
                          >
                            <CheckCircle className="w-4 h-4 text-green-600" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                  {allReports.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8 text-slate-500">
                        No pending reports
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        </TabsContent>

          {/* Reviews Tab */}
          <TabsContent value="reviews">
            <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
              <div className="overflow-x-auto -mx-4 md:mx-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Reviewer</TableHead>
                    <TableHead>Ad ID</TableHead>
                    <TableHead>Rating</TableHead>
                    <TableHead>Comment</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {allReviews.map((review) => (
                    <TableRow key={review.id}>
                      <TableCell className="text-sm">
                        {format(new Date(review.created_date), 'MMM d, yyyy')}
                      </TableCell>
                      <TableCell>{review.reviewer_name || 'Anonymous'}</TableCell>
                      <TableCell className="font-mono text-sm">{review.ad_id.substring(0, 8)}...</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                          <span className="font-medium">{review.rating}</span>
                        </div>
                      </TableCell>
                      <TableCell className="max-w-[300px] truncate">
                        {review.comment || '-'}
                      </TableCell>
                      <TableCell>
                        <Badge className={
                          review.status === 'approved' ? 'bg-green-100 text-green-700' :
                          review.status === 'rejected' ? 'bg-red-100 text-red-700' :
                          'bg-yellow-100 text-yellow-700'
                        }>
                          {review.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          {review.status !== 'approved' && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => updateReviewMutation.mutate({ 
                                id: review.id, 
                                status: 'approved' 
                              })}
                            >
                              <CheckCircle className="w-4 h-4 text-green-600" />
                            </Button>
                          )}
                          {review.status !== 'rejected' && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => updateReviewMutation.mutate({ 
                                id: review.id, 
                                status: 'rejected' 
                              })}
                            >
                              <XCircle className="w-4 h-4 text-red-600" />
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => deleteReviewMutation.mutate(review.id)}
                          >
                            <Trash2 className="w-4 h-4 text-red-500" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                  {allReviews.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8 text-slate-500">
                        No reviews yet
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        </TabsContent>

          {/* Users Tab */}
          <TabsContent value="users">
            <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
              <div className="overflow-x-auto -mx-4 md:mx-0">
              <Table>
               <TableHeader>
                 <TableRow>
                   <TableHead>Name</TableHead>
                   <TableHead>Email</TableHead>
                   <TableHead>Role</TableHead>
                   <TableHead>Account Type</TableHead>
                   <TableHead>Joined</TableHead>
                 </TableRow>
               </TableHeader>
               <TableBody>
                 {allUsers.map((u) => (
                   <TableRow key={u.id}>
                     <TableCell className="font-medium">{u.full_name}</TableCell>
                     <TableCell>{u.email}</TableCell>
                     <TableCell>
                       <Badge className={u.role === 'admin' ? 'bg-purple-100 text-purple-700' : ''}>
                         {u.role}
                       </Badge>
                     </TableCell>
                     <TableCell>
                       <Select
                         value={u.account_type || 'buyer'}
                         onValueChange={(value) => updateAccountTypeMutation.mutate({ userId: u.id, accountType: value })}
                       >
                         <SelectTrigger className="w-[140px] h-8">
                           <SelectValue />
                         </SelectTrigger>
                         <SelectContent>
                           <SelectItem value="buyer">Buyer</SelectItem>
                           <SelectItem value="seller">Seller</SelectItem>
                           <SelectItem value="service_provider">Service Provider</SelectItem>
                         </SelectContent>
                       </Select>
                     </TableCell>
                     <TableCell className="text-sm text-slate-500">
                       {format(new Date(u.created_date), 'MMM d, yyyy')}
                     </TableCell>
                   </TableRow>
                 ))}
                 </TableBody>
               </Table>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Delete Dialog */}
      <AlertDialog open={deleteDialog.open} onOpenChange={() => setDeleteDialog({ open: false, type: '', id: '' })}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this {deleteDialog.type}?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={() => deleteAdMutation.mutate(deleteDialog.id)}
              className="bg-red-600 hover:bg-red-700"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Assign Ad Dialog */}
      <Dialog open={assignDialog.open} onOpenChange={(open) => setAssignDialog({ open, ad: assignDialog.ad })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assign Ad to User</DialogTitle>
            <DialogDescription>
              Select a user to transfer ownership of this ad. They will become the seller.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label>Ad</Label>
              <p className="text-sm text-slate-600 mt-1">{assignDialog.ad?.title}</p>
            </div>
            <div>
              <Label htmlFor="user-select">Select User</Label>
              <select
                id="user-select"
                className="w-full mt-2 px-3 py-2 border border-slate-300 rounded-md"
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
              >
                <option value="">Choose a user...</option>
                {allUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.full_name} ({u.email})
                  </option>
                ))}
              </select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAssignDialog({ open: false, ad: null })}>
              Cancel
            </Button>
            <Button
              onClick={() => assignAdMutation.mutate({ adId: assignDialog.ad.id, userId: selectedUserId })}
              disabled={!selectedUserId || assignAdMutation.isPending}
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              {assignAdMutation.isPending ? 'Assigning...' : 'Assign to User'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
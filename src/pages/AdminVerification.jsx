import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ShieldCheck, X, CheckCircle, Clock, Search, Store, MapPin, MessageCircle } from 'lucide-react';
import { toast } from 'sonner';
import { formatDistanceToNow } from 'date-fns';

export default function AdminVerification() {
  const [searchQuery, setSearchQuery] = useState('');
  const queryClient = useQueryClient();

  // Fetch all users
  const { data: users = [], isLoading } = useQuery({
    queryKey: ['users'],
    queryFn: () => base44.entities.User.list()
  });

  // Filter users
  const pendingUsers = users.filter(u => u.verification_status === 'pending');
  const idVerifiedUsers = users.filter(u => u.verification_status === 'approved' && u.verification_level === 2 && u.verification_method === 'id_card');
  const basicVerifiedUsers = users.filter(u => u.verification_status === 'approved' && u.verification_level === 1);
  const allVerifiedUsers = users.filter(u => u.verification_status === 'approved');
  const rejectedUsers = users.filter(u => u.verification_status === 'rejected');

  const filteredPending = searchQuery 
    ? pendingUsers.filter(u => 
        u.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.shop_name?.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : pendingUsers;

  // Approve as ID Verified (Level 2)
  const approveIDMutation = useMutation({
    mutationFn: async ({ userId, adminId }) => {
      await base44.entities.User.update(userId, {
        verification_status: 'approved',
        verification_level: 2,
        verification_method: 'id_card',
        is_verified: true,
        verified_at: new Date().toISOString(),
        verified_by_admin_id: adminId
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['users']);
      toast.success('✅ ID Verified! User now has blue badge');
    }
  });

  // Approve as Basic Verified (Level 1)
  const approveBasicMutation = useMutation({
    mutationFn: async ({ userId, adminId }) => {
      await base44.entities.User.update(userId, {
        verification_status: 'approved',
        verification_level: 1,
        verification_method: 'phone_only',
        is_verified: true,
        verified_at: new Date().toISOString(),
        verified_by_admin_id: adminId
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['users']);
      toast.success('✅ Basic verification approved (green badge)');
    }
  });

  // Reject mutation
  const rejectMutation = useMutation({
    mutationFn: async ({ userId, notes }) => {
      await base44.entities.User.update(userId, {
        verification_status: 'rejected',
        verification_level: 0,
        verification_method: null,
        is_verified: false,
        verification_notes: notes || 'Rejected by admin'
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['users']);
      toast.success('Verification request rejected');
    }
  });

  // Revoke verification
  const revokeMutation = useMutation({
    mutationFn: async (userId) => {
      await base44.entities.User.update(userId, {
        verification_status: 'none',
        verification_level: 0,
        verification_method: null,
        is_verified: false,
        verified_at: null,
        verified_by_admin_id: null
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['users']);
      toast.success('Verification revoked');
    }
  });

  const UserCard = ({ user, showActions = true }) => (
    <Card className="p-4">
      <div className="flex items-start gap-4">
        <div className="flex-shrink-0">
          {user.shop_logo ? (
            <img src={user.shop_logo} alt="" className="w-16 h-16 rounded-lg object-cover" />
          ) : (
            <div className="w-16 h-16 rounded-lg bg-slate-100 flex items-center justify-center">
              <Store className="w-8 h-8 text-slate-400" />
            </div>
          )}
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="font-semibold text-slate-900 truncate">
              {user.shop_name || user.full_name}
            </h3>
            {user.verification_status === 'approved' && user.verification_level === 2 && (
              <Badge className="bg-blue-100 text-blue-700 border-blue-300 text-xs">
                🛡️ ID Verified
              </Badge>
            )}
            {user.verification_status === 'approved' && user.verification_level === 1 && (
              <Badge className="bg-emerald-100 text-emerald-700 border-emerald-300 text-xs">
                ✅ Verified
              </Badge>
            )}
          </div>
          
          <p className="text-sm text-slate-600 mb-2">{user.email}</p>
          
          <div className="flex flex-wrap gap-2 text-xs text-slate-500 mb-3">
            {user.city && (
              <div className="flex items-center gap-1">
                <MapPin className="w-3 h-3" />
                {user.city}
              </div>
            )}
            {user.whatsapp && (
              <div className="flex items-center gap-1">
                <MessageCircle className="w-3 h-3" />
                {user.whatsapp}
              </div>
            )}
            {user.verification_requested_at && (
              <div className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {formatDistanceToNow(new Date(user.verification_requested_at), { addSuffix: true })}
              </div>
            )}
          </div>
          
          {/* Requirements Status */}
          <div className="flex flex-wrap gap-2 mb-3">
            <Badge variant={user.whatsapp ? "default" : "secondary"} className="text-xs">
              WhatsApp {user.whatsapp ? '✓' : '✗'}
            </Badge>
            <Badge variant={user.city ? "default" : "secondary"} className="text-xs">
              City {user.city ? '✓' : '✗'}
            </Badge>
            <Badge variant={user.shop_name ? "default" : "secondary"} className="text-xs">
              Shop Name {user.shop_name ? '✓' : '✗'}
            </Badge>
            <Badge variant={user.shop_logo ? "default" : "secondary"} className="text-xs">
              Logo {user.shop_logo ? '✓' : '✗'}
            </Badge>
          </div>
          
          {showActions && user.verification_status === 'pending' && (
            <div className="flex flex-col gap-2">
              <div className="flex gap-2">
                <Button
                  onClick={async () => {
                    const admin = await base44.auth.me();
                    approveIDMutation.mutate({ userId: user.id, adminId: admin.id });
                  }}
                  disabled={approveIDMutation.isPending}
                  size="sm"
                  className="bg-blue-600 hover:bg-blue-700 flex-1"
                >
                  <CheckCircle className="w-4 h-4 mr-1" />
                  ID Verify (Final)
                </Button>
                <Button
                  onClick={async () => {
                    const admin = await base44.auth.me();
                    approveBasicMutation.mutate({ userId: user.id, adminId: admin.id });
                  }}
                  disabled={approveBasicMutation.isPending}
                  size="sm"
                  className="bg-emerald-600 hover:bg-emerald-700 flex-1"
                >
                  Basic Verify
                </Button>
              </div>
              <Button
                onClick={() => rejectMutation.mutate({ userId: user.id, notes: 'Rejected by admin' })}
                disabled={rejectMutation.isPending}
                size="sm"
                variant="destructive"
                className="w-full"
              >
                <X className="w-4 h-4 mr-1" />
                Reject
              </Button>
            </div>
          )}
          
          {showActions && user.verification_status === 'approved' && (
            <Button
              onClick={() => revokeMutation.mutate(user.id)}
              disabled={revokeMutation.isPending}
              size="sm"
              variant="outline"
            >
              Revoke Verification
            </Button>
          )}
        </div>
      </div>
    </Card>
  );

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-slate-200 rounded w-48" />
          <div className="h-32 bg-slate-200 rounded" />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900 mb-2">Seller Verification</h1>
        <p className="text-slate-600">Review and approve seller verification requests</p>
      </div>

      {/* Search */}
      <div className="mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <Input
            placeholder="Search by name, email, or shop name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
              <Clock className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{pendingUsers.length}</p>
              <p className="text-sm text-slate-600">Pending Review</p>
            </div>
          </div>
        </Card>
        
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{idVerifiedUsers.length}</p>
              <p className="text-sm text-slate-600">ID Verified</p>
            </div>
          </div>
        </Card>
        
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
              <X className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{rejectedUsers.length}</p>
              <p className="text-sm text-slate-600">Rejected</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="pending">
        <TabsList>
          <TabsTrigger value="pending">
            Pending ({pendingUsers.length})
          </TabsTrigger>
          <TabsTrigger value="id_verified">
            🛡️ ID Verified ({idVerifiedUsers.length})
          </TabsTrigger>
          <TabsTrigger value="basic_verified">
            ✅ Basic ({basicVerifiedUsers.length})
          </TabsTrigger>
          <TabsTrigger value="all_verified">
            All Verified ({allVerifiedUsers.length})
          </TabsTrigger>
          <TabsTrigger value="rejected">
            Rejected ({rejectedUsers.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pending" className="space-y-4 mt-6">
          {filteredPending.length === 0 ? (
            <Card className="p-8 text-center">
              <Clock className="w-12 h-12 mx-auto mb-3 text-slate-300" />
              <p className="text-slate-600">No pending verification requests</p>
            </Card>
          ) : (
            filteredPending.map(user => <UserCard key={user.id} user={user} />)
          )}
        </TabsContent>

        <TabsContent value="id_verified" className="space-y-4 mt-6">
          {idVerifiedUsers.length === 0 ? (
            <Card className="p-8 text-center">
              <ShieldCheck className="w-12 h-12 mx-auto mb-3 text-slate-300" />
              <p className="text-slate-600">No ID verified sellers yet</p>
            </Card>
          ) : (
            idVerifiedUsers.map(user => <UserCard key={user.id} user={user} />)
          )}
        </TabsContent>

        <TabsContent value="basic_verified" className="space-y-4 mt-6">
          {basicVerifiedUsers.length === 0 ? (
            <Card className="p-8 text-center">
              <ShieldCheck className="w-12 h-12 mx-auto mb-3 text-slate-300" />
              <p className="text-slate-600">No basic verified sellers yet</p>
            </Card>
          ) : (
            basicVerifiedUsers.map(user => <UserCard key={user.id} user={user} />)
          )}
        </TabsContent>

        <TabsContent value="all_verified" className="space-y-4 mt-6">
          {allVerifiedUsers.length === 0 ? (
            <Card className="p-8 text-center">
              <ShieldCheck className="w-12 h-12 mx-auto mb-3 text-slate-300" />
              <p className="text-slate-600">No verified sellers yet</p>
            </Card>
          ) : (
            allVerifiedUsers.map(user => <UserCard key={user.id} user={user} />)
          )}
        </TabsContent>

        <TabsContent value="rejected" className="space-y-4 mt-6">
          {rejectedUsers.length === 0 ? (
            <Card className="p-8 text-center">
              <X className="w-12 h-12 mx-auto mb-3 text-slate-300" />
              <p className="text-slate-600">No rejected requests</p>
            </Card>
          ) : (
            rejectedUsers.map(user => <UserCard key={user.id} user={user} showActions={false} />)
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
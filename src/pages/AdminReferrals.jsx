import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Users, Search, TrendingUp, Award, CheckCircle, Clock, Gift } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

export default function AdminReferrals() {
  const [user, setUser] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const u = await base44.auth.me();
      if (u.role !== 'admin') {
        window.location.href = '/';
        return;
      }
      setUser(u);
    } catch (e) {
      base44.auth.redirectToLogin(window.location.href);
    }
  };

  const { data: allReferrals = [], isLoading } = useQuery({
    queryKey: ['admin-all-referrals'],
    queryFn: () => base44.entities.Referral.filter({}, '-created_date', 1000),
    enabled: !!user
  });

  const { data: allUsers = [] } = useQuery({
    queryKey: ['admin-all-users'],
    queryFn: () => base44.entities.User.list(),
    enabled: !!user
  });

  // Group referrals by referrer
  const referrerStats = allReferrals.reduce((acc, ref) => {
    if (!acc[ref.referrer_id]) {
      acc[ref.referrer_id] = {
        referrer_id: ref.referrer_id,
        referrer_name: ref.referrer_name,
        referrals: [],
        total: 0,
        completed: 0,
        rewarded: 0,
        pending: 0
      };
    }
    
    acc[ref.referrer_id].referrals.push(ref);
    acc[ref.referrer_id].total++;
    
    if (ref.status === 'completed') acc[ref.referrer_id].completed++;
    if (ref.status === 'rewarded') acc[ref.referrer_id].rewarded++;
    if (ref.status === 'pending') acc[ref.referrer_id].pending++;
    
    return acc;
  }, {});

  const referrerList = Object.values(referrerStats).sort((a, b) => b.total - a.total);

  // Calculate overall stats
  const totalReferrals = allReferrals.length;
  const totalCompleted = allReferrals.filter(r => r.status === 'completed' || r.status === 'rewarded').length;
  const totalRewarded = allReferrals.filter(r => r.status === 'rewarded').length;
  const activeReferrers = referrerList.length;

  // Filter by search
  const filteredReferrers = referrerList.filter(r =>
    r.referrer_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.referrer_id?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (!user || user.role !== 'admin') {
    return null;
  }

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <div className="animate-spin w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full mx-auto" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-800 mb-2">Referral Program Management</h1>
        <p className="text-slate-600">Track and manage all referrals across the platform</p>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600 mb-1">Total Referrals</p>
              <p className="text-3xl font-bold text-slate-800">{totalReferrals}</p>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
              <Users className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600 mb-1">Active Referrers</p>
              <p className="text-3xl font-bold text-slate-800">{activeReferrers}</p>
            </div>
            <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-emerald-600" />
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600 mb-1">Completed</p>
              <p className="text-3xl font-bold text-slate-800">{totalCompleted}</p>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
              <CheckCircle className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600 mb-1">Rewards Claimed</p>
              <p className="text-3xl font-bold text-slate-800">{totalRewarded}</p>
            </div>
            <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
              <Gift className="w-6 h-6 text-purple-600" />
            </div>
          </div>
        </Card>
      </div>

      {/* Search */}
      <Card className="p-4 mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
          <Input
            placeholder="Search by referrer name or ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </Card>

      {/* Referrers Table */}
      <Card className="p-6">
        <h3 className="text-lg font-bold text-slate-800 mb-4">Referrer Leaderboard</h3>
        
        {filteredReferrers.length > 0 ? (
          <div className="space-y-6">
            {filteredReferrers.map((referrer, index) => (
              <div key={referrer.referrer_id} className="border border-slate-200 rounded-xl p-4">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center">
                      <span className="font-bold text-emerald-600">#{index + 1}</span>
                    </div>
                    <div>
                      <p className="font-bold text-slate-800">{referrer.referrer_name}</p>
                      <p className="text-sm text-slate-500">{referrer.referrer_id}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-center">
                      <p className="text-2xl font-bold text-slate-800">{referrer.total}</p>
                      <p className="text-xs text-slate-500">Total</p>
                    </div>
                    <div className="text-center">
                      <p className="text-xl font-bold text-green-600">{referrer.completed}</p>
                      <p className="text-xs text-slate-500">Joined</p>
                    </div>
                    <div className="text-center">
                      <p className="text-xl font-bold text-purple-600">{referrer.rewarded}</p>
                      <p className="text-xs text-slate-500">Rewarded</p>
                    </div>
                    <div className="text-center">
                      <p className="text-xl font-bold text-yellow-600">{referrer.pending}</p>
                      <p className="text-xs text-slate-500">Pending</p>
                    </div>
                  </div>
                </div>

                {/* Referred Users List */}
                <div className="bg-slate-50 rounded-lg p-3">
                  <p className="text-sm font-semibold text-slate-700 mb-2">Referred Users:</p>
                  <div className="space-y-1">
                    {referrer.referrals.map(ref => (
                      <div key={ref.id} className="flex items-center justify-between text-sm">
                        <div>
                          <span className="font-medium text-slate-800">{ref.referred_user_name || 'New User'}</span>
                          <span className="text-slate-500 ml-2">{ref.referred_user_email}</span>
                        </div>
                        <Badge className={
                          ref.status === 'rewarded' ? 'bg-purple-100 text-purple-700' :
                          ref.status === 'completed' ? 'bg-green-100 text-green-700' :
                          'bg-yellow-100 text-yellow-700'
                        }>
                          {ref.status === 'rewarded' ? (
                            <><CheckCircle className="w-3 h-3 mr-1" /> Rewarded</>
                          ) : ref.status === 'completed' ? (
                            <><CheckCircle className="w-3 h-3 mr-1" /> Joined</>
                          ) : (
                            <><Clock className="w-3 h-3 mr-1" /> Pending</>
                          )}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <Users className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500">No referrers found</p>
          </div>
        )}
      </Card>
    </div>
  );
}
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { MapPin, AlertTriangle, Shield, Eye, Filter, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { formatDistanceToNow } from 'date-fns';

export default function AdminLocations() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUser, setSelectedUser] = useState('all');
  const [suspiciousOnly, setSuspiciousOnly] = useState(false);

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

  const { data: locations = [], isLoading } = useQuery({
    queryKey: ['user-locations'],
    queryFn: () => base44.entities.UserLocation.list('-created_date', 500),
    enabled: !!user
  });

  const { data: allUsers = [] } = useQuery({
    queryKey: ['all-users-for-filter'],
    queryFn: () => base44.entities.User.list(),
    enabled: !!user
  });

  const filteredLocations = locations.filter(loc => {
    if (searchTerm && !loc.user_email?.toLowerCase().includes(searchTerm.toLowerCase()) && 
        !loc.city?.toLowerCase().includes(searchTerm.toLowerCase())) {
      return false;
    }
    if (selectedUser !== 'all' && loc.user_id !== selectedUser) {
      return false;
    }
    if (suspiciousOnly && (loc.suspicious_score || 0) < 50) {
      return false;
    }
    return true;
  });

  // Group by user
  const locationsByUser = filteredLocations.reduce((acc, loc) => {
    if (!acc[loc.user_id]) {
      acc[loc.user_id] = [];
    }
    acc[loc.user_id].push(loc);
    return acc;
  }, {});

  if (!user) {
    return null;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">User Locations</h1>
          <p className="text-slate-600 mt-1">Track user locations for fraud detection</p>
        </div>
        <Badge variant="outline" className="text-lg">
          {filteredLocations.length} records
        </Badge>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="text-sm font-medium text-slate-700 mb-2 block">Search</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Email or city..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-slate-700 mb-2 block">User</label>
            <Select value={selectedUser} onValueChange={setSelectedUser}>
              <SelectTrigger>
                <SelectValue placeholder="All users" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Users</SelectItem>
                {allUsers.map(u => (
                  <SelectItem key={u.id} value={u.id}>
                    {u.full_name || u.email}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-sm font-medium text-slate-700 mb-2 block">Filter</label>
            <Button
              variant={suspiciousOnly ? 'default' : 'outline'}
              onClick={() => setSuspiciousOnly(!suspiciousOnly)}
              className="w-full"
            >
              <AlertTriangle className="w-4 h-4 mr-2" />
              Suspicious Only
            </Button>
          </div>

          <div>
            <label className="text-sm font-medium text-slate-700 mb-2 block">Actions</label>
            <Button
              variant="outline"
              onClick={() => {
                setSearchTerm('');
                setSelectedUser('all');
                setSuspiciousOnly(false);
              }}
              className="w-full"
            >
              Reset Filters
            </Button>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex items-center gap-2 mb-2">
            <MapPin className="w-4 h-4 text-emerald-500" />
            <p className="text-sm text-slate-500">Total Locations</p>
          </div>
          <p className="text-3xl font-bold text-slate-800">{locations.length}</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex items-center gap-2 mb-2">
            <Shield className="w-4 h-4 text-blue-500" />
            <p className="text-sm text-slate-500">Unique Users</p>
          </div>
          <p className="text-3xl font-bold text-slate-800">
            {Object.keys(locationsByUser).length}
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle className="w-4 h-4 text-orange-500" />
            <p className="text-sm text-slate-500">Suspicious</p>
          </div>
          <p className="text-3xl font-bold text-slate-800">
            {locations.filter(l => (l.suspicious_score || 0) >= 50).length}
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex items-center gap-2 mb-2">
            <MapPin className="w-4 h-4 text-red-500" />
            <p className="text-sm text-slate-500">Foreign Access</p>
          </div>
          <p className="text-3xl font-bold text-slate-800">
            {locations.filter(l => l.country_code !== 'CM' && l.country_code !== 'XX').length}
          </p>
        </div>
      </div>

      {/* Locations List */}
      <div className="space-y-6">
        {Object.entries(locationsByUser).map(([userId, userLocations]) => {
          const userInfo = allUsers.find(u => u.id === userId);
          const latestLocation = userLocations[0];
          const highestRisk = Math.max(...userLocations.map(l => l.suspicious_score || 0));

          return (
            <div key={userId} className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="bg-slate-50 px-6 py-4 border-b border-slate-200">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-slate-800">
                      {userInfo?.full_name || 'Unknown User'}
                    </h3>
                    <p className="text-sm text-slate-500">{latestLocation.user_email}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant={highestRisk >= 50 ? 'destructive' : 'outline'}>
                      Risk: {highestRisk}
                    </Badge>
                    <Badge variant="outline">
                      {userLocations.length} locations
                    </Badge>
                  </div>
                </div>
              </div>

              <div className="divide-y divide-slate-100">
                {userLocations.slice(0, 5).map((loc) => (
                  <div key={loc.id} className="px-6 py-4 hover:bg-slate-50">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <div className="flex items-center gap-2">
                            <MapPin className="w-4 h-4 text-slate-400" />
                            <span className="font-medium text-slate-800">
                              {loc.city}, {loc.region}, {loc.country}
                            </span>
                          </div>
                          {loc.country_code !== 'CM' && loc.country_code !== 'XX' && (
                            <Badge variant="destructive" className="text-xs">
                              Foreign
                            </Badge>
                          )}
                          {loc.is_vpn && (
                            <Badge variant="outline" className="text-xs">
                              VPN
                            </Badge>
                          )}
                          {loc.is_proxy && (
                            <Badge variant="outline" className="text-xs">
                              Proxy
                            </Badge>
                          )}
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm text-slate-600">
                          <div>
                            <span className="font-medium">IP:</span> {loc.ip_address}
                          </div>
                          <div>
                            <span className="font-medium">ISP:</span> {loc.isp}
                          </div>
                          <div>
                            <span className="font-medium">Action:</span> {loc.action_type || 'page_view'}
                          </div>
                          <div>
                            <span className="font-medium">Time:</span>{' '}
                            {formatDistanceToNow(new Date(loc.created_date), { addSuffix: true })}
                          </div>
                        </div>

                        {loc.suspicious_reasons && loc.suspicious_reasons.length > 0 && (
                          <div className="mt-2 p-2 bg-orange-50 rounded border border-orange-200">
                            <div className="flex items-start gap-2">
                              <AlertTriangle className="w-4 h-4 text-orange-600 mt-0.5" />
                              <div>
                                <p className="text-xs font-medium text-orange-800">Suspicious Activity</p>
                                <ul className="text-xs text-orange-700 mt-1 space-y-0.5">
                                  {loc.suspicious_reasons.map((reason, idx) => (
                                    <li key={idx}>• {reason}</li>
                                  ))}
                                </ul>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      {(loc.suspicious_score || 0) >= 50 && (
                        <Badge variant="destructive">
                          Risk: {loc.suspicious_score}
                        </Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {userLocations.length > 5 && (
                <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 text-center">
                  <button
                    onClick={() => setSelectedUser(userId)}
                    className="text-sm text-emerald-600 hover:text-emerald-700 font-medium"
                  >
                    View all {userLocations.length} locations for this user
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {filteredLocations.length === 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <MapPin className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-slate-800 mb-2">No locations found</h3>
          <p className="text-slate-600">
            {searchTerm || selectedUser !== 'all' || suspiciousOnly
              ? 'Try adjusting your filters'
              : 'Location tracking data will appear here'}
          </p>
        </div>
      )}
    </div>
  );
}
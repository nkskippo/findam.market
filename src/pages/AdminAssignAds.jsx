import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { createPageUrl } from '@/utils';
import { Shield, UserPlus, Loader2, ExternalLink, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card } from '@/components/ui/card';
import { toast } from 'sonner';

export default function AdminAssignAds() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [ads, setAds] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [assigning, setAssigning] = useState(null);

  useEffect(() => {
    checkAuth();
    loadData();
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

  const loadData = async () => {
    try {
      setLoading(true);
      
      // Load unassigned ads (posted by admin)
      const allAds = await base44.entities.Ad.filter({ 
        posted_by_admin: true,
        claimable: true
      });
      setAds(allAds);

      // Load users with shops
      const allUsers = await base44.entities.User.list();
      const sellers = allUsers.filter(u => 
        u.account_type === 'seller' || 
        u.account_type === 'service_provider' ||
        u.shop_enabled
      );
      setUsers(sellers);
    } catch (e) {
      console.error('Failed to load data:', e);
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleAssign = async (adId, userId) => {
    setAssigning(adId);
    try {
      const selectedUser = users.find(u => u.id === userId);
      if (!selectedUser) return;

      await base44.entities.Ad.update(adId, {
        seller_id: userId,
        seller_name: selectedUser.full_name,
        claimable: false,
        claimed_by: userId,
        claimed_at: new Date().toISOString()
      });

      toast.success(`Assigned to ${selectedUser.full_name}'s shop`);
      loadData(); // Reload
    } catch (e) {
      console.error('Failed to assign:', e);
      toast.error('Failed to assign ad');
    } finally {
      setAssigning(null);
    }
  };

  if (!user || loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <Loader2 className="w-8 h-8 animate-spin mx-auto text-emerald-600" />
      </div>
    );
  }

  const filteredAds = ads.filter(ad => 
    ad.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    ad.seller_name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center gap-3 mb-8">
        <div className="p-3 bg-purple-100 rounded-xl">
          <Shield className="w-6 h-6 text-purple-600" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Assign Ads to User Shops</h1>
          <p className="text-slate-600">Transfer admin-posted listings to registered sellers</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid md:grid-cols-3 gap-4 mb-8">
        <Card className="p-4">
          <div className="text-2xl font-bold text-slate-800">{ads.length}</div>
          <div className="text-sm text-slate-600">Unassigned Ads</div>
        </Card>
        <Card className="p-4">
          <div className="text-2xl font-bold text-slate-800">{users.length}</div>
          <div className="text-sm text-slate-600">Active Sellers</div>
        </Card>
        <Card className="p-4">
          <div className="text-2xl font-bold text-slate-800">{filteredAds.length}</div>
          <div className="text-sm text-slate-600">Filtered Results</div>
        </Card>
      </div>

      {/* Search */}
      <div className="mb-6">
        <Label>Search Ads</Label>
        <div className="relative mt-2">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by title or seller name..."
            className="pl-10"
          />
        </div>
      </div>

      {/* Ads List */}
      {filteredAds.length === 0 ? (
        <div className="text-center py-12 bg-slate-50 rounded-xl">
          <p className="text-slate-600">No unassigned ads found</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredAds.map((ad) => (
            <Card key={ad.id} className="p-6">
              <div className="flex flex-col md:flex-row gap-6">
                {/* Ad Preview */}
                <div className="flex-shrink-0">
                  {ad.media?.[0] ? (
                    <img
                      src={ad.media[0].url}
                      alt={ad.title}
                      className="w-32 h-32 object-cover rounded-lg"
                    />
                  ) : (
                    <div className="w-32 h-32 bg-slate-100 rounded-lg flex items-center justify-center">
                      <span className="text-slate-400">No image</span>
                    </div>
                  )}
                </div>

                {/* Ad Info */}
                <div className="flex-1">
                  <h3 className="font-semibold text-lg text-slate-800 mb-2">{ad.title}</h3>
                  <div className="space-y-1 text-sm text-slate-600 mb-4">
                    <p><strong>Seller Name:</strong> {ad.seller_name}</p>
                    <p><strong>WhatsApp:</strong> {ad.whatsapp}</p>
                    <p><strong>Location:</strong> {ad.city}{ad.quarter && `, ${ad.quarter}`}</p>
                    <p><strong>Posted:</strong> {new Date(ad.created_date).toLocaleDateString()}</p>
                  </div>

                  {/* Assign to User */}
                  <div className="flex flex-col sm:flex-row gap-3">
                    <div className="flex-1 max-w-md">
                      <Select
                        disabled={assigning === ad.id}
                        onValueChange={(userId) => handleAssign(ad.id, userId)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select user to assign" />
                        </SelectTrigger>
                        <SelectContent>
                          {users.map((u) => (
                            <SelectItem key={u.id} value={u.id}>
                              {u.full_name} ({u.email})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.open(createPageUrl('AdDetails') + `?id=${ad.id}`, '_blank')}
                    >
                      <ExternalLink className="w-4 h-4 mr-2" />
                      View Ad
                    </Button>
                  </div>

                  {assigning === ad.id && (
                    <div className="mt-3 flex items-center gap-2 text-sm text-emerald-600">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Assigning...
                    </div>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Bell, Send, Target, TrendingUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';

const cities = [
  'All', 'Douala', 'Yaoundé', 'Bamenda', 'Garoua', 'Maroua', 'Bafoussam',
  'Ngaoundéré', 'Bertoua', 'Limbe', 'Buea', 'Kribi', 'Edea'
];

const categories = [
  { id: 'all', label: 'All Categories' },
  { id: 'property', label: 'Property & Rentals' },
  { id: 'jobs', label: 'Jobs' },
  { id: 'services', label: 'Services' },
  { id: 'cosmetics', label: 'Cosmetics' }
];

export default function AdminPushNotifications() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState({ total: 0, enabled: 0 });
  
  const [notification, setNotification] = useState({
    title: '',
    body: '',
    url: '',
    city: 'All',
    category: 'all',
    targetAll: true
  });

  useEffect(() => {
    checkAuth();
    loadStats();
  }, []);

  const checkAuth = async () => {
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

  const loadStats = async () => {
    try {
      const users = await base44.entities.User.list();
      const enabled = users.filter(u => u.push_enabled && u.push_subscription).length;
      setStats({ total: users.length, enabled });
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  };

  const handleSend = async () => {
    if (!notification.title || !notification.body) {
      toast.error('Title and message are required');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        ...notification,
        city: notification.city === 'All' ? null : notification.city,
        category: notification.category === 'all' ? null : notification.category
      };

      const { data } = await base44.functions.invoke('sendPushNotification', payload);

      console.log('Push notification response:', data);

      if (data.sent === 0 && data.total === 0) {
        toast.warning('No users found with push notifications enabled');
      } else if (data.sent === 0) {
        toast.error(`Found ${data.total} users but failed to send to all`);
      } else {
        toast.success(`✅ Sent to ${data.sent} of ${data.total} users`);
      }
      
      // Reset form
      setNotification({
        title: '',
        body: '',
        url: '',
        city: 'All',
        category: 'all',
        targetAll: true
      });
    } catch (error) {
      toast.error(error.message || 'Failed to send notification');
      console.error('Push notification error:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <div className="animate-spin w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full mx-auto" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-800 mb-2">Send Push Notifications</h1>
        <p className="text-slate-600">Send targeted push notifications to your users</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 mb-8">
        <div className="bg-white rounded-2xl border border-slate-100 p-6">
          <div className="flex items-center gap-3 mb-2">
            <TrendingUp className="w-5 h-5 text-emerald-600" />
            <span className="text-sm text-slate-600">Total Users</span>
          </div>
          <p className="text-3xl font-bold text-slate-800">{stats.total}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-100 p-6">
          <div className="flex items-center gap-3 mb-2">
            <Bell className="w-5 h-5 text-emerald-600" />
            <span className="text-sm text-slate-600">Push Enabled</span>
          </div>
          <p className="text-3xl font-bold text-emerald-600">{stats.enabled}</p>
        </div>
      </div>

      {/* Form */}
      <div className="bg-white rounded-2xl border border-slate-100 p-6 space-y-6">
        <div>
          <Label>Notification Title</Label>
          <Input
            placeholder="e.g., New job in Bamenda"
            value={notification.title}
            onChange={(e) => setNotification(prev => ({ ...prev, title: e.target.value }))}
            className="mt-2"
          />
        </div>

        <div>
          <Label>Message</Label>
          <Textarea
            placeholder="e.g., House for rent in Nkwen Mile 4"
            value={notification.body}
            onChange={(e) => setNotification(prev => ({ ...prev, body: e.target.value }))}
            className="mt-2"
            rows={3}
          />
        </div>

        <div>
          <Label>Link URL (Optional)</Label>
          <Input
            placeholder="/AdDetails?id=123"
            value={notification.url}
            onChange={(e) => setNotification(prev => ({ ...prev, url: e.target.value }))}
            className="mt-2"
          />
        </div>

        <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50">
          <div>
            <Label>Send to All Users</Label>
            <p className="text-sm text-slate-500">Ignore targeting filters</p>
          </div>
          <Switch
            checked={notification.targetAll}
            onCheckedChange={(value) => setNotification(prev => ({ ...prev, targetAll: value }))}
          />
        </div>

        {!notification.targetAll && (
          <div className="grid grid-cols-2 gap-4 p-4 rounded-xl border border-slate-200">
            <div>
              <Label className="flex items-center gap-2">
                <Target className="w-4 h-4" />
                Target City
              </Label>
              <Select 
                value={notification.city} 
                onValueChange={(value) => setNotification(prev => ({ ...prev, city: value }))}
              >
                <SelectTrigger className="mt-2">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {cities.map(city => (
                    <SelectItem key={city} value={city}>{city}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="flex items-center gap-2">
                <Target className="w-4 h-4" />
                Target Category
              </Label>
              <Select 
                value={notification.category} 
                onValueChange={(value) => setNotification(prev => ({ ...prev, category: value }))}
              >
                <SelectTrigger className="mt-2">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {categories.map(cat => (
                    <SelectItem key={cat.id} value={cat.id}>{cat.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        )}

        <Button 
          onClick={handleSend} 
          disabled={loading}
          className="w-full bg-emerald-600 hover:bg-emerald-700 h-12"
        >
          <Send className="w-4 h-4 mr-2" />
          {loading ? 'Sending...' : 'Send Notification'}
        </Button>
      </div>
    </div>
  );
}
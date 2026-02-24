import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Bell, BellOff, MapPin, Briefcase, Home, Settings } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { usePushNotifications } from '@/components/notifications/PushNotificationManager';
import PushDiagnostics from '@/components/notifications/PushDiagnostics';

const cities = [
  'Douala', 'Yaoundé', 'Bamenda', 'Garoua', 'Maroua', 'Bafoussam',
  'Ngaoundéré', 'Bertoua', 'Limbe', 'Buea', 'Kribi', 'Edea', 'Kumba', 'Nkongsamba'
];

const categories = [
  { id: 'property', label: 'Property & Rentals', icon: Home },
  { id: 'jobs', label: 'Jobs', icon: Briefcase },
  { id: 'services', label: 'Services', icon: Settings },
  { id: 'cosmetics', label: 'Cosmetics', icon: Bell }
];

export default function NotificationSettings() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const { supported, permission, requestPermission, unsubscribe } = usePushNotifications();
  
  const [settings, setSettings] = useState({
    push_enabled: false,
    notification_city: '',
    notification_categories: [],
    notification_frequency: 'instant',
    daily_summary: false,
    notification_preferences: {
      email_notifications: true,
      push_notifications: true,
      new_messages: true,
      ad_updates: true,
      promotions: false
    }
  });

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const u = await base44.auth.me();
      setUser(u);
      setSettings({
        push_enabled: u.push_enabled || false,
        notification_city: u.notification_city || '',
        notification_categories: u.notification_categories || [],
        notification_frequency: u.notification_frequency || 'instant',
        daily_summary: u.daily_summary || false,
        notification_preferences: u.notification_preferences || {
          email_notifications: true,
          push_notifications: true,
          new_messages: true,
          ad_updates: true,
          promotions: false
        }
      });
    } catch (e) {
      base44.auth.redirectToLogin(window.location.href);
    }
  };

  const handleTogglePush = async (enabled) => {
    if (enabled) {
      const granted = await requestPermission();
      if (granted) {
        setSettings(prev => ({ ...prev, push_enabled: true }));
        await loadUser(); // Reload user to get updated push_subscription
      }
    } else {
      await unsubscribe();
      setSettings(prev => ({ ...prev, push_enabled: false }));
      await loadUser(); // Reload user to get updated state
    }
  };

  const handleToggleCategory = (categoryId) => {
    setSettings(prev => {
      const categories = prev.notification_categories || [];
      const updated = categories.includes(categoryId)
        ? categories.filter(c => c !== categoryId)
        : [...categories, categoryId];
      return { ...prev, notification_categories: updated };
    });
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      await base44.auth.updateMe(settings);
      toast.success('Notification settings saved!');
    } catch (error) {
      toast.error('Failed to save settings');
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <div className="animate-spin w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full mx-auto" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-800 mb-2">Notification Settings</h1>
        <p className="text-slate-600">Customize what notifications you receive</p>
      </div>

      <div className="space-y-6">
        {/* Push Notifications */}
        <div className="bg-white rounded-2xl border border-slate-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold text-slate-800 flex items-center gap-2">
                <Bell className="w-5 h-5 text-emerald-600" />
                Push Notifications
              </h3>
              <p className="text-sm text-slate-500 mt-1">
                {supported 
                  ? 'Get notified of new ads instantly'
                  : 'Not supported on this device (iOS Safari)'
                }
              </p>
            </div>
            <Switch
              checked={settings.push_enabled}
              onCheckedChange={handleTogglePush}
              disabled={!supported}
            />
          </div>

          {supported && permission === 'denied' && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-sm text-amber-800">
              Push notifications are blocked. Please enable them in your browser settings.
            </div>
          )}
        </div>

        {/* Location Preferences */}
        <div className="bg-white rounded-2xl border border-slate-100 p-6">
          <h3 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
            <MapPin className="w-5 h-5 text-emerald-600" />
            Your Location
          </h3>
          <Label className="text-sm text-slate-600 mb-2 block">
            Get notifications for ads in your city
          </Label>
          <Select 
            value={settings.notification_city} 
            onValueChange={(value) => setSettings(prev => ({ ...prev, notification_city: value }))}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select your city" />
            </SelectTrigger>
            <SelectContent>
              {cities.map(city => (
                <SelectItem key={city} value={city}>{city}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Category Preferences */}
        <div className="bg-white rounded-2xl border border-slate-100 p-6">
          <h3 className="font-semibold text-slate-800 mb-4">Categories of Interest</h3>
          <p className="text-sm text-slate-600 mb-4">Select what you want to be notified about</p>
          <div className="space-y-3">
            {categories.map(cat => (
              <div key={cat.id} className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50">
                <div className="flex items-center gap-3">
                  <cat.icon className="w-5 h-5 text-emerald-600" />
                  <Label className="cursor-pointer">{cat.label}</Label>
                </div>
                <Switch
                  checked={settings.notification_categories?.includes(cat.id)}
                  onCheckedChange={() => handleToggleCategory(cat.id)}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Notification Types */}
        <div className="bg-white rounded-2xl border border-slate-100 p-6">
          <h3 className="font-semibold text-slate-800 mb-4">Notification Types</h3>
          <p className="text-sm text-slate-600 mb-4">Choose what you want to be notified about</p>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50">
              <div>
                <Label className="font-medium">New Messages</Label>
                <p className="text-sm text-slate-500">Get notified when you receive a message</p>
              </div>
              <Switch
                checked={settings.notification_preferences?.new_messages}
                onCheckedChange={(value) => setSettings(prev => ({
                  ...prev,
                  notification_preferences: { ...prev.notification_preferences, new_messages: value }
                }))}
              />
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50">
              <div>
                <Label className="font-medium">Ad Updates</Label>
                <p className="text-sm text-slate-500">Status changes, expirations, and matches</p>
              </div>
              <Switch
                checked={settings.notification_preferences?.ad_updates}
                onCheckedChange={(value) => setSettings(prev => ({
                  ...prev,
                  notification_preferences: { ...prev.notification_preferences, ad_updates: value }
                }))}
              />
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50">
              <div>
                <Label className="font-medium">Report Updates</Label>
                <p className="text-sm text-slate-500">Get notified when admins respond to your reports</p>
              </div>
              <Switch
                checked={settings.notification_preferences?.report_updates !== false}
                onCheckedChange={(value) => setSettings(prev => ({
                  ...prev,
                  notification_preferences: { ...prev.notification_preferences, report_updates: value }
                }))}
              />
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50">
              <div>
                <Label className="font-medium">Saved Search Alerts</Label>
                <p className="text-sm text-slate-500">New listings matching your saved searches</p>
              </div>
              <Switch
                checked={settings.notification_preferences?.saved_search_alerts !== false}
                onCheckedChange={(value) => setSettings(prev => ({
                  ...prev,
                  notification_preferences: { ...prev.notification_preferences, saved_search_alerts: value }
                }))}
              />
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50">
              <div>
                <Label className="font-medium">Followed Sellers</Label>
                <p className="text-sm text-slate-500">New listings from sellers you follow</p>
              </div>
              <Switch
                checked={settings.notification_preferences?.followed_sellers !== false}
                onCheckedChange={(value) => setSettings(prev => ({
                  ...prev,
                  notification_preferences: { ...prev.notification_preferences, followed_sellers: value }
                }))}
              />
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50">
              <div>
                <Label className="font-medium">Promotions</Label>
                <p className="text-sm text-slate-500">Special offers and platform updates</p>
              </div>
              <Switch
                checked={settings.notification_preferences?.promotions}
                onCheckedChange={(value) => setSettings(prev => ({
                  ...prev,
                  notification_preferences: { ...prev.notification_preferences, promotions: value }
                }))}
              />
            </div>
          </div>
        </div>

        {/* Frequency Control */}
        <div className="bg-white rounded-2xl border border-slate-100 p-6">
          <h3 className="font-semibold text-slate-800 mb-4">Notification Frequency</h3>
          <Select 
            value={settings.notification_frequency} 
            onValueChange={(value) => setSettings(prev => ({ ...prev, notification_frequency: value }))}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="instant">Instant (as they happen)</SelectItem>
              <SelectItem value="hourly">Hourly digest</SelectItem>
              <SelectItem value="daily">Daily summary</SelectItem>
            </SelectContent>
          </Select>

          <div className="flex items-center justify-between mt-4 p-3 rounded-xl bg-slate-50">
            <div>
              <Label>Daily Summary Email</Label>
              <p className="text-sm text-slate-500">Get a daily email with new ads</p>
            </div>
            <Switch
              checked={settings.daily_summary}
              onCheckedChange={(value) => setSettings(prev => ({ ...prev, daily_summary: value }))}
            />
          </div>
        </div>

        {/* Save Button */}
        <Button 
          onClick={handleSave} 
          disabled={loading}
          className="w-full bg-emerald-600 hover:bg-emerald-700 h-12"
        >
          {loading ? 'Saving...' : 'Save Preferences'}
        </Button>

        {/* Admin Diagnostics */}
        {user?.role === 'admin' && (
          <PushDiagnostics />
        )}
      </div>
    </div>
  );
}
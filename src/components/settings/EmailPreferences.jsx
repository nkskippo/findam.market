import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Mail, Check, Bell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

export default function EmailPreferences({ user, onUpdate }) {
  const [emailPrefs, setEmailPrefs] = useState({
    weekly_digest: user.email_preferences?.weekly_digest ?? true,
    new_matches: user.email_preferences?.new_matches ?? true,
    promotional: user.email_preferences?.promotional ?? false
  });

  const [notificationPrefs, setNotificationPrefs] = useState({
    notification_new_properties: user.notification_new_properties ?? true,
    notification_new_jobs: user.notification_new_jobs ?? true,
    notification_price_drops: user.notification_price_drops ?? true,
    notification_new_services: user.notification_new_services ?? false,
    notification_messages: user.notification_messages ?? true
  });

  const updateMutation = useMutation({
    mutationFn: () => base44.auth.updateMe({ 
      email_preferences: emailPrefs,
      ...notificationPrefs
    }),
    onSuccess: () => {
      toast.success('Preferences updated');
      if (onUpdate) onUpdate();
    }
  });

  const handleEmailToggle = (key) => {
    setEmailPrefs(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleNotificationToggle = (key) => {
    setNotificationPrefs(prev => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-6">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 bg-emerald-100 rounded-lg">
          <Mail className="w-5 h-5 text-emerald-600" />
        </div>
        <div>
          <h3 className="font-semibold text-slate-800">Email Preferences</h3>
          <p className="text-sm text-slate-500">Manage your email notifications</p>
        </div>
      </div>

      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <Label htmlFor="weekly_digest" className="font-medium text-slate-700">
              Weekly Digest
            </Label>
            <p className="text-sm text-slate-500 mt-1">
              Get a weekly summary of new ads, featured listings, and trending items
            </p>
          </div>
          <Switch
            id="weekly_digest"
            checked={emailPrefs.weekly_digest}
            onCheckedChange={() => handleEmailToggle('weekly_digest')}
          />
        </div>

        <div className="flex items-center justify-between">
          <div className="flex-1">
            <Label htmlFor="new_matches" className="font-medium text-slate-700">
              Saved Search Alerts
            </Label>
            <p className="text-sm text-slate-500 mt-1">
              Get notified when new ads match your saved searches
            </p>
          </div>
          <Switch
            id="new_matches"
            checked={emailPrefs.new_matches}
            onCheckedChange={() => handleEmailToggle('new_matches')}
          />
        </div>

        <div className="flex items-center justify-between">
          <div className="flex-1">
            <Label htmlFor="promotional" className="font-medium text-slate-700">
              Promotional Emails
            </Label>
            <p className="text-sm text-slate-500 mt-1">
              Receive special offers, deals, and platform updates
            </p>
          </div>
          <Switch
            id="promotional"
            checked={emailPrefs.promotional}
            onCheckedChange={() => handleEmailToggle('promotional')}
          />
        </div>
      </div>

      <div className="border-t pt-6 mt-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 bg-emerald-100 rounded-lg">
            <Bell className="w-5 h-5 text-emerald-600" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-800">Push Notifications</h3>
            <p className="text-sm text-slate-500">Get instant alerts for new listings in {user.city || 'your area'}</p>
          </div>
        </div>

        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <Label htmlFor="notification_new_properties" className="font-medium text-slate-700">
                🏠 New Properties
              </Label>
              <p className="text-sm text-slate-500 mt-1">
                Alert me when new properties are listed in {user.city || 'my city'}
              </p>
            </div>
            <Switch
              id="notification_new_properties"
              checked={notificationPrefs.notification_new_properties}
              onCheckedChange={() => handleNotificationToggle('notification_new_properties')}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="flex-1">
              <Label htmlFor="notification_new_jobs" className="font-medium text-slate-700">
                💼 New Jobs
              </Label>
              <p className="text-sm text-slate-500 mt-1">
                Alert me about new job opportunities in {user.city || 'my city'}
              </p>
            </div>
            <Switch
              id="notification_new_jobs"
              checked={notificationPrefs.notification_new_jobs}
              onCheckedChange={() => handleNotificationToggle('notification_new_jobs')}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="flex-1">
              <Label htmlFor="notification_price_drops" className="font-medium text-slate-700">
                💰 Price Drops
              </Label>
              <p className="text-sm text-slate-500 mt-1">
                Alert me when saved ads have price reductions
              </p>
            </div>
            <Switch
              id="notification_price_drops"
              checked={notificationPrefs.notification_price_drops}
              onCheckedChange={() => handleNotificationToggle('notification_price_drops')}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="flex-1">
              <Label htmlFor="notification_new_services" className="font-medium text-slate-700">
                🧑‍🔧 New Services
              </Label>
              <p className="text-sm text-slate-500 mt-1">
                Alert me about new services in {user.city || 'my city'}
              </p>
            </div>
            <Switch
              id="notification_new_services"
              checked={notificationPrefs.notification_new_services}
              onCheckedChange={() => handleNotificationToggle('notification_new_services')}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="flex-1">
              <Label htmlFor="notification_messages" className="font-medium text-slate-700">
                💬 Messages
              </Label>
              <p className="text-sm text-slate-500 mt-1">
                Alert me when I receive new messages
              </p>
            </div>
            <Switch
              id="notification_messages"
              checked={notificationPrefs.notification_messages}
              onCheckedChange={() => handleNotificationToggle('notification_messages')}
            />
          </div>
        </div>
      </div>

      <Button
        onClick={() => updateMutation.mutate()}
        disabled={updateMutation.isPending}
        className="w-full mt-6 bg-emerald-600 hover:bg-emerald-700"
      >
        {updateMutation.isPending ? (
          'Saving...'
        ) : (
          <>
            <Check className="w-4 h-4 mr-2" />
            Save Preferences
          </>
        )}
      </Button>
    </div>
  );
}
import React, { useState, useEffect } from 'react';
import { Bell, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { usePushNotifications } from '@/components/notifications/PushNotificationManager';

export default function NotificationPermission() {
  const [showPrompt, setShowPrompt] = useState(false);
  const { requestPermission: subscribeToPush } = usePushNotifications();

  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      const dismissed = localStorage.getItem('notification_prompt_dismissed');
      if (!dismissed) {
        setTimeout(() => setShowPrompt(true), 3000);
      }
    }
  }, []);

  const requestPermission = async () => {
    try {
      const success = await subscribeToPush();
      if (success) {
        toast.success('Notifications enabled! You\'ll receive alerts for new activity.');
        setShowPrompt(false);
      } else {
        toast.error('Notifications blocked. You can enable them in your browser settings.');
        setShowPrompt(false);
      }
    } catch (error) {
      console.error('Notification setup error:', error);
      toast.error('Failed to enable notifications');
    }
  };

  const dismissPrompt = () => {
    localStorage.setItem('notification_prompt_dismissed', 'true');
    setShowPrompt(false);
  };

  if (!showPrompt || !('Notification' in window)) return null;

  return (
    <div className="fixed bottom-4 right-4 max-w-sm bg-white rounded-2xl shadow-2xl border border-slate-200 p-4 z-50 animate-in slide-in-from-bottom-4">
      <button
        onClick={dismissPrompt}
        className="absolute top-2 right-2 text-slate-400 hover:text-slate-600"
      >
        <X className="w-4 h-4" />
      </button>
      <div className="flex gap-3">
        <div className="p-2 bg-emerald-100 rounded-xl h-fit">
          <Bell className="w-5 h-5 text-emerald-600" />
        </div>
        <div className="flex-1">
          <h4 className="font-semibold text-slate-800 mb-1">
            Stay Updated!
          </h4>
          <p className="text-sm text-slate-600 mb-3">
            Get instant notifications about new reviews, matches for your saved searches, and more.
          </p>
          <div className="flex gap-2">
            <Button
              onClick={requestPermission}
              size="sm"
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              Enable Notifications
            </Button>
            <Button
              onClick={dismissPrompt}
              size="sm"
              variant="ghost"
            >
              Not now
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
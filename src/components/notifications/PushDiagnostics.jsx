import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { CheckCircle, XCircle, Loader2, Bell } from 'lucide-react';
import { toast } from 'sonner';

export default function PushDiagnostics() {
  const [checking, setChecking] = useState(false);
  const [results, setResults] = useState(null);

  const runDiagnostics = async () => {
    setChecking(true);
    const checks = {};

    try {
      // 1. Check browser support
      checks.browserSupport = 'serviceWorker' in navigator && 'PushManager' in window;

      // 2. Check HTTPS
      checks.https = window.location.protocol === 'https:';

      // 3. Check notification permission
      checks.permission = Notification.permission;

      // 4. Check service worker registration
      try {
        const registration = await navigator.serviceWorker.getRegistration();
        checks.serviceWorkerRegistered = !!registration;
      } catch {
        checks.serviceWorkerRegistered = false;
      }

      // 5. Check push subscription
      try {
        const registration = await navigator.serviceWorker.ready;
        const subscription = await registration.pushManager.getSubscription();
        checks.pushSubscribed = !!subscription;
        checks.subscriptionDetails = subscription ? {
          endpoint: subscription.endpoint.substring(0, 50) + '...',
          expirationTime: subscription.expirationTime
        } : null;
      } catch {
        checks.pushSubscribed = false;
      }

      // 6. Check VAPID key
      try {
        const { data } = await base44.functions.invoke('getVapidPublicKey');
        checks.vapidKey = !!data?.publicKey;
      } catch {
        checks.vapidKey = false;
      }

      // 7. Check user settings
      try {
        const user = await base44.auth.me();
        checks.userPushEnabled = user?.push_enabled || false;
        checks.userHasSubscription = !!user?.push_subscription;
      } catch {
        checks.userPushEnabled = false;
        checks.userHasSubscription = false;
      }

      setResults(checks);
    } catch (error) {
      toast.error('Diagnostics failed: ' + error.message);
    } finally {
      setChecking(false);
    }
  };

  const StatusIcon = ({ status }) => {
    if (status === true) return <CheckCircle className="w-5 h-5 text-green-600" />;
    if (status === false) return <XCircle className="w-5 h-5 text-red-600" />;
    return <div className="w-5 h-5 bg-slate-200 rounded-full" />;
  };

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold text-slate-800">Push Notification Diagnostics</h3>
          <p className="text-sm text-slate-600">Check if push notifications are working</p>
        </div>
        <Button onClick={runDiagnostics} disabled={checking}>
          {checking ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Bell className="w-4 h-4 mr-2" />}
          Run Check
        </Button>
      </div>

      {results && (
        <div className="space-y-3">
          <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
            <span className="text-sm font-medium">Browser Support</span>
            <StatusIcon status={results.browserSupport} />
          </div>
          
          <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
            <span className="text-sm font-medium">HTTPS Enabled</span>
            <StatusIcon status={results.https} />
          </div>
          
          <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
            <span className="text-sm font-medium">Notification Permission</span>
            <span className={`text-sm px-2 py-1 rounded ${
              results.permission === 'granted' ? 'bg-green-100 text-green-700' :
              results.permission === 'denied' ? 'bg-red-100 text-red-700' :
              'bg-amber-100 text-amber-700'
            }`}>
              {results.permission}
            </span>
          </div>
          
          <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
            <span className="text-sm font-medium">Service Worker Registered</span>
            <StatusIcon status={results.serviceWorkerRegistered} />
          </div>
          
          <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
            <span className="text-sm font-medium">Push Subscription Active</span>
            <StatusIcon status={results.pushSubscribed} />
          </div>
          
          <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
            <span className="text-sm font-medium">VAPID Key Configured</span>
            <StatusIcon status={results.vapidKey} />
          </div>
          
          <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
            <span className="text-sm font-medium">User Push Enabled</span>
            <StatusIcon status={results.userPushEnabled} />
          </div>
          
          <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
            <span className="text-sm font-medium">User Has Subscription</span>
            <StatusIcon status={results.userHasSubscription} />
          </div>

          {results.subscriptionDetails && (
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-xs text-slate-600 mb-1">Subscription Endpoint:</p>
              <p className="text-xs font-mono text-slate-800 break-all">{results.subscriptionDetails.endpoint}</p>
              {results.subscriptionDetails.expirationTime && (
                <p className="text-xs text-slate-600 mt-2">
                  Expires: {new Date(results.subscriptionDetails.expirationTime).toLocaleString()}
                </p>
              )}
            </div>
          )}

          {/* Recommendations */}
          <div className="mt-4 p-4 bg-amber-50 border border-amber-200 rounded-lg">
            <h4 className="font-semibold text-sm text-amber-900 mb-2">Recommendations:</h4>
            <ul className="text-xs text-amber-800 space-y-1">
              {!results.browserSupport && <li>• Your browser doesn't support push notifications</li>}
              {!results.https && <li>• HTTPS is required for push notifications</li>}
              {results.permission !== 'granted' && <li>• Grant notification permission in browser settings</li>}
              {!results.serviceWorkerRegistered && <li>• Service worker failed to register</li>}
              {!results.pushSubscribed && results.permission === 'granted' && <li>• Re-enable notifications in settings</li>}
              {!results.vapidKey && <li>• VAPID key missing - contact admin</li>}
              {results.permission === 'granted' && !results.userPushEnabled && <li>• Enable push notifications in your profile settings</li>}
            </ul>
          </div>
        </div>
      )}
    </Card>
  );
}
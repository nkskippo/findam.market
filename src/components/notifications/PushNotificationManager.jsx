import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { toast } from 'sonner';

export function usePushNotifications() {
  const [supported, setSupported] = useState(false);
  const [permission, setPermission] = useState('default');
  const [vapidKey, setVapidKey] = useState('');

  useEffect(() => {
    if ('serviceWorker' in navigator && 'PushManager' in window) {
      setSupported(true);
      setPermission(Notification.permission);
    }
    
    // Fetch VAPID public key
    fetchVapidKey();
  }, []);

  const fetchVapidKey = async () => {
    try {
      const { data } = await base44.functions.invoke('getVapidPublicKey');
      setVapidKey(data.publicKey);
    } catch (error) {
      console.error('Failed to fetch VAPID key:', error);
    }
  };

  const requestPermission = async () => {
    if (!supported) {
      toast.error('Push notifications not supported on this device');
      return false;
    }

    if (!vapidKey) {
      toast.error('Push notifications not configured. Please contact admin.');
      console.error('VAPID public key not available');
      return false;
    }

    try {
      const permission = await Notification.requestPermission();
      setPermission(permission);

      if (permission === 'granted') {
        await subscribeToPush();
        return true;
      }
      return false;
    } catch (error) {
      console.error('Permission request failed:', error);
      return false;
    }
  };

  const subscribeToPush = async () => {
    try {
      const registration = await navigator.serviceWorker.ready;
      
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidKey)
      });

      // Save subscription to backend
      const user = await base44.auth.me();
      await base44.auth.updateMe({
        push_subscription: JSON.stringify(subscription),
        push_enabled: true
      });

      toast.success('Push notifications enabled!');
      return subscription;
    } catch (error) {
      console.error('Subscription failed:', error);
      toast.error('Failed to enable push notifications');
      return null;
    }
  };

  const unsubscribe = async () => {
    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      
      if (subscription) {
        await subscription.unsubscribe();
      }

      await base44.auth.updateMe({
        push_subscription: null,
        push_enabled: false
      });

      toast.success('Push notifications disabled');
    } catch (error) {
      console.error('Unsubscribe failed:', error);
    }
  };

  return {
    supported,
    permission,
    requestPermission,
    unsubscribe
  };
}

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding)
    .replace(/\-/g, '+')
    .replace(/_/g, '/');

  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}
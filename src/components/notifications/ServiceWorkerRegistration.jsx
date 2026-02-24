import { useEffect } from 'react';

export default function ServiceWorkerRegistration() {
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      registerServiceWorker();
    }
  }, []);

  const registerServiceWorker = async () => {
    try {
      // Create inline service worker with proper scope
      const swCode = `
        console.log('Service Worker loaded');
        
        self.addEventListener('push', function(event) {
          console.log('Push event received:', event);
          if (!event.data) {
            console.warn('Push event has no data');
            return;
          }
          
          try {
            const data = event.data.json();
            console.log('Push data:', data);
            
            const options = {
              body: data.body,
              icon: data.icon || '/icon-192.png',
              badge: data.badge || '/icon-192.png',
              data: { url: data.url || '/' },
              vibrate: [200, 100, 200],
              tag: data.tag || 'notification',
              requireInteraction: false,
              silent: false
            };
            
            // Update app badge count
            if (self.registration.setAppBadge && data.badgeCount) {
              self.registration.setAppBadge(data.badgeCount).catch(err => console.log('Badge error:', err));
            }
            
            event.waitUntil(
              self.registration.showNotification(data.title, options)
                .then(() => console.log('Notification shown'))
                .catch(err => console.error('Show notification error:', err))
            );
          } catch (err) {
            console.error('Push event error:', err);
          }
        });
        
        self.addEventListener('notificationclick', function(event) {
          console.log('Notification clicked:', event.notification);
          event.notification.close();
          const url = event.notification.data?.url || '/';
          
          event.waitUntil(
            clients.matchAll({ type: 'window', includeUncontrolled: true }).then(clientList => {
              // Check if app is already open
              for (let i = 0; i < clientList.length; i++) {
                const client = clientList[i];
                if (client.url.includes(url) && 'focus' in client) {
                  return client.focus();
                }
              }
              // Open new window if not already open
              if (clients.openWindow) {
                return clients.openWindow(url);
              }
            })
          );
        });
        
        self.addEventListener('install', (event) => {
          console.log('Service Worker installing...');
          self.skipWaiting();
        });
        
        self.addEventListener('activate', (event) => {
          console.log('Service Worker activating...');
          event.waitUntil(clients.claim());
        });
        
        self.addEventListener('message', (event) => {
          console.log('SW received message:', event.data);
        });
      `;

      // Use Blob URL for service worker
      const blob = new Blob([swCode], { type: 'application/javascript' });
      const swUrl = URL.createObjectURL(blob);
      
      const registration = await navigator.serviceWorker.register(swUrl, {
        scope: '/'
      });
      
      console.log('✅ Service Worker registered', registration.scope);
      
      // Wait for service worker to be ready
      await navigator.serviceWorker.ready;
      console.log('✅ Service Worker ready');
      
      return registration;
    } catch (error) {
      console.error('❌ Service Worker registration failed:', error);
      throw error;
    }
  };

  return null;
}
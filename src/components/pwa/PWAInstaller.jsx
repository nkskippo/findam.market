import React, { useState, useEffect } from 'react';
import { Download, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function PWAInstaller() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      
      const dismissed = localStorage.getItem('pwa_prompt_dismissed');
      const installTime = localStorage.getItem('pwa_install_time');
      
      // Don't show again if dismissed in last 7 days
      if (dismissed && Date.now() - parseInt(dismissed) < 7 * 24 * 60 * 60 * 1000) {
        return;
      }
      
      // Show after user views 3+ ads (more engaged)
      const adsViewed = parseInt(localStorage.getItem('ads_viewed_count') || '0');
      if (adsViewed >= 3 && !installTime) {
        setTimeout(() => setShowPrompt(true), 2000);
      }
    };

    // Check if iOS
    const iOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
    setIsIOS(iOS);
    
    // Show iOS prompt if on iOS and not already installed
    if (iOS && !window.navigator.standalone) {
      const dismissed = localStorage.getItem('pwa_prompt_dismissed');
      
      // Don't show again if dismissed in last 7 days
      if (dismissed && Date.now() - parseInt(dismissed) < 7 * 24 * 60 * 60 * 1000) {
        return;
      }
      
      // Show after user views 3+ ads
      const adsViewed = parseInt(localStorage.getItem('ads_viewed_count') || '0');
      if (adsViewed >= 3) {
        setTimeout(() => setShowPrompt(true), 2000);
      }
    }

    // Custom event to show install prompt
    const showInstallHandler = () => {
      localStorage.removeItem('pwa_prompt_dismissed');
      setShowPrompt(true);
    };

    window.addEventListener('beforeinstallprompt', handler);
    window.addEventListener('show-pwa-install', showInstallHandler);
    return () => {
      window.removeEventListener('beforeinstallprompt', handler);
      window.removeEventListener('show-pwa-install', showInstallHandler);
    };
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) {
      // If no deferred prompt, show instructions
      alert('To install:\n\nChrome/Edge: Click the install icon in the address bar\niOS Safari: Tap Share → Add to Home Screen');
      return;
    }

    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    
    if (outcome === 'accepted') {
      setShowPrompt(false);
    }
    setDeferredPrompt(null);
  };

  const dismissPrompt = () => {
    localStorage.setItem('pwa_prompt_dismissed', Date.now().toString());
    setShowPrompt(false);
  };

  if (!showPrompt) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 md:left-auto md:right-4 md:max-w-md bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-2xl shadow-2xl p-5 z-50 animate-in slide-in-from-bottom-4">
      <button
        onClick={dismissPrompt}
        className="absolute top-3 right-3 text-white/80 hover:text-white"
      >
        <X className="w-5 h-5" />
      </button>
      <div className="flex gap-4">
        <div className="p-3 bg-white/20 backdrop-blur-sm rounded-xl h-fit">
          <Download className="w-7 h-7 text-white" />
        </div>
        <div className="flex-1 pr-4">
          <h4 className="font-bold text-white text-lg mb-2">
            📱 Install FindAm App
          </h4>
          {isIOS ? (
            <>
              <p className="text-white/95 text-sm mb-3 leading-relaxed">
                Tap the Share button <span className="font-bold">⎋</span> below, then tap "Add to Home Screen"
              </p>
              <Button
                onClick={dismissPrompt}
                className="bg-white text-emerald-600 hover:bg-white/90 font-semibold"
              >
                Got it!
              </Button>
            </>
          ) : (
            <>
              <p className="text-white/95 text-sm mb-4 leading-relaxed">
                Get the full experience! Faster browsing, push notifications, and works offline.
              </p>
              <div className="flex gap-2">
                <Button
                  onClick={handleInstall}
                  className="bg-white text-emerald-600 hover:bg-white/90 font-semibold shadow-lg"
                >
                  Install Now
                </Button>
                <Button
                  onClick={dismissPrompt}
                  variant="ghost"
                  className="text-white hover:bg-white/20"
                >
                  Later
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
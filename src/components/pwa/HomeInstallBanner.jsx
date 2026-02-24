import React, { useState, useEffect } from 'react';
import { X, Download, Share } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { motion, AnimatePresence } from 'framer-motion';

export default function HomeInstallBanner() {
  const [showBanner, setShowBanner] = useState(false);
  const [showIOSModal, setShowIOSModal] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState(null);

  useEffect(() => {
    // Check if should show banner
    if (!shouldShowBanner()) {
      return;
    }

    // Listen for beforeinstallprompt (Android/Chrome)
    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowBanner(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    // For iOS, check if standalone mode is not active
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches;
    
    if (isIOS && !isStandalone) {
      setShowBanner(true);
    }

    // Force show banner on mobile for testing (remove this after testing)
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    if (isMobile) {
      // Show after 2 seconds to ensure page is loaded
      setTimeout(() => setShowBanner(true), 2000);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const shouldShowBanner = () => {
    // Don't show on desktop
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    if (!isMobile) return false;

    // Don't show if already installed
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || 
                        window.navigator.standalone === true;
    if (isStandalone) return false;

    // Check frequency control
    const dismissedAt = localStorage.getItem('pwa_install_dismissed');
    if (dismissedAt) {
      const daysSinceDismissed = (Date.now() - parseInt(dismissedAt)) / (1000 * 60 * 60 * 24);
      if (daysSinceDismissed < 7) return false;
    }

    return true;
  };

  const handleInstallClick = async () => {
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;

    if (isIOS) {
      // Show iOS instructions modal
      setShowIOSModal(true);
      setShowBanner(false);
    } else if (deferredPrompt) {
      // Android/Chrome - trigger native prompt
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      
      if (outcome === 'accepted') {
        console.log('PWA installed');
      }
      
      setDeferredPrompt(null);
      setShowBanner(false);
    }
  };

  const handleNotNow = () => {
    localStorage.setItem('pwa_install_dismissed', Date.now().toString());
    setShowBanner(false);
  };

  const handleIOSModalClose = () => {
    localStorage.setItem('pwa_install_dismissed', Date.now().toString());
    setShowIOSModal(false);
  };

  if (!showBanner) return null;

  return (
    <>
      <AnimatePresence>
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          transition={{ type: 'spring', damping: 25 }}
          className="fixed bottom-20 md:bottom-4 left-4 right-4 z-40 max-w-md mx-auto"
        >
          <div className="bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-2xl shadow-2xl p-4 border border-emerald-500">
            <button
              onClick={handleNotNow}
              className="absolute top-2 right-2 text-white/80 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            
            <div className="flex items-start gap-3 pr-6">
              <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center flex-shrink-0">
                <img 
                  src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/6970bc1cfdbc927d34067d6a/b12caae4e_WhatsAppImage2026-02-14at170445.jpeg" 
                  alt="FindAm" 
                  className="w-10 h-10 rounded-lg"
                />
              </div>
              
              <div className="flex-1">
                <p className="text-white font-medium text-sm mb-3">
                  Install FindAm on your Home Screen for faster access and notifications.
                </p>
                
                <div className="flex gap-2">
                  <Button
                    onClick={handleInstallClick}
                    size="sm"
                    className="bg-white text-emerald-600 hover:bg-emerald-50 font-semibold"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Install Now
                  </Button>
                  <Button
                    onClick={handleNotNow}
                    size="sm"
                    variant="ghost"
                    className="text-white hover:bg-emerald-600"
                  >
                    Not Now
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* iOS Install Instructions Modal */}
      <Dialog open={showIOSModal} onOpenChange={handleIOSModalClose}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <img 
                src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/6970bc1cfdbc927d34067d6a/b12caae4e_WhatsAppImage2026-02-14at170445.jpeg" 
                alt="FindAm" 
                className="w-8 h-8 rounded-lg"
              />
              Install FindAm
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            <p className="text-slate-600 text-sm">
              To install FindAm on your iPhone:
            </p>
            
            <ol className="space-y-3 text-sm">
              <li className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0 font-semibold text-emerald-600">
                  1
                </div>
                <div className="flex-1">
                  <p className="font-medium text-slate-900 mb-1">Tap the Share button</p>
                  <div className="flex items-center gap-2 p-2 bg-slate-100 rounded-lg w-fit">
                    <Share className="w-5 h-5 text-blue-600" />
                    <span className="text-xs text-slate-600">(at the bottom of Safari)</span>
                  </div>
                </div>
              </li>
              
              <li className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0 font-semibold text-emerald-600">
                  2
                </div>
                <div className="flex-1">
                  <p className="font-medium text-slate-900 mb-1">Select "Add to Home Screen"</p>
                  <p className="text-xs text-slate-500">Scroll down if needed</p>
                </div>
              </li>
              
              <li className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0 font-semibold text-emerald-600">
                  3
                </div>
                <div className="flex-1">
                  <p className="font-medium text-slate-900">Tap "Add"</p>
                </div>
              </li>
            </ol>

            <div className="pt-4 border-t">
              <Button onClick={handleIOSModalClose} className="w-full bg-emerald-600 hover:bg-emerald-700">
                Got it!
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
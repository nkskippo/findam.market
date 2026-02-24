import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Home, Search, Plus, MessageSquare, User } from 'lucide-react';
import { motion } from 'framer-motion';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';

export default function BottomNav({ user, onTabSwitch }) {
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const currentPath = location.pathname;
  const lastTapTime = useRef({});

  // Fetch unread message count
  const { data: unreadCount = 0 } = useQuery({
    queryKey: ['unreadCount', user?.id || 'guest'],
    queryFn: async () => {
      if (!user?.id) return 0;
      const conversations = await base44.entities.Conversation.filter({
        $or: [{ buyer_id: user.id }, { seller_id: user.id }]
      });
      const unread = conversations.reduce((sum, conv) => {
        return sum + (conv.buyer_id === user.id ? conv.unread_count_buyer : conv.unread_count_seller);
      }, 0);
      return unread;
    },
    enabled: !!user?.id,
    staleTime: 5 * 60 * 1000, // 5 min
    gcTime: 10 * 60 * 1000, // 10 min
    refetchInterval: false, // Don't auto-poll
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: (failureCount, error) => {
      if (error?.message?.includes('429') || error?.message?.includes('Rate limit')) {
        return failureCount < 2;
      }
      return false;
    },
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 10000)
  });

  // Real-time unread count subscription
  useEffect(() => {
    if (!user?.id) return;

    const unsubscribe = base44.entities.Conversation.subscribe((event) => {
      if (event.type === 'update') {
        const conv = event.data;
        const isRelevant = conv.buyer_id === user.id || conv.seller_id === user.id;
        if (isRelevant) {
          queryClient.invalidateQueries({ queryKey: ['unreadCount', user.id] });
        }
      }
    });

    return unsubscribe;
  }, [user?.id, queryClient]);

  const isActive = (page) => {
    if (page === 'Home') return currentPath === '/' || currentPath === '/home';
    if (page === 'Listings') return currentPath === '/listings';
    if (page === 'Messages') return currentPath === '/messages';
    if (page === 'Dashboard') return currentPath === '/dashboard';
    const pagePath = createPageUrl(page).replace(/^\//, '');
    return currentPath.includes(pagePath);
  };

  const handleTabClick = (e, page, tabKey, isProfileTab) => {
    const active = isActive(page);
    const now = Date.now();
    const lastTap = lastTapTime.current[page] || 0;
    
    // Profile/Login tab - always allow navigation
    if (isProfileTab) {
      if (onTabSwitch && user && tabKey === 'dashboard') {
        e.preventDefault();
        onTabSwitch(tabKey);
      }
      // Let Link handle navigation naturally for login or direct dashboard access
      return;
    }
    
    // Double tap detection (within 300ms)
    if (active && now - lastTap < 300 && ['Home', 'Listings', 'Messages'].includes(page)) {
      e.preventDefault();
      window.location.reload(); // Refresh content
      return;
    }
    
    // Single tap on active tab - scroll to top
    if (active && ['Home', 'Listings', 'Messages'].includes(page)) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (onTabSwitch && tabKey && ['home', 'listings', 'messages', 'dashboard'].includes(tabKey)) {
      // Switch to tab using TabNavigator
      e.preventDefault();
      onTabSwitch(tabKey);
    }
    
    lastTapTime.current[page] = now;
  };

  const navItems = [
    { icon: Home, label: 'Home', page: 'Home', key: 'home' },
    { icon: Search, label: 'Browse', page: 'Listings', key: 'listings' },
    { icon: Plus, label: 'Post', page: 'PostAd', highlight: true, key: 'post' },
    { icon: MessageSquare, label: 'Messages', page: 'Messages', key: 'messages', badge: unreadCount },
    { icon: User, label: user ? 'Profile' : 'Login', page: user ? 'Dashboard' : 'Home', key: user ? 'dashboard' : 'login', isProfileTab: true }
  ];

  // Find active item for indicator animation
  const activeIndex = navItems.findIndex(item => isActive(item.page));
  const indicatorWidth = 60; // Min width of each tab
  const indicatorLeft = activeIndex * (100 / navItems.length);

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-700 z-[9999] pb-safe">
      {/* Animated Active Indicator Bar */}
      <motion.div
        className="absolute top-0 h-0.5 bg-emerald-600"
        initial={false}
        animate={{
          left: `${indicatorLeft}%`,
          width: `${100 / navItems.length}%`
        }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      />
      
      <div className="flex items-center justify-around h-16 max-w-screen-xl mx-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.page);
          
          if (item.highlight) {
            return (
              <Link
                key={item.page}
                to={createPageUrl(item.page)}
                className="flex flex-col items-center justify-center -mt-6"
              >
                <motion.div 
                  className="w-14 h-14 rounded-full bg-emerald-600 flex items-center justify-center shadow-[0_8px_25px_rgba(16,185,129,0.4)]"
                  whileTap={{ scale: 0.95 }}
                  whileHover={{ scale: 1.05 }}
                  transition={{ type: 'spring', stiffness: 400 }}
                >
                  <Icon className="w-6 h-6 text-white" />
                </motion.div>
              </Link>
            );
          }

          return (
            <Link
              key={item.key}
              to={createPageUrl(item.page)}
              onClick={(e) => handleTabClick(e, item.page, item.key, item.isProfileTab)}
              className={`flex flex-col items-center justify-center min-w-[60px] py-2 transition-colors relative ${
                active
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <motion.div
                animate={{ scale: active ? 1.2 : 1 }}
                transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                className="relative"
              >
                <Icon className="w-5 h-5 mb-1" />
                {/* Unread Badge */}
                {item.badge > 0 && (
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] w-4 h-4 flex items-center justify-center rounded-full font-bold"
                  >
                    {item.badge > 9 ? '9+' : item.badge}
                  </motion.span>
                )}
              </motion.div>
              <span className="text-[10px] font-medium">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
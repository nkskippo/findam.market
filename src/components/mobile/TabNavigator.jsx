import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { AnimatePresence } from 'framer-motion';

const MAX_STACK = 20;

export default function TabNavigator({ children, currentPageName }) {
  const location = useLocation();
  const navigate = useNavigate();

  const fullPath = useMemo(
    () => location.pathname + (location.search || ''),
    [location.pathname, location.search]
  );

  const rootPaths = useMemo(() => ({
    home: createPageUrl('Home'),
    listings: createPageUrl('Browse'),
    messages: createPageUrl('Messages'),
    dashboard: createPageUrl('Dashboard')
  }), []);

  const [activeTab, setActiveTab] = useState('home');
  const [tabStacks, setTabStacks] = useState(() => ({
    home: [{ page: 'Home', path: rootPaths.home }],
    listings: [{ page: 'Browse', path: rootPaths.listings }],
    messages: [{ page: 'Messages', path: rootPaths.messages }],
    dashboard: [{ page: 'Dashboard', path: rootPaths.dashboard }]
  }));

  const getTabForPath = useCallback((pathnameLower) => {
    if (pathnameLower.includes('listing') || pathnameLower.includes('addetails') || pathnameLower.includes('search') || pathnameLower.includes('browse') || pathnameLower.includes('vendorshop') || pathnameLower.includes('properties') || pathnameLower.includes('vehicles') || pathnameLower.includes('jobs')) {
      return 'listings';
    }
    if (pathnameLower.includes('message') || pathnameLower.includes('conversation')) {
      return 'messages';
    }
    if (pathnameLower.includes('dashboard') || pathnameLower.includes('myads') || pathnameLower.includes('profile') || pathnameLower.includes('edit')) {
      return 'dashboard';
    }
    return 'home';
  }, []);

  const pushToStack = useCallback((tab, page, path) => {
    setTabStacks(prev => {
      const stack = prev[tab] || [];
      const next = [...stack.filter(item => item.path !== path), { page, path }];
      return { ...prev, [tab]: next.slice(-MAX_STACK) };
    });
  }, []);

  useEffect(() => {
    const tab = getTabForPath(location.pathname.toLowerCase());
    setActiveTab(tab);

    pushToStack(tab, currentPageName || tab, fullPath);
  }, [location.pathname, fullPath, currentPageName]);

  const switchToTab = useCallback((tab) => {
    setActiveTab(tab);

    const stack = tabStacks[tab];
    const last = stack?.[stack.length - 1];
    const fallback = rootPaths[tab];

    navigate(last?.path || fallback, { replace: false });
  }, [navigate, rootPaths, tabStacks]);

  return (
    <AnimatePresence mode="wait">
      <div key={fullPath} data-active-tab={activeTab}>
        {typeof children === 'function'
          ? children({ activeTab, switchToTab })
          : children}
      </div>
    </AnimatePresence>
  );
}
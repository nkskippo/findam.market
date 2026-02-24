import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { motion } from 'framer-motion';

export const STICKY_ACTION_BAR_HEIGHT = 80; // Export for pages to use

export default function StickyActionBar({
  actions = [],
  offsetBottom = 64,
  className = '',
  autoHide = false
}) {
  const [isVisible, setIsVisible] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);

  useEffect(() => {
    if (!autoHide) return;

    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      
      // Show when scrolling up, hide when scrolling down
      if (currentScrollY < lastScrollY || currentScrollY < 50) {
        setIsVisible(true);
      } else if (currentScrollY > lastScrollY && currentScrollY > 100) {
        setIsVisible(false);
      }
      
      setLastScrollY(currentScrollY);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [autoHide, lastScrollY]);

  if (!actions?.length) return null;

  return (
    <motion.div
      initial={{ y: 100, opacity: 0 }}
      animate={{ 
        y: isVisible ? 0 : 100, 
        opacity: isVisible ? 1 : 0 
      }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      className={`fixed left-0 right-0 md:hidden bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700 shadow-2xl z-[60] pb-safe ${className}`}
      style={{ bottom: offsetBottom }}
      role="region"
      aria-label="Quick actions"
    >
      <div className="flex gap-2 p-4 max-w-7xl mx-auto">
        {actions.map((action, idx) => {
          const Icon = action.icon;
          const isSecondary = action.variant === 'secondary';

          return (
            <Button
              key={action.key || idx}
              type="button"
              onClick={action.onClick}
              disabled={action.disabled}
              aria-label={action.ariaLabel || action.label}
              className={`flex-1 h-12 rounded-xl font-medium ${
                isSecondary
                  ? 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white'
              }`}
            >
              {Icon ? <Icon className="w-5 h-5 mr-2" /> : null}
              {action.label}
            </Button>
          );
        })}
      </div>
    </motion.div>
  );
}
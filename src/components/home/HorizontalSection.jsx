import React from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { ChevronRight } from 'lucide-react';

export default function HorizontalSection({ 
  title, 
  subtitle, 
  icon, 
  viewAllLink, 
  viewAllText = "See all",
  bgColor = "bg-white dark:bg-slate-800",
  children
}) {
  return (
    <section className={`${bgColor} rounded-2xl py-4 md:py-6 shadow-sm border border-slate-100 dark:border-slate-700 transition-colors`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-5 px-4 md:px-6">
        <div className="flex items-center gap-3">
          {icon && (
            <div className="text-2xl flex-shrink-0" role="img" aria-hidden="true">
              {icon}
            </div>
          )}
          <div>
            <h2 className="text-lg md:text-xl font-bold text-slate-900 dark:text-slate-100">
              {title}
            </h2>
            {subtitle && (
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                {subtitle}
              </p>
            )}
          </div>
        </div>
        {viewAllLink && (
          <Link 
            to={viewAllLink.startsWith('/') || viewAllLink.includes('?') ? viewAllLink : createPageUrl(viewAllLink)} 
            className="flex items-center gap-1 text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300 text-sm font-medium whitespace-nowrap transition-colors group"
          >
            {viewAllText}
            <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        )}
      </div>
      
      {/* Horizontal Scroll - 2 cards visible on mobile, 4 on desktop */}
      <div className="overflow-x-auto scrollbar-hide scroll-smooth snap-x snap-mandatory" style={{ WebkitOverflowScrolling: 'touch' }}>
        <div className="flex gap-3 md:gap-4 pb-2 px-4 md:px-6">
          {React.Children.map(children, (child, index) => (
            <div key={index} className="flex-shrink-0 w-[calc(50%-0.375rem)] md:w-[calc(25%-0.75rem)] snap-start">
              {child}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
import React from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import {
  ShoppingBag, Home, Wrench, Briefcase, Users,
  Truck, Smartphone, Shirt
} from 'lucide-react';
import { CATEGORIES, CATEGORY_KEYS } from '@/components/utils/categories';

const categoryIcons = {
  [CATEGORY_KEYS.BUY]: ShoppingBag,
  [CATEGORY_KEYS.RENT]: Home,
  [CATEGORY_KEYS.SERVICES]: Wrench,
  [CATEGORY_KEYS.JOBS]: Briefcase,
  [CATEGORY_KEYS.KIDS_FAMILY]: Users,
  [CATEGORY_KEYS.VEHICLES]: Truck,
  [CATEGORY_KEYS.ELECTRONICS]: Smartphone,
  [CATEGORY_KEYS.FASHION]: Shirt
};

export default function CategoryGrid() {
  return (
    <div className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-slate-100">
      <h2 className="text-lg md:text-xl font-bold text-slate-800 mb-6">Popular Categories</h2>
      <div className="grid grid-cols-4 gap-4 md:gap-6">
        {CATEGORIES.map((cat) => {
          const Icon = categoryIcons[cat.key];
          return (
            <Link
              key={cat.key}
              to={createPageUrl(`Listings?category=${cat.key}`)}
              className="flex flex-col items-center gap-2 p-3 md:p-4 rounded-xl hover:bg-slate-50 transition-colors group"
            >
              <div className="w-12 h-12 md:w-14 md:h-14 bg-gradient-to-br from-emerald-100 to-teal-100 rounded-lg flex items-center justify-center group-hover:shadow-md transition-shadow">
                <Icon className="w-6 h-6 md:w-7 md:h-7 text-emerald-600" />
              </div>
              <span className="text-xs md:text-sm font-medium text-slate-700 text-center truncate max-w-[70px]">
                {cat.label}
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
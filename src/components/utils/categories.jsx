// Single source of truth for all categories
export const CATEGORY_KEYS = {
  BUY: 'buy',
  RENT: 'rent',
  SERVICES: 'services',
  JOBS: 'jobs',
  KIDS_FAMILY: 'kids_family',
  VEHICLES: 'vehicles',
  ELECTRONICS: 'electronics',
  FASHION: 'fashion'
};

export const CATEGORIES = [
  {
    key: CATEGORY_KEYS.BUY,
    label: 'Buy',
    icon: '🛍',
    listing_type: 'sale'
  },
  {
    key: CATEGORY_KEYS.RENT,
    label: 'Rent',
    icon: '🏠',
    listing_type: 'rent'
  },
  {
    key: CATEGORY_KEYS.SERVICES,
    label: 'Services',
    icon: '🧰',
    listing_type: 'service'
  },
  {
    key: CATEGORY_KEYS.JOBS,
    label: 'Jobs',
    icon: '💼',
    listing_type: 'job'
  },
  {
    key: CATEGORY_KEYS.KIDS_FAMILY,
    label: 'Kids & Family',
    icon: '👨‍👩‍👧',
    listing_type: 'kids'
  },
  {
    key: CATEGORY_KEYS.VEHICLES,
    label: 'Vehicles',
    icon: '🚗',
    category: 'vehicles'
  },
  {
    key: CATEGORY_KEYS.ELECTRONICS,
    label: 'Electronics',
    icon: '📱',
    category: 'electronics'
  },
  {
    key: CATEGORY_KEYS.FASHION,
    label: 'Fashion',
    icon: '👗',
    category: 'fashion'
  }
];

export const getCategoryByKey = (key) => CATEGORIES.find(c => c.key === key);
export const getCategoryLabel = (key) => getCategoryByKey(key)?.label || '';
export const getCategoryIcon = (key) => getCategoryByKey(key)?.icon || '';
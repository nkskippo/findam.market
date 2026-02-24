/**
 * SINGLE SOURCE OF TRUTH for listing categories
 * Used by: PostForm, Browse, Listings, Search
 * Ensures consistency across the entire app
 */

// Real Estate direct categories (used when rendering Real Estate section)
export const REAL_ESTATE_CATEGORIES = [
  { name: 'Houses for Rent', icon: '🏠', slug: 'houses_rent' },
  { name: 'Houses for Sale', icon: '🏡', slug: 'houses_sale' },
  { name: 'Apartments / Studios', icon: '🏢', slug: 'apartments_studios' },
  { name: 'Land / Plots', icon: '🌳', slug: 'land_plots' },
  { name: 'Commercial Property', icon: '🏬', slug: 'commercial_property' },
  { name: 'Short Stay / Vacation', icon: '🏖️', slug: 'short_stay_vacation' },
  { name: 'Roommates / Shared', icon: '👥', slug: 'roommates_shared' },
  { name: 'Office / Shop for Rent', icon: '🏪', slug: 'office_shop_rent' }
];

// Kids & Family direct categories (used when rendering Kids & Family section)
export const KIDS_FAMILY_CATEGORIES = [
  { name: 'Baby & Toddler Items', icon: '👶', slug: 'baby_essentials' },
  { name: 'Kids Clothing & Shoes', icon: '👕', slug: 'kids_fashion' },
  { name: 'Toys & Games', icon: '🧸', slug: 'toys_games' },
  { name: 'Strollers & Car Seats', icon: '🚼', slug: 'strollers_car_seats' },
  { name: 'School Supplies', icon: '📚', slug: 'school_supplies' },
  { name: 'Baby Food & Feeding', icon: '🍼', slug: 'baby_food_feeding' },
  { name: 'Maternity', icon: '🤰', slug: 'maternity' },
  { name: 'Kids Furniture', icon: '🪑', slug: 'kids_furniture' }
];

/**
 * Map of listing type to category listing type
 * Used by PostForm and Listings to determine which categories/filters to show
 */
export const LISTING_TYPE_MAP = {
  sale: 'buy',
  rent: 'rent',
  service: 'services',
  job: 'jobs',
  kids: 'kids'
};

/**
 * Direct categories lookup
 * Maps category type to array of direct categories
 * Used by Browse and Listings when filtering by direct category
 */
export const DIRECT_CATEGORY_MAP = {
  'real_estate': REAL_ESTATE_CATEGORIES,
  'real-estate': REAL_ESTATE_CATEGORIES,
  'rent': REAL_ESTATE_CATEGORIES,
  'kids': KIDS_FAMILY_CATEGORIES,
  'kids_family': KIDS_FAMILY_CATEGORIES,
  'kids-family': KIDS_FAMILY_CATEGORIES
};

/**
 * Get direct categories for a given category type
 * Returns empty array if type not found (falls back to subcategories from DB)
 */
export function getDirectCategories(type) {
  return DIRECT_CATEGORY_MAP[type] || [];
}

/**
 * Check if a category type uses direct categories instead of subcategories
 */
export function isDirectCategoryMode(type) {
  return DIRECT_CATEGORY_MAP[type] ? true : false;
}
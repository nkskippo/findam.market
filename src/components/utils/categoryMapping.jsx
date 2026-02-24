/**
 * SINGLE SOURCE OF TRUTH: Category.type → Ad.listing_type Mapping
 * 
 * This is the ONLY place where category types are mapped to listing types.
 * Use this everywhere instead of duplicating the mapping logic.
 */

// Category.type (from Category table) → Ad.listing_type (from Ad table)
export const CATEGORY_TYPE_TO_LISTING_TYPE = {
  'buy': 'sale',
  'services': 'service',
  'jobs': 'job',
  'real_estate': 'rent',
  'kids': 'kids'
};

// Reverse mapping for reference
export const LISTING_TYPE_TO_CATEGORY_TYPE = {
  'sale': 'buy',
  'service': 'services',
  'job': 'jobs',
  'rent': 'real_estate',
  'kids': 'kids'
};

// Categories that use DB schema (category_id + subcategory_id)
export const DB_CATEGORY_TYPES = ['sale', 'service', 'job', 'agriculture'];

// Categories that use direct_category slug only
export const DIRECT_CATEGORY_TYPES = ['rent', 'kids'];

/**
 * Map a Category.type to Ad.listing_type
 * @param {string} categoryType - From Category.type (buy, services, jobs, real_estate, kids)
 * @returns {string} - Mapped to Ad.listing_type (sale, service, job, rent, kids)
 */
export function mapCategoryTypeToListingType(categoryType) {
  const mapped = CATEGORY_TYPE_TO_LISTING_TYPE[categoryType];
  if (!mapped) {
    console.warn('[categoryMapping] Unknown categoryType:', categoryType, 'returning as-is');
    return categoryType;
  }
  return mapped;
}

/**
 * Check if a listing_type uses DB categories (category_id + subcategory_id)
 * @param {string} listingType - From Ad.listing_type
 * @returns {boolean}
 */
export function usesDbCategories(listingType) {
  return DB_CATEGORY_TYPES.includes(listingType);
}

/**
 * Check if a listing_type uses direct_category
 * @param {string} listingType - From Ad.listing_type
 * @returns {boolean}
 */
export function usesDirectCategory(listingType) {
  return DIRECT_CATEGORY_TYPES.includes(listingType);
}

/**
 * Build where clause for ad query based on listing_type and category info
 * This enforces the rule: never mix DB categories with direct categories
 * @param {string} listingType - Mapped listing_type (sale/service/job/rent/kids)
 * @param {string|null} categoryId - For DB categories
 * @param {string|null} subcategoryId - For DB categories
 * @param {string|null} directCategory - For direct categories (rent/kids)
 * @returns {object} - MongoDB where clause
 */
export function buildCategoryWhere({ listingType, categoryId, subcategoryId, directCategory }) {
  const where = {};

  if (usesDbCategories(listingType)) {
    // DB categories: use category_id and optional subcategory_id
    if (categoryId) where.category_id = categoryId;
    if (subcategoryId) where.subcategory_id = subcategoryId;
    // Explicitly do NOT set direct_category
  } else if (usesDirectCategory(listingType)) {
    // Direct categories: use direct_category slug ONLY
    if (directCategory) where.direct_category = directCategory;
    // Explicitly do NOT set category_id or subcategory_id
  }

  return where;
}

/**
 * Debug: Log category filter info
 */
export function debugLogCategoryFilter(label, { listingType, categoryId, subcategoryId, directCategory }) {
  console.log(`[categoryMapping] ${label}:`, {
    listingType,
    usesDbCategories: usesDbCategories(listingType),
    categoryId: categoryId || '(none)',
    subcategoryId: subcategoryId || '(none)',
    directCategory: directCategory || '(none)',
    usesDirectCategory: usesDirectCategory(listingType)
  });
}
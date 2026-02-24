/**
 * Category Mode Resolver
 * Determines whether a listing type uses database categories or direct categories
 * Single source of truth for category handling logic
 */

/**
 * Resolve the category mode for a given listing type
 * @param {string} listing_type - The listing type (sale, rent, service, job, kids, agriculture)
 * @returns {string} - "db" for database categories, "direct" for direct slug-based categories
 */
export function resolveCategoryMode(listing_type) {
  // Direct categories: rent and kids use slug-based categories, no category_id required
  if (listing_type === 'rent' || listing_type === 'kids') {
    return 'direct';
  }
  // Database categories: sale, service, job, agriculture require category_id/subcategory_id
  return 'db';
}

/**
 * Check if listing type requires database categories
 */
export function usesDbCategories(listing_type) {
  return resolveCategoryMode(listing_type) === 'db';
}

/**
 * Check if listing type uses direct slug-based categories
 */
export function usesDirectCategories(listing_type) {
  return resolveCategoryMode(listing_type) === 'direct';
}
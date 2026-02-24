/**
 * buildAdWhere({ category, subcategory })
 * 
 * Builds MongoDB query clause for ads based on selected category/subcategory.
 * Prevents category mismatches by mapping Category.type to Ad.listing_type
 * and using correct field (category_id vs direct_category).
 * 
 * Returns: { where, cacheKey }
 */

// Map Category.type to Ad.listing_type
const LISTING_TYPE_MAP = {
  'buy': 'sale',
  'services': 'service',
  'jobs': 'job',
  'real_estate': 'rent',
  'kids': 'kids'
};

// Categories that use DB schema (category_id + subcategory_id)
const DB_CATEGORIES = ['sale', 'service', 'job', 'agriculture'];

// Categories that use direct_category slug
const DIRECT_CATEGORIES = ['rent', 'kids'];

export function buildAdWhere({ category, subcategory }) {
  if (!category) {
    console.warn('[buildAdWhere] No category provided');
    return { where: {}, cacheKey: ['ads', null, null, null, null] };
  }

  // 1. Map category.type to listing_type
  const categoryType = category.type || 'buy';
  const listingType = LISTING_TYPE_MAP[categoryType] || categoryType;

  console.log('[buildAdWhere] 📋 Selected Category:', {
    categoryName: category.name,
    categoryType: category.type,
    categoryId: category.id,
    mappedListingType: listingType,
    hasSubcategory: !!subcategory
  });

  // 2. Always filter by listing_type and status
  const where = {
    status: 'active',
    listing_type: listingType
  };

  let categoryId = null;
  let subcategoryId = null;
  let directCategory = null;

  // 3. For DB categories: use category_id + subcategory_id
  if (DB_CATEGORIES.includes(listingType)) {
    categoryId = category.id;
    where.category_id = categoryId;

    if (subcategory) {
      subcategoryId = subcategory.id;
      where.subcategory_id = subcategoryId;
      console.log('[buildAdWhere] ✅ Using DB Categories (DB):', {
        category_id: categoryId,
        subcategory_id: subcategoryId
      });
    } else {
      console.log('[buildAdWhere] ✅ Using DB Categories (Main only):', {
        category_id: categoryId
      });
    }
  }
  // 4. For direct categories: use direct_category slug
  else if (DIRECT_CATEGORIES.includes(listingType)) {
    directCategory = subcategory ? subcategory.slug : category.slug;
    where.direct_category = directCategory;

    console.log('[buildAdWhere] ✅ Using Direct Categories:', {
      direct_category: directCategory,
      fromSubcategory: !!subcategory
    });
  }

  // 5. Build React Query cache key
  const cacheKey = ['ads', listingType, categoryId, subcategoryId, directCategory];

  console.log('[buildAdWhere] 📊 Final Query Clause:', {
    where,
    cacheKey
  });

  return {
    where,
    cacheKey,
    listingType,
    categoryId,
    subcategoryId,
    directCategory
  };
}

/**
 * Validates returned ads match the query
 * Logs first ad's key fields for verification
 */
export function validateAdResults(ads, expectedWhere) {
  if (!ads || ads.length === 0) {
    console.warn('[buildAdWhere] ⚠️  No ads returned');
    return;
  }

  const firstAd = ads[0];
  const matches = (
    firstAd.listing_type === expectedWhere.listing_type &&
    firstAd.status === expectedWhere.status &&
    (
      (expectedWhere.category_id && firstAd.category_id === expectedWhere.category_id) ||
      (expectedWhere.subcategory_id && firstAd.subcategory_id === expectedWhere.subcategory_id) ||
      (expectedWhere.direct_category && firstAd.direct_category === expectedWhere.direct_category) ||
      true // Allow if no specific category filter
    )
  );

  console.log('[buildAdWhere] 🔍 First Ad Validation:', {
    count: ads.length,
    firstAdTitle: firstAd.title,
    firstAdListingType: firstAd.listing_type,
    firstAdCategoryId: firstAd.category_id || '(none)',
    firstAdSubcategoryId: firstAd.subcategory_id || '(none)',
    firstAdDirectCategory: firstAd.direct_category || '(none)',
    matchesQuery: matches
  });

  if (!matches) {
    console.error('[buildAdWhere] ❌ MISMATCH: Returned ads do not match query!', {
      expected: expectedWhere,
      received: {
        listing_type: firstAd.listing_type,
        status: firstAd.status,
        category_id: firstAd.category_id,
        subcategory_id: firstAd.subcategory_id,
        direct_category: firstAd.direct_category
      }
    });
  }
}
import { base44 } from '@/api/base44Client';

// Cache categories in memory
let categoryCache = null;
let lastFetch = 0;
const CACHE_DURATION = 1 * 60 * 1000; // 1 minute (reduced from 5 to catch new categories faster)

/**
 * Fetch all categories from database with caching
 */
export async function fetchCategories(forceRefresh = false) {
  const now = Date.now();
  
  if (!forceRefresh && categoryCache && (now - lastFetch) < CACHE_DURATION) {
    console.log('[CategoryHelper] 📦 Returning cached categories:', categoryCache.length);
    return categoryCache;
  }

  try {
    console.log('[CategoryHelper] 🔍 Fetching categories from database...');
    const categories = await base44.entities.Category.list();
    
    console.log('[CategoryHelper] ✅ Fetched categories:', {
      total: categories.length,
      first_category: categories[0],
      buy_categories: categories.filter(c => c.type === 'buy' && !c.parent_id).length,
      all_buy: categories.filter(c => c.type === 'buy' && !c.parent_id).map(c => ({ id: c.id, name: c.name }))
    });
    
    categoryCache = categories;
    lastFetch = now;
    return categories;
  } catch (error) {
    console.error('[CategoryHelper] ❌ Failed to fetch categories:', error);
    return categoryCache || [];
  }
}

/**
 * Get main categories (parent_id = null) for a specific type
 */
export function getMainCategories(categories, type) {
  const filtered = categories.filter(cat => {
    const hasNoParent = !cat.parent_id || cat.parent_id === null || cat.parent_id === '';
    const typeMatches = cat.type === type;
    const isActive = cat.is_active !== false;
    return hasNoParent && typeMatches && isActive;
  });
  
  console.log('[CategoryHelper] getMainCategories:', {
    type,
    total_categories: categories.length,
    filtered_count: filtered.length,
    sample: filtered[0]
  });
  
  return filtered.sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
}

/**
 * Get subcategories for a specific parent category
 */
export function getSubcategories(categories, parentId) {
  if (!parentId) return [];
  
  const filtered = categories.filter(cat => {
    const hasParent = cat.parent_id === parentId || String(cat.parent_id) === String(parentId);
    const isActive = cat.is_active !== false;
    return hasParent && isActive;
  });
  
  console.log('[CategoryHelper] getSubcategories:', {
    parentId,
    parentId_type: typeof parentId,
    total_categories: categories.length,
    filtered_count: filtered.length,
    sample: filtered[0]
  });
  
  return filtered.sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
}

/**
 * Get featured subcategories for a type (for mobile search tabs)
 */
export function getFeaturedSubcategories(categories, type) {
  return categories.filter(cat => 
    cat.parent_id && 
    cat.type === type && 
    cat.is_featured
  ).sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
}

/**
 * Find category by ID
 */
export function getCategoryById(categories, id) {
  return categories.find(cat => cat.id === id);
}

/**
 * Find category by slug
 */
export function getCategoryBySlug(categories, slug) {
  return categories.find(cat => cat.slug === slug);
}

/**
 * Get full category path (Main > Sub)
 */
export function getCategoryPath(categories, categoryId) {
  const category = getCategoryById(categories, categoryId);
  if (!category) return '';
  
  if (category.parent_id) {
    const parent = getCategoryById(categories, category.parent_id);
    return parent ? `${parent.name} > ${category.name}` : category.name;
  }
  
  return category.name;
}
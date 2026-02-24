/**
 * Cache categories and location data in localStorage for faster Post Ad page
 */

const CACHE_KEY = 'findam_categories_cache';
const CACHE_DURATION = 7 * 24 * 60 * 60 * 1000; // 7 days

export function getCachedCategories() {
  try {
    const cached = localStorage.getItem(CACHE_KEY);
    if (!cached) return null;
    
    const { data, timestamp } = JSON.parse(cached);
    
    // Check if cache is still valid
    if (Date.now() - timestamp > CACHE_DURATION) {
      localStorage.removeItem(CACHE_KEY);
      return null;
    }
    
    return data;
  } catch (e) {
    return null;
  }
}

export function setCachedCategories(data) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({
      data,
      timestamp: Date.now()
    }));
  } catch (e) {
    // localStorage full or unavailable
  }
}

export function preloadCategories() {
  // Preload category data on app initialization
  const categories = [
    { value: 'furniture', label: '🛋️ Furniture' },
    { value: 'beauty_fragrance', label: '💄 Beauty & Fragrance' },
    { value: 'electronics', label: '📱 Electronics' },
    { value: 'fashion', label: '👗 Fashion' },
    { value: 'vehicles', label: '🚗 Vehicles' },
    { value: 'jobs', label: '💼 Jobs' },
    { value: 'services', label: '🧑‍🔧 Services' },
    { value: 'real_estate', label: '🏠 Real Estate' },
    { value: 'home_living', label: '🏡 Home & Living' }
  ];
  
  setCachedCategories(categories);
  return categories;
}
// Centralized category and subcategory data for FindAm

export const categorySubcategories = {
  furniture: [
    'sofas_chairs',
    'beds',
    'tables',
    'wardrobes',
    'office_furniture',
    'outdoor_furniture'
  ],
  beauty_cosmetics: [
    'skincare',
    'makeup',
    'haircare',
    'perfumes_fragrances',
    'body_care',
    'nail_care',
    'beauty_tools',
    'mens_grooming'
  ],
  electronics: [
    'phones_tablets',
    'computers_laptops',
    'tvs_monitors',
    'audio_sound_systems',
    'gaming_consoles',
    'cameras_photography',
    'home_appliances',
    'accessories'
  ],
  fashion: [
    'mens_clothing',
    'womens_clothing',
    'kids_clothing',
    'shoes',
    'bags_luggage',
    'accessories',
    'jewelry_watches'
  ],
  vehicles: [
    'cars',
    'motorcycles',
    'trucks',
    'buses',
    'bicycles',
    'parts_accessories',
    'auto_services'
  ],
  jobs: [
    'it_technology',
    'sales_marketing',
    'healthcare_medical',
    'education_training',
    'hospitality_tourism',
    'construction_trades',
    'finance_accounting',
    'customer_service'
  ],
  services: [
    'cleaning',
    'plumbing',
    'electrical',
    'carpentry',
    'painting',
    'moving_storage',
    'catering_events',
    'tutoring',
    'auto_repair',
    'beauty_salon',
    'photography'
  ],
  real_estate: [
    'apartments',
    'houses',
    'land',
    'commercial_space',
    'shops',
    'offices'
  ],
  home_living: [
    'kitchen_appliances',
    'cookware_utensils',
    'home_decor',
    'electrical_appliances'
  ]
};

// DEPRECATED: Direct categories moved to listingCategoryOptions.js
// Import from there instead: import { getDirectCategories } from '@/components/utils/listingCategoryOptions';

// Get subcategories for a specific category
export function getSubcategories(category) {
  return categorySubcategories[category] || [];
}

// Check if a subcategory exists for a category
export function isValidSubcategory(category, subcategory) {
  const subcats = categorySubcategories[category] || [];
  return subcats.includes(subcategory);
}
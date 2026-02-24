import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (user?.role !== 'admin') {
      return Response.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
    }

    // Check if already seeded
    const existing = await base44.asServiceRole.entities.Category.list();
    if (existing.length > 0) {
      return Response.json({
        success: true,
        message: 'Categories already seeded',
        count: existing.length
      });
    }

    const categories = [];
    let order = 0;

    // 1️⃣ BUY & SELL (type: buy)
    const electronics = { name: 'Electronics', slug: 'electronics', type: 'buy', icon: '📱', sort_order: order++, is_featured: true, is_active: true };
    categories.push(electronics);

    const fashion = { name: 'Fashion', slug: 'fashion', type: 'buy', icon: '👕', sort_order: order++, is_featured: true, is_active: true };
    categories.push(fashion);

    const beautyCosmetics = { name: 'Beauty & Cosmetics', slug: 'beauty_cosmetics', type: 'buy', icon: '💄', sort_order: order++, is_featured: true, is_active: true };
    categories.push(beautyCosmetics);

    const homeLiving = { name: 'Home & Living', slug: 'home_living', type: 'buy', icon: '🏠', sort_order: order++, is_featured: true, is_active: true };
    categories.push(homeLiving);

    const toolsEquipment = { name: 'Tools & Equipment', slug: 'tools_equipment', type: 'buy', icon: '🛠', sort_order: order++, is_active: true };
    categories.push(toolsEquipment);

    const vehicles = { name: 'Vehicles', slug: 'vehicles', type: 'buy', icon: '🚗', sort_order: order++, is_featured: true, is_active: true };
    categories.push(vehicles);

    const agriculture = { name: 'Agriculture & Farm', slug: 'agriculture', type: 'buy', icon: '🌾', sort_order: order++, is_featured: true, is_active: true };
    categories.push(agriculture);

    const gaming = { name: 'Gaming & Entertainment', slug: 'gaming_entertainment', type: 'buy', icon: '🎮', sort_order: order++, is_active: true };
    categories.push(gaming);

    const groceries = { name: 'Groceries & Food', slug: 'groceries_food', type: 'buy', icon: '🛒', sort_order: order++, is_active: true };
    categories.push(groceries);

    const gifts = { name: 'Gifts & Occasions', slug: 'gifts_occasions', type: 'buy', icon: '🎁', sort_order: order++, is_featured: true, is_active: true };
    categories.push(gifts);

    // Create main categories first (use bulkCreate to avoid rate limits)
    const createdCategories = await base44.asServiceRole.entities.Category.bulkCreate(categories);
    const categoryMap = categories.map((cat, i) => ({ ...cat, id: createdCategories[i].id }));

    // Find IDs
    const electronicsId = categoryMap.find(c => c.slug === 'electronics').id;
    const fashionId = categoryMap.find(c => c.slug === 'fashion').id;
    const beautyId = categoryMap.find(c => c.slug === 'beauty_cosmetics').id;
    const homeId = categoryMap.find(c => c.slug === 'home_living').id;
    const toolsId = categoryMap.find(c => c.slug === 'tools_equipment').id;
    const vehiclesId = categoryMap.find(c => c.slug === 'vehicles').id;
    const agricultureId = categoryMap.find(c => c.slug === 'agriculture').id;
    const gamingId = categoryMap.find(c => c.slug === 'gaming_entertainment').id;
    const groceriesId = categoryMap.find(c => c.slug === 'groceries_food').id;
    const giftsId = categoryMap.find(c => c.slug === 'gifts_occasions').id;

    const subcategories = [];
    let subOrder = 0;

    // Electronics subcategories
    subcategories.push(
      { name: 'Phones', slug: 'phones', parent_id: electronicsId, type: 'buy', sort_order: subOrder++, is_featured: true, is_active: true },
      { name: 'Phone Accessories', slug: 'phone_accessories', parent_id: electronicsId, type: 'buy', sort_order: subOrder++, is_featured: true, is_active: true },
      { name: 'Laptops', slug: 'laptops', parent_id: electronicsId, type: 'buy', sort_order: subOrder++, is_featured: true, is_active: true },
      { name: 'Desktop Computers', slug: 'desktop_computers', parent_id: electronicsId, type: 'buy', sort_order: subOrder++, is_active: true },
      { name: 'Tablets', slug: 'tablets', parent_id: electronicsId, type: 'buy', sort_order: subOrder++, is_active: true },
      { name: 'Headsets & Earphones', slug: 'headsets_earphones', parent_id: electronicsId, type: 'buy', sort_order: subOrder++, is_active: true },
      { name: 'Speakers', slug: 'speakers', parent_id: electronicsId, type: 'buy', sort_order: subOrder++, is_active: true },
      { name: 'Smart Watches', slug: 'smart_watches', parent_id: electronicsId, type: 'buy', sort_order: subOrder++, is_active: true },
      { name: 'TVs', slug: 'tvs', parent_id: electronicsId, type: 'buy', sort_order: subOrder++, is_featured: true, is_active: true },
      { name: 'Gaming Consoles', slug: 'gaming_consoles', parent_id: electronicsId, type: 'buy', sort_order: subOrder++, is_active: true },
      { name: 'Cameras', slug: 'cameras', parent_id: electronicsId, type: 'buy', sort_order: subOrder++, is_active: true },
      { name: 'Printers & Scanners', slug: 'printers_scanners', parent_id: electronicsId, type: 'buy', sort_order: subOrder++, is_active: true },
      { name: 'Computer Accessories', slug: 'computer_accessories', parent_id: electronicsId, type: 'buy', sort_order: subOrder++, is_active: true },
      { name: 'Networking (Routers & Modems)', slug: 'networking', parent_id: electronicsId, type: 'buy', sort_order: subOrder++, is_active: true }
    );

    // Fashion subcategories
    subcategories.push(
      { name: "Men's Clothes", slug: 'mens_clothes', parent_id: fashionId, type: 'buy', sort_order: subOrder++, is_featured: true, is_active: true },
      { name: "Men's Shoes", slug: 'mens_shoes', parent_id: fashionId, type: 'buy', sort_order: subOrder++, is_featured: true, is_active: true },
      { name: "Men's Watches", slug: 'mens_watches', parent_id: fashionId, type: 'buy', sort_order: subOrder++, is_active: true },
      { name: "Men's Bags", slug: 'mens_bags', parent_id: fashionId, type: 'buy', sort_order: subOrder++, is_active: true },
      { name: "Men's Accessories", slug: 'mens_accessories', parent_id: fashionId, type: 'buy', sort_order: subOrder++, is_active: true },
      { name: "Women's Clothes", slug: 'womens_clothes', parent_id: fashionId, type: 'buy', sort_order: subOrder++, is_featured: true, is_active: true },
      { name: "Women's Shoes", slug: 'womens_shoes', parent_id: fashionId, type: 'buy', sort_order: subOrder++, is_featured: true, is_active: true },
      { name: "Women's Bags", slug: 'womens_bags', parent_id: fashionId, type: 'buy', sort_order: subOrder++, is_featured: true, is_active: true },
      { name: "Women's Jewelry", slug: 'womens_jewelry', parent_id: fashionId, type: 'buy', sort_order: subOrder++, is_active: true },
      { name: "Women's Accessories", slug: 'womens_accessories', parent_id: fashionId, type: 'buy', sort_order: subOrder++, is_active: true },
      { name: 'Kids Clothes', slug: 'kids_clothes', parent_id: fashionId, type: 'buy', sort_order: subOrder++, is_active: true },
      { name: 'Kids Shoes', slug: 'kids_shoes', parent_id: fashionId, type: 'buy', sort_order: subOrder++, is_active: true },
      { name: 'Baby Wear', slug: 'baby_wear', parent_id: fashionId, type: 'buy', sort_order: subOrder++, is_active: true }
    );

    // Beauty & Cosmetics subcategories
    subcategories.push(
      { name: 'Skincare', slug: 'skincare', parent_id: beautyId, type: 'buy', sort_order: subOrder++, is_featured: true, is_active: true },
      { name: 'Makeup', slug: 'makeup', parent_id: beautyId, type: 'buy', sort_order: subOrder++, is_featured: true, is_active: true },
      { name: 'Hair Products', slug: 'hair_products', parent_id: beautyId, type: 'buy', sort_order: subOrder++, is_featured: true, is_active: true },
      { name: 'Perfumes', slug: 'perfumes', parent_id: beautyId, type: 'buy', sort_order: subOrder++, is_featured: true, is_active: true },
      { name: 'Salon & Barbing Equipment', slug: 'salon_equipment', parent_id: beautyId, type: 'buy', sort_order: subOrder++, is_active: true }
    );

    // Home & Living subcategories
    subcategories.push(
      { name: 'Sofa', slug: 'sofa', parent_id: homeId, type: 'buy', sort_order: subOrder++, is_featured: true, is_active: true },
      { name: 'Beds', slug: 'beds', parent_id: homeId, type: 'buy', sort_order: subOrder++, is_featured: true, is_active: true },
      { name: 'Tables', slug: 'tables', parent_id: homeId, type: 'buy', sort_order: subOrder++, is_active: true },
      { name: 'Chairs', slug: 'chairs', parent_id: homeId, type: 'buy', sort_order: subOrder++, is_active: true },
      { name: 'Wardrobes', slug: 'wardrobes', parent_id: homeId, type: 'buy', sort_order: subOrder++, is_active: true },
      { name: 'Refrigerators', slug: 'refrigerators', parent_id: homeId, type: 'buy', sort_order: subOrder++, is_featured: true, is_active: true },
      { name: 'Freezers', slug: 'freezers', parent_id: homeId, type: 'buy', sort_order: subOrder++, is_featured: true, is_active: true },
      { name: 'Gas Cookers', slug: 'gas_cookers', parent_id: homeId, type: 'buy', sort_order: subOrder++, is_active: true },
      { name: 'Electric Cookers', slug: 'electric_cookers', parent_id: homeId, type: 'buy', sort_order: subOrder++, is_active: true },
      { name: 'Microwaves', slug: 'microwaves', parent_id: homeId, type: 'buy', sort_order: subOrder++, is_active: true },
      { name: 'Blenders', slug: 'blenders', parent_id: homeId, type: 'buy', sort_order: subOrder++, is_active: true },
      { name: 'Air Conditioners', slug: 'air_conditioners', parent_id: homeId, type: 'buy', sort_order: subOrder++, is_active: true },
      { name: 'Fans', slug: 'fans', parent_id: homeId, type: 'buy', sort_order: subOrder++, is_active: true },
      { name: 'Washing Machines', slug: 'washing_machines', parent_id: homeId, type: 'buy', sort_order: subOrder++, is_active: true },
      { name: 'Generators', slug: 'generators', parent_id: homeId, type: 'buy', sort_order: subOrder++, is_featured: true, is_active: true },
      { name: 'Solar Panels', slug: 'solar_panels', parent_id: homeId, type: 'buy', sort_order: subOrder++, is_active: true },
      { name: 'Inverters', slug: 'inverters', parent_id: homeId, type: 'buy', sort_order: subOrder++, is_active: true },
      { name: 'Home Decor', slug: 'home_decor', parent_id: homeId, type: 'buy', sort_order: subOrder++, is_active: true },
      { name: 'Bedding & Mattresses', slug: 'bedding_mattresses', parent_id: homeId, type: 'buy', sort_order: subOrder++, is_active: true }
    );

    // Vehicles subcategories
    subcategories.push(
      { name: 'Cars', slug: 'cars', parent_id: vehiclesId, type: 'buy', sort_order: subOrder++, is_featured: true, is_active: true },
      { name: 'Motorcycles', slug: 'motorcycles', parent_id: vehiclesId, type: 'buy', sort_order: subOrder++, is_featured: true, is_active: true },
      { name: 'Trucks', slug: 'trucks', parent_id: vehiclesId, type: 'buy', sort_order: subOrder++, is_active: true },
      { name: 'Vehicle Parts', slug: 'vehicle_parts', parent_id: vehiclesId, type: 'buy', sort_order: subOrder++, is_active: true },
      { name: 'Car Accessories', slug: 'car_accessories', parent_id: vehiclesId, type: 'buy', sort_order: subOrder++, is_active: true }
    );

    // Agriculture subcategories
    subcategories.push(
      { name: 'Farm Tools', slug: 'farm_tools', parent_id: agricultureId, type: 'buy', sort_order: subOrder++, is_active: true },
      { name: 'Seeds', slug: 'seeds', parent_id: agricultureId, type: 'buy', sort_order: subOrder++, is_active: true },
      { name: 'Fertilizers', slug: 'fertilizers', parent_id: agricultureId, type: 'buy', sort_order: subOrder++, is_active: true },
      { name: 'Livestock', slug: 'livestock', parent_id: agricultureId, type: 'buy', sort_order: subOrder++, is_featured: true, is_active: true },
      { name: 'Animal Feed', slug: 'animal_feed', parent_id: agricultureId, type: 'buy', sort_order: subOrder++, is_active: true }
    );

    // Groceries & Food subcategories
    subcategories.push(
      { name: 'Package Food', slug: 'package_food', parent_id: groceriesId, type: 'buy', sort_order: subOrder++, is_active: true },
      { name: 'Drinks', slug: 'drinks', parent_id: groceriesId, type: 'buy', sort_order: subOrder++, is_featured: true, is_active: true },
      { name: 'Fresh Produce', slug: 'fresh_produce', parent_id: groceriesId, type: 'buy', sort_order: subOrder++, is_featured: true, is_active: true },
      { name: 'Snacks', slug: 'snacks', parent_id: groceriesId, type: 'buy', sort_order: subOrder++, is_active: true },
      { name: 'Restaurant Listings', slug: 'restaurant_listings', parent_id: groceriesId, type: 'buy', sort_order: subOrder++, is_featured: true, is_active: true }
    );

    // Gifts & Occasions subcategories
    subcategories.push(
      { name: 'Gift Boxes', slug: 'gift_boxes', parent_id: giftsId, type: 'buy', sort_order: subOrder++, is_featured: true, is_active: true },
      { name: 'Flowers', slug: 'flowers', parent_id: giftsId, type: 'buy', sort_order: subOrder++, is_featured: true, is_active: true },
      { name: 'Customized Gifts', slug: 'customized_gifts', parent_id: giftsId, type: 'buy', sort_order: subOrder++, is_active: true },
      { name: 'Party Supplies', slug: 'party_supplies', parent_id: giftsId, type: 'buy', sort_order: subOrder++, is_featured: true, is_active: true },
      { name: 'Wedding Items', slug: 'wedding_items', parent_id: giftsId, type: 'buy', sort_order: subOrder++, is_active: true }
    );

    // Gaming subcategories
    subcategories.push(
      { name: 'Video Games', slug: 'video_games', parent_id: gamingId, type: 'buy', sort_order: subOrder++, is_active: true },
      { name: 'Consoles', slug: 'consoles', parent_id: gamingId, type: 'buy', sort_order: subOrder++, is_active: true },
      { name: 'Controllers', slug: 'controllers', parent_id: gamingId, type: 'buy', sort_order: subOrder++, is_active: true },
      { name: 'Musical Instruments', slug: 'musical_instruments', parent_id: gamingId, type: 'buy', sort_order: subOrder++, is_active: true },
      { name: 'Event Equipment', slug: 'event_equipment', parent_id: gamingId, type: 'buy', sort_order: subOrder++, is_active: true }
    );

    // Tools subcategories
    subcategories.push(
      { name: 'Power Tools', slug: 'power_tools', parent_id: toolsId, type: 'buy', sort_order: subOrder++, is_active: true },
      { name: 'Hand Tools', slug: 'hand_tools', parent_id: toolsId, type: 'buy', sort_order: subOrder++, is_active: true },
      { name: 'Construction Materials', slug: 'construction_materials', parent_id: toolsId, type: 'buy', sort_order: subOrder++, is_active: true },
      { name: 'Electrical Equipment', slug: 'electrical_equipment', parent_id: toolsId, type: 'buy', sort_order: subOrder++, is_active: true },
      { name: 'Plumbing Supplies', slug: 'plumbing_supplies', parent_id: toolsId, type: 'buy', sort_order: subOrder++, is_active: true }
    );

    // 2️⃣ REAL ESTATE (type: real_estate)
    const realEstateCategories = [
      { name: 'Houses for Sale', slug: 'houses_sale', type: 'real_estate', icon: '🏠', sort_order: order++, is_featured: true, is_active: true },
      { name: 'Houses for Rent', slug: 'houses_rent', type: 'real_estate', icon: '🏠', sort_order: order++, is_featured: true, is_active: true },
      { name: 'Apartments', slug: 'apartments', type: 'real_estate', icon: '🏢', sort_order: order++, is_featured: true, is_active: true },
      { name: 'Land', slug: 'land', type: 'real_estate', icon: '🌾', sort_order: order++, is_featured: true, is_active: true },
      { name: 'Commercial Property', slug: 'commercial_property', type: 'real_estate', icon: '🏬', sort_order: order++, is_active: true },
      { name: 'Short Stay / Airbnb', slug: 'short_stay', type: 'real_estate', icon: '🏘', sort_order: order++, is_active: true }
    ];

    await base44.asServiceRole.entities.Category.bulkCreate(realEstateCategories);

    // 3️⃣ JOBS (type: jobs)
    const jobCategories = [
      { name: 'Full Time Jobs', slug: 'full_time', type: 'jobs', icon: '💼', sort_order: order++, is_featured: true, is_active: true },
      { name: 'Part Time Jobs', slug: 'part_time', type: 'jobs', icon: '⏰', sort_order: order++, is_featured: true, is_active: true },
      { name: 'Remote Jobs', slug: 'remote', type: 'jobs', icon: '💻', sort_order: order++, is_featured: true, is_active: true },
      { name: 'Internships', slug: 'internships', type: 'jobs', icon: '🎓', sort_order: order++, is_active: true },
      { name: 'Domestic Work', slug: 'domestic_work', type: 'jobs', icon: '🏠', sort_order: order++, is_active: true },
      { name: 'Construction Jobs', slug: 'construction_jobs', type: 'jobs', icon: '🏗', sort_order: order++, is_active: true },
      { name: 'Driver Jobs', slug: 'driver_jobs', type: 'jobs', icon: '🚗', sort_order: order++, is_active: true }
    ];

    await base44.asServiceRole.entities.Category.bulkCreate(jobCategories);

    // 4️⃣ SERVICES (type: services)
    const servicesMain = [
      { name: 'Home Services', slug: 'home_services', type: 'services', icon: '🏠', sort_order: order++, is_active: true },
      { name: 'Technical Services', slug: 'technical_services', type: 'services', icon: '💻', sort_order: order++, is_active: true },
      { name: 'Beauty Services', slug: 'beauty_services', type: 'services', icon: '💄', sort_order: order++, is_active: true },
      { name: 'Event Services', slug: 'event_services', type: 'services', icon: '🎉', sort_order: order++, is_active: true }
    ];

    const createdServices = [];
    for (const cat of servicesMain) {
      const created = await base44.asServiceRole.entities.Category.create(cat);
      createdServices.push({ ...cat, id: created.id });
    }

    const homeServicesId = createdServices.find(c => c.slug === 'home_services').id;
    const techServicesId = createdServices.find(c => c.slug === 'technical_services').id;
    const beautyServicesId = createdServices.find(c => c.slug === 'beauty_services').id;
    const eventServicesId = createdServices.find(c => c.slug === 'event_services').id;

    subcategories.push(
      // Home Services
      { name: 'Plumbing', slug: 'plumbing', parent_id: homeServicesId, type: 'services', sort_order: subOrder++, is_featured: true, is_active: true },
      { name: 'Electrical', slug: 'electrical', parent_id: homeServicesId, type: 'services', sort_order: subOrder++, is_featured: true, is_active: true },
      { name: 'Cleaning', slug: 'cleaning', parent_id: homeServicesId, type: 'services', sort_order: subOrder++, is_featured: true, is_active: true },
      { name: 'Moving Services', slug: 'moving', parent_id: homeServicesId, type: 'services', sort_order: subOrder++, is_active: true },
      { name: 'Painting', slug: 'painting', parent_id: homeServicesId, type: 'services', sort_order: subOrder++, is_active: true },
      
      // Technical Services
      { name: 'Phone Repair', slug: 'phone_repair', parent_id: techServicesId, type: 'services', sort_order: subOrder++, is_featured: true, is_active: true },
      { name: 'Laptop Repair', slug: 'laptop_repair', parent_id: techServicesId, type: 'services', sort_order: subOrder++, is_featured: true, is_active: true },
      { name: 'CCTV Installation', slug: 'cctv', parent_id: techServicesId, type: 'services', sort_order: subOrder++, is_active: true },
      { name: 'Web Design', slug: 'web_design', parent_id: techServicesId, type: 'services', sort_order: subOrder++, is_active: true },
      { name: 'Graphic Design', slug: 'graphic_design', parent_id: techServicesId, type: 'services', sort_order: subOrder++, is_active: true },
      
      // Beauty Services
      { name: 'Makeup Artist', slug: 'makeup_artist', parent_id: beautyServicesId, type: 'services', sort_order: subOrder++, is_featured: true, is_active: true },
      { name: 'Hair Stylist', slug: 'hair_stylist', parent_id: beautyServicesId, type: 'services', sort_order: subOrder++, is_featured: true, is_active: true },
      { name: 'Nail Technician', slug: 'nail_tech', parent_id: beautyServicesId, type: 'services', sort_order: subOrder++, is_active: true },
      
      // Event Services
      { name: 'DJ', slug: 'dj', parent_id: eventServicesId, type: 'services', sort_order: subOrder++, is_featured: true, is_active: true },
      { name: 'Photographer', slug: 'photographer', parent_id: eventServicesId, type: 'services', sort_order: subOrder++, is_featured: true, is_active: true },
      { name: 'Videographer', slug: 'videographer', parent_id: eventServicesId, type: 'services', sort_order: subOrder++, is_active: true },
      { name: 'Catering', slug: 'catering', parent_id: eventServicesId, type: 'services', sort_order: subOrder++, is_active: true }
    );

    // 5️⃣ KIDS & FAMILY (type: kids)
    const kidsCategories = [
      { name: 'Toys & Games', slug: 'toys_games', type: 'kids', icon: '🎮', sort_order: order++, is_featured: true, is_active: true },
      { name: 'School Supplies', slug: 'school_supplies', type: 'kids', icon: '📚', sort_order: order++, is_featured: true, is_active: true },
      { name: 'Baby Essentials', slug: 'baby_essentials', type: 'kids', icon: '👶', sort_order: order++, is_featured: true, is_active: true },
      { name: 'Party Supplies', slug: 'party_supplies', type: 'kids', icon: '🎉', sort_order: order++, is_active: true },
      { name: 'Kids Furniture', slug: 'kids_furniture', type: 'kids', icon: '🛏', sort_order: order++, is_active: true }
    ];

    await base44.asServiceRole.entities.Category.bulkCreate(kidsCategories);

    // Create all subcategories in batches of 50 to avoid rate limits
    const batchSize = 50;
    for (let i = 0; i < subcategories.length; i += batchSize) {
      const batch = subcategories.slice(i, i + batchSize);
      await base44.asServiceRole.entities.Category.bulkCreate(batch);
    }

    return Response.json({
      success: true,
      message: 'Categories seeded successfully',
      main_categories: categories.length + realEstateCategories.length + jobCategories.length + servicesMain.length + kidsCategories.length,
      subcategories: subcategories.length,
      details: {
        tools_subs: 5,
        gaming_subs: 5,
        groceries_subs: 5
      }
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});
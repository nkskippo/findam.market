import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    
    // Get all active ads for sitemap (increased limit)
    const ads = await base44.asServiceRole.entities.Ad.filter({ status: 'active' }, '-updated_date', 5000);
    
    // Get all published blog posts
    const posts = await base44.asServiceRole.entities.BlogPost.filter({ published: true }, '-updated_date', 1000);
    
    // Get all vendor shops
    const allUsers = await base44.asServiceRole.entities.User.list();
    const vendors = allUsers.filter(u => u.shop_enabled && u.shop_name);
    
    // Base URL from request
    const baseUrl = new URL(req.url).origin;
    const now = new Date().toISOString();
    
    // Static pages with lastmod
    const staticPages = [
      { url: '/#/', priority: '1.0', changefreq: 'daily', lastmod: now },
      { url: '/#/Browse', priority: '0.9', changefreq: 'daily', lastmod: now },
      { url: '/#/Properties', priority: '0.9', changefreq: 'daily', lastmod: now },
      { url: '/#/Vehicles', priority: '0.9', changefreq: 'daily', lastmod: now },
      { url: '/#/Jobs', priority: '0.9', changefreq: 'daily', lastmod: now },
      { url: '/#/ShopsDirectory', priority: '0.8', changefreq: 'daily', lastmod: now },
      { url: '/#/Blog', priority: '0.8', changefreq: 'weekly', lastmod: now },
      { url: '/#/About', priority: '0.7', changefreq: 'monthly', lastmod: now },
      { url: '/#/Contact', priority: '0.7', changefreq: 'monthly', lastmod: now },
      { url: '/#/Pricing', priority: '0.7', changefreq: 'monthly', lastmod: now },
      { url: '/#/Terms', priority: '0.6', changefreq: 'monthly', lastmod: now },
      { url: '/#/Privacy', priority: '0.6', changefreq: 'monthly', lastmod: now },
      { url: '/#/SafetyPolicy', priority: '0.6', changefreq: 'monthly', lastmod: now },
      
      // Top City + Category Combinations (SEO-optimized)
      { url: '/#/Listings?city=Douala&listing_type=rent', priority: '0.9', changefreq: 'daily', lastmod: now },
      { url: '/#/Listings?city=Yaoundé&listing_type=rent', priority: '0.9', changefreq: 'daily', lastmod: now },
      { url: '/#/Listings?city=Douala&listing_type=sale&category=electronics', priority: '0.9', changefreq: 'daily', lastmod: now },
      { url: '/#/Listings?city=Douala&listing_type=job', priority: '0.9', changefreq: 'daily', lastmod: now },
      { url: '/#/Listings?city=Buea&listing_type=rent', priority: '0.8', changefreq: 'daily', lastmod: now },
      { url: '/#/Listings?city=Bamenda&listing_type=rent', priority: '0.8', changefreq: 'daily', lastmod: now },
      { url: '/#/Listings?category=agriculture', priority: '0.8', changefreq: 'daily', lastmod: now },
    ];
    
    // Generate XML with proper formatting
    let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
    xml += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n';
    
    // Add static pages
    staticPages.forEach(page => {
      xml += '  <url>\n';
      xml += `    <loc>${baseUrl}${page.url}</loc>\n`;
      xml += `    <lastmod>${page.lastmod.split('T')[0]}</lastmod>\n`;
      xml += `    <changefreq>${page.changefreq}</changefreq>\n`;
      xml += `    <priority>${page.priority}</priority>\n`;
      xml += '  </url>\n';
    });
    
    // Add active ads with lastmod
    ads.forEach(ad => {
      const lastmod = (ad.updated_date || ad.created_date).split('T')[0];
      xml += '  <url>\n';
      xml += `    <loc>${baseUrl}/#/AdDetails?id=${ad.id}</loc>\n`;
      xml += `    <lastmod>${lastmod}</lastmod>\n`;
      xml += `    <changefreq>weekly</changefreq>\n`;
      xml += `    <priority>0.8</priority>\n`;
      xml += '  </url>\n';
    });
    
    // Add vendor shops
    vendors.forEach(vendor => {
      const lastmod = (vendor.updated_date || vendor.created_date).split('T')[0];
      xml += '  <url>\n';
      xml += `    <loc>${baseUrl}/#/VendorShop?id=${vendor.id}</loc>\n`;
      xml += `    <lastmod>${lastmod}</lastmod>\n`;
      xml += `    <changefreq>weekly</changefreq>\n`;
      xml += `    <priority>0.7</priority>\n`;
      xml += '  </url>\n';
    });
    
    // Add blog posts
    posts.forEach(post => {
      const lastmod = (post.updated_date || post.created_date).split('T')[0];
      xml += '  <url>\n';
      xml += `    <loc>${baseUrl}/#/BlogPost?slug=${post.slug}</loc>\n`;
      xml += `    <lastmod>${lastmod}</lastmod>\n`;
      xml += `    <changefreq>monthly</changefreq>\n`;
      xml += `    <priority>0.7</priority>\n`;
      xml += '  </url>\n';
    });
    
    xml += '</urlset>';
    
    return new Response(xml, {
      status: 200,
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'public, max-age=3600', // Cache for 1 hour
        'X-Robots-Tag': 'all',
        'Access-Control-Allow-Origin': '*'
      }
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});
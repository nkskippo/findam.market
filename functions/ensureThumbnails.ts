import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    
    const { imageUrls, adId } = await req.json();

    if (!imageUrls || !Array.isArray(imageUrls)) {
      return Response.json({ error: 'Invalid imageUrls' }, { status: 400 });
    }

    const thumbnails = {
      thumb: [],  // 150px - for lists/grids
      medium: [], // 600px - for detail pages
      full: []    // 1200px - original compressed
    };

    // For each image, generate 3 sizes
    for (const url of imageUrls) {
      try {
        // In production, this would call an image processing service
        // For now, we'll use URL parameters if supported by storage provider
        
        // Supabase storage supports transformation via URL params
        const baseUrl = url.split('?')[0];
        
        thumbnails.thumb.push(`${baseUrl}?width=150&quality=80`);
        thumbnails.medium.push(`${baseUrl}?width=600&quality=85`);
        thumbnails.full.push(`${baseUrl}?width=1200&quality=90`);
        
      } catch (err) {
        console.error('Thumbnail generation failed for:', url, err);
        // Fallback to original
        thumbnails.thumb.push(url);
        thumbnails.medium.push(url);
        thumbnails.full.push(url);
      }
    }

    // Update ad with thumbnail URLs
    if (adId) {
      try {
        await base44.asServiceRole.entities.Ad.update(adId, {
          image_thumbnails: thumbnails
        });
      } catch (err) {
        console.error('Failed to update ad thumbnails:', err);
      }
    }

    return Response.json({
      success: true,
      thumbnails
    });

  } catch (error) {
    console.error('Thumbnail generation error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});
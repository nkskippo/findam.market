import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

/**
 * Background function to generate thumbnails for existing ads
 * Processes images and creates optimized 300px thumbnails
 */
Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    // Admin only
    if (user?.role !== 'admin') {
      return Response.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const { batch_size = 10 } = await req.json();

    // Fetch ads without thumbnails
    const ads = await base44.asServiceRole.entities.Ad.filter(
      { thumbnail_url: { $exists: false } },
      '-created_date',
      batch_size
    );

    const results = {
      processed: 0,
      success: 0,
      failed: 0,
      errors: []
    };

    for (const ad of ads) {
      results.processed++;
      
      try {
        const firstImage = ad.images?.[0] || ad.media?.[0]?.url;
        
        if (!firstImage) {
          results.failed++;
          continue;
        }

        // Fetch image
        const imageResponse = await fetch(firstImage);
        if (!imageResponse.ok) {
          results.errors.push(`Failed to fetch image for ad ${ad.id}`);
          results.failed++;
          continue;
        }

        const imageBlob = await imageResponse.blob();
        
        // Generate thumbnail (300x300, WebP)
        const thumbnail = await generateThumbnailFromBlob(imageBlob);
        
        // Upload thumbnail
        const thumbnailFile = new File([thumbnail], `thumb_${ad.id}.webp`, {
          type: 'image/webp'
        });
        
        const { file_url } = await base44.asServiceRole.integrations.Core.UploadFile({
          file: thumbnailFile
        });

        // Update ad with thumbnail URL
        await base44.asServiceRole.entities.Ad.update(ad.id, {
          thumbnail_url: file_url
        });

        results.success++;
      } catch (error) {
        results.errors.push(`Ad ${ad.id}: ${error.message}`);
        results.failed++;
      }
    }

    return Response.json({
      success: true,
      results,
      message: `Processed ${results.processed} ads: ${results.success} success, ${results.failed} failed`
    });
  } catch (error) {
    return Response.json({
      success: false,
      error: error.message
    }, { status: 500 });
  }
});

/**
 * Generate thumbnail from blob
 */
async function generateThumbnailFromBlob(blob) {
  const bitmap = await createImageBitmap(blob);
  
  // Calculate dimensions (max 300px)
  let width = bitmap.width;
  let height = bitmap.height;
  const maxSize = 300;
  
  if (width > maxSize || height > maxSize) {
    if (width > height) {
      height = (height / width) * maxSize;
      width = maxSize;
    } else {
      width = (width / height) * maxSize;
      height = maxSize;
    }
  }

  // Create canvas
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext('2d');
  ctx.drawImage(bitmap, 0, 0, width, height);

  // Convert to WebP blob
  return await canvas.convertToBlob({
    type: 'image/webp',
    quality: 0.75
  });
}
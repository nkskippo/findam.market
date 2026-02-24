// Placeholder image for missing ad images
export const PLACEHOLDER_IMAGE = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"%3E%3Crect fill="%23f1f5f9" width="400" height="400"/%3E%3Ctext x="50%" y="50%" text-anchor="middle" dy=".3em" font-family="system-ui" font-size="80" fill="%23cbd5e1"%3E📷%3C/text%3E%3C/svg%3E';

// Helper to get safe image URL
export const getSafeImageUrl = (url) => {
  if (!url || typeof url !== 'string') return PLACEHOLDER_IMAGE;
  if (url.trim() === '') return PLACEHOLDER_IMAGE;
  return url;
};

// Helper to get first image from various formats
export const getFirstImage = (ad) => {
  // Priority 1: Try thumbnail images first (optimized)
  if (ad.image_thumbnails?.thumb?.[0]) {
    return getSafeImageUrl(ad.image_thumbnails.thumb[0]);
  }
  
  // Priority 2: Try media array (new format)
  if (ad.media?.length > 0) {
    const imageMedia = ad.media.find(m => m.type === 'image');
    if (imageMedia?.url) return getSafeImageUrl(imageMedia.url);
    
    // If only video, use video thumbnail
    const videoMedia = ad.media.find(m => m.type === 'video');
    if (videoMedia && ad.video_thumbnail_url) {
      return getSafeImageUrl(ad.video_thumbnail_url);
    }
  }

  // Priority 3: Try images array (legacy format)
  if (ad.images?.length > 0) {
    return getSafeImageUrl(ad.images[0]);
  }

  // Priority 4: Try video thumbnail directly
  if (ad.video_thumbnail_url) {
    return getSafeImageUrl(ad.video_thumbnail_url);
  }

  // Fallback to placeholder
  return PLACEHOLDER_IMAGE;
};
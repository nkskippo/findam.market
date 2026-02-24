// Video thumbnail and validation utilities
export const PLACEHOLDER_IMAGE = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"%3E%3Crect width="400" height="300" fill="%23f3f4f6"/%3E%3Ctext x="50%25" y="50%25" font-size="48" fill="%23d1d5db" text-anchor="middle" dominant-baseline="middle"%3E📷%3C/text%3E%3C/svg%3E';

/**
 * Get the best thumbnail for a video
 * Priority: video_thumbnail_url → first image from images → first image from media → placeholder
 */
export function getVideoThumbnail(ad) {
  if (!ad) return PLACEHOLDER_IMAGE;
  
  // Has explicit video thumbnail
  if (ad.video_thumbnail_url) {
    return ad.video_thumbnail_url;
  }
  
  // Fall back to first image
  if (ad.images?.length > 0 && ad.images[0]) {
    return ad.images[0];
  }
  
  // Fall back to media array images
  if (ad.media?.length > 0) {
    const image = ad.media.find(m => m.type === 'image' && m.url);
    if (image?.url) {
      return image.url;
    }
  }
  
  return PLACEHOLDER_IMAGE;
}

/**
 * Validate if URL is a valid public video/image URL (not private services)
 * Returns true if valid, false if private/invalid
 */
export function isValidPublicUrl(url) {
  if (!url || typeof url !== 'string') return false;
  
  try {
    const urlObj = new URL(url);
    
    // Blocklist private services
    const privateServices = [
      'drive.google.com',
      'dropbox.com',
      'mega.nz',
      'mediafire.com',
      'whatsapp.com',
      'wa.me',
      'telegram',
      'viber.com',
      'signal.org'
    ];
    
    for (const service of privateServices) {
      if (urlObj.hostname.includes(service)) {
        console.warn(`[Video] Blocked private service URL: ${service}`);
        return false;
      }
    }
    
    // Allow base44, supabase, and common CDNs
    const allowedHosts = [
      'base44.app',
      'supabase.co',
      'cloudinary.com',
      'imgix.net',
      'cdn.jsdelivr.net',
      'imgur.com',
      'youtube.com',
      'youtu.be',
      'vimeo.com'
    ];
    
    const isAllowed = allowedHosts.some(host => urlObj.hostname.includes(host));
    
    // If not explicitly allowed, still allow if protocol is https
    return isAllowed || urlObj.protocol === 'https:';
  } catch (error) {
    console.warn('[Video] Invalid URL:', url, error);
    return false;
  }
}

/**
 * Validate video URL with HEAD request
 * Checks if URL is accessible and returns proper content type
 */
export async function validateVideoUrl(url) {
  if (!isValidPublicUrl(url)) {
    return { valid: false, reason: 'Private service or invalid URL' };
  }
  
  try {
    const response = await fetch(url, { method: 'HEAD' });
    
    if (!response.ok) {
      return { valid: false, reason: `HTTP ${response.status}` };
    }
    
    const contentType = response.headers.get('content-type') || '';
    const isVideo = contentType.includes('video');
    const isImage = contentType.includes('image');
    
    if (!isVideo && !isImage) {
      return { valid: false, reason: 'Invalid content type' };
    }
    
    return { valid: true, contentType };
  } catch (error) {
    console.warn('[Video] Validation fetch failed:', error);
    return { valid: false, reason: 'Network error' };
  }
}

/**
 * Get video URL if available and valid
 * Returns video URL or null
 */
export function getVideoUrl(ad) {
  if (!ad) return null;
  
  // Check media array for videos
  if (ad.media?.length > 0) {
    const video = ad.media.find(m => m.type === 'video' && m.url);
    if (video?.url && isValidPublicUrl(video.url)) {
      return video.url;
    }
  }
  
  // Check videos array
  if (ad.videos?.length > 0 && ad.videos[0] && isValidPublicUrl(ad.videos[0])) {
    return ad.videos[0];
  }
  
  return null;
}

/**
 * Check if ad has videos
 */
export function hasVideo(ad) {
  if (!ad) return false;
  return !!getVideoUrl(ad);
}

/**
 * Extract all videos from ad
 */
export function getAllVideos(ad) {
  if (!ad) return [];
  
  const videos = [];
  
  // From media array
  if (ad.media?.length > 0) {
    ad.media.forEach((m, idx) => {
      if (m.type === 'video' && m.url && isValidPublicUrl(m.url)) {
        videos.push({
          url: m.url,
          thumbnail: ad.video_thumbnail_url || getVideoThumbnail(ad),
          source: 'media'
        });
      }
    });
  }
  
  // From videos array
  if (ad.videos?.length > 0) {
    ad.videos.forEach((url, idx) => {
      if (url && isValidPublicUrl(url)) {
        videos.push({
          url,
          thumbnail: ad.video_thumbnail_url || getVideoThumbnail(ad),
          source: 'videos'
        });
      }
    });
  }
  
  return videos;
}

/**
 * Generate thumbnail from video file (extracts frame at given timestamp)
 * @param {File} videoFile - The video file
 * @param {number} timestamp - Time in seconds to extract frame (default 1 second)
 * @returns {Promise<Blob>} Thumbnail blob as JPEG
 */
export async function generateVideoThumbnail(videoFile, timestamp = 1) {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.onloadedmetadata = () => {
      video.currentTime = Math.min(timestamp, video.duration);
    };
    video.onseeked = () => {
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, 0, 0);
      canvas.toBlob(resolve, 'image/jpeg', 0.7);
    };
    video.onerror = reject;
    video.src = URL.createObjectURL(videoFile);
  });
}

/**
 * Upload video thumbnail blob to server
 * @param {Blob} thumbBlob - Thumbnail blob
 * @param {string} videoName - Original video filename
 * @param {object} base44 - Base44 SDK instance
 * @returns {Promise<string>} Thumbnail URL
 */
export async function uploadVideoThumbnail(thumbBlob, videoName, base44) {
  try {
    const file = new File([thumbBlob], videoName.replace(/\.[^.]+$/, '_thumb.jpg'), { 
      type: 'image/jpeg' 
    });
    const { file_url } = await base44.integrations.Core.UploadFile({ file });
    return file_url;
  } catch (error) {
    console.error('Failed to upload video thumbnail:', error);
    return null;
  }
}
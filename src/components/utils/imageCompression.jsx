/**
 * Compress an image file before upload with WebP support
 * @param {File} file - The image file to compress
 * @param {Object} options - Compression options
 * @returns {Promise<File>} - Compressed image file
 */
export async function compressImage(file, options = {}) {
  const {
    maxWidth = 1200,
    maxHeight = 1200,
    quality = 0.8,
    maxSizeMB = 2.5,
    useWebP = true
  } = options;

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      const img = new Image();
      
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let { width, height } = img;

        // Calculate new dimensions
        if (width > maxWidth || height > maxHeight) {
          if (width > height) {
            height = (height / width) * maxWidth;
            width = maxWidth;
          } else {
            width = (width / height) * maxHeight;
            height = maxHeight;
          }
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        // Convert to blob - use WebP for better compression
        const format = useWebP && canvas.toBlob ? 'image/webp' : 'image/jpeg';
        const extension = format === 'image/webp' ? '.webp' : '.jpg';
        
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('Canvas conversion failed'));
              return;
            }

            // Check if compression achieved target size
            const compressedSizeMB = blob.size / (1024 * 1024);
            
            // If still too large and quality can be reduced further, try again
            if (compressedSizeMB > maxSizeMB && quality > 0.5) {
              compressImage(file, {
                ...options,
                quality: quality - 0.1
              }).then(resolve).catch(reject);
              return;
            }

            // Create new file from blob
            const fileName = file.name.replace(/\.[^/.]+$/, extension);
            const compressedFile = new File([blob], fileName, {
              type: format,
              lastModified: Date.now()
            });

            const originalSizeMB = file.size / (1024 * 1024);
            const savedPercent = Math.round((1 - blob.size / file.size) * 100);
            
            console.log(`✅ ${originalSizeMB.toFixed(2)}MB → ${compressedSizeMB.toFixed(2)}MB (${savedPercent}% saved, ${format})`);
            
            resolve(compressedFile);
          },
          format,
          quality
        );
      };

      img.onerror = () => reject(new Error('Image load failed'));
      img.src = e.target.result;
    };

    reader.onerror = () => reject(new Error('File read failed'));
    reader.readAsDataURL(file);
  });
}

/**
 * Generate a thumbnail for card displays
 * @param {File} file - The image file
 * @returns {Promise<File>} - Thumbnail file
 */
export async function generateThumbnail(file) {
  return compressImage(file, {
    maxWidth: 300,
    maxHeight: 300,
    quality: 0.75,
    maxSizeMB: 0.1,
    useWebP: true
  });
}

/**
 * Compress multiple images with thumbnail generation
 * @param {File[]} files - Array of image files
 * @param {Function} onProgress - Progress callback
 * @param {Object} options - { generateThumbnails: boolean }
 * @returns {Promise<Object>} - { fullSize: File[], thumbnails: File[] }
 */
export async function compressImages(files, onProgress, options = {}) {
  const { generateThumbnails = false } = options;
  const compressed = [];
  const thumbnails = [];
  
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    
    // Skip if not an image
    if (!file.type.startsWith('image/')) {
      compressed.push(file);
      if (generateThumbnails) thumbnails.push(file);
      continue;
    }

    try {
      // Compress full-size image
      const compressedFile = await compressImage(file);
      compressed.push(compressedFile);
      
      // Generate thumbnail for card displays
      if (generateThumbnails) {
        const thumbnail = await generateThumbnail(file);
        thumbnails.push(thumbnail);
      }
      
      if (onProgress) {
        onProgress(i + 1, files.length);
      }
    } catch (error) {
      console.error('Compression failed for', file.name, error);
      // Use original if compression fails
      compressed.push(file);
      if (generateThumbnails) thumbnails.push(file);
    }
  }
  
  return generateThumbnails 
    ? { fullSize: compressed, thumbnails }
    : compressed;
}
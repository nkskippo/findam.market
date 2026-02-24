import React, { useState, useEffect, useMemo } from 'react';
import { Camera, X, Loader2, Video } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { base44 } from '@/api/base44Client';
import { getCities, getTowns, getQuarters } from '@/components/utils/locationData';
import { validateAdPost, checkRateLimit, validateCameroonPhone, checkSpamContent } from '@/components/utils/SpamProtection';
import { useLanguage } from '@/components/language/LanguageProvider';
import { compressImages } from '@/components/utils/imageCompression';
import { generateVideoThumbnail, uploadVideoThumbnail } from '@/components/utils/videoThumbnail';
import { toast } from 'sonner';
import DealSelector from '@/components/forms/DealSelector';
import { useQuery } from '@tanstack/react-query';
import { fetchCategories, getMainCategories, getSubcategories } from '@/components/utils/categoryHelper';
import { getDirectCategories, KIDS_FAMILY_CATEGORIES, REAL_ESTATE_CATEGORIES } from '@/components/utils/listingCategoryOptions';

const DEBUG = false; // Set to true for debugging

// Map listing_type to category type
const listingTypeToCategory = {
  sale: 'buy',
  rent: 'real_estate',
  service: 'services',
  job: 'jobs',
  kids: 'kids'
};

export default function AdForm({ ad, onSubmit, isLoading }) {
  const { t } = useLanguage();
  const [formStartTime] = useState(Date.now());
  
  const [formData, setFormData] = useState({
    title: ad?.title || '',
    listing_type: ad?.listing_type || 'sale',
    category_id: ad?.category_id || '',
    subcategory_id: ad?.subcategory_id || '',
    category_slug: ad?.category_slug || '',
    category: ad?.category || '',
    subcategory: ad?.subcategory || '',
    price: ad?.price || '',
    price_negotiable: ad?.price_negotiable || false,
    product_condition: ad?.product_condition || '',
    product_quantity: ad?.product_quantity || '',
    delivery_available: ad?.delivery_available || false,
    product_brand: ad?.product_brand || '',
    is_wholesale: ad?.is_wholesale || false,
    property_rental_period: ad?.property_rental_period || '',
    property_size: ad?.property_size || '',
    property_bedrooms: ad?.property_bedrooms || '',
    property_bathrooms: ad?.property_bathrooms || '',
    property_parking_available: ad?.property_parking_available || false,
    vehicle_make: ad?.vehicle_make || '',
    vehicle_model: ad?.vehicle_model || '',
    vehicle_transmission: ad?.vehicle_transmission || '',
    vehicle_insurance_included: ad?.vehicle_insurance_included || false,
    service_business_name: ad?.service_business_name || '',
    service_coverage_area: ad?.service_coverage_area || '',
    service_availability: ad?.service_availability || '',
    service_experience: ad?.service_experience || '',
    service_years_experience: ad?.service_years_experience || '',
    job_company_name: ad?.job_company_name || '',
    job_type: ad?.job_type || '',
    job_salary: ad?.job_salary || '',
    job_application_email: ad?.job_application_email || '',
    job_deadline: ad?.job_deadline || '',
    city: ad?.city || '',
    town: ad?.town || '',
    quarter: ad?.quarter || '',
    description: ad?.description || '',
    whatsapp: ad?.whatsapp || '',
    phone: ad?.phone || '',
    images: ad?.images || [],
    media: ad?.media || [],
    urgency_label: ad?.urgency_label || '',
    is_valentine: ad?.is_valentine || false,
    valentine_discount: ad?.valentine_discount || '',
    is_deal: ad?.is_deal || false,
    deal_type: ad?.deal_type || '',
    deal_text: ad?.deal_text || '',
    original_price: ad?.original_price || '',
    discount_price: ad?.discount_price || '',
    discount_percentage: ad?.discount_percentage || '',
    deal_end_date: ad?.deal_end_date || ''
  });
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({ current: 0, total: 0 });
  const [errors, setErrors] = useState({});

  const cities = getCities();
  const towns = getTowns(formData.city);
  const quarters = getQuarters(formData.city, formData.town);

  // Fetch all categories
  const { data: allCategories = [], isLoading: categoriesLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: () => fetchCategories(false),
    staleTime: 10 * 60 * 1000, // 10 minutes
    cacheTime: 30 * 60 * 1000 // 30 minutes
  });

  // Get main categories for current listing type
  const categoryType = listingTypeToCategory[formData.listing_type] || 'buy';
  const isDirectCategory = formData.listing_type === 'kids' || formData.listing_type === 'rent';
  const directCategories = isDirectCategory ? getDirectCategories(formData.listing_type) : [];
  const dbMainCategories = getMainCategories(allCategories, categoryType);
  
  // Map direct slug → DB category (by slug first, then name)
  const directSlugToDb = React.useMemo(() => {
    const map = new Map();
    for (const dc of directCategories) {
      const match =
        allCategories.find(c => c.slug === dc.slug) ||
        allCategories.find(c => c.name?.toLowerCase() === dc.name?.toLowerCase()) ||
        allCategories.find(c => dc.name?.toLowerCase().includes(c.name?.toLowerCase()));
      if (match) map.set(dc.slug, match);
    }
    return map;
  }, [directCategories, allCategories]);

  // Always derive selected category from DB id
  const selectedCategory = React.useMemo(
    () => allCategories.find(c => c.id === formData.category_id) || null,
    [allCategories, formData.category_id]
  );

  // Subcategories work for all types based on DB id
  const subcategories = React.useMemo(() => {
    return formData.category_id
      ? getSubcategories(allCategories, formData.category_id)
      : [];
  }, [formData.category_id, allCategories]);

  // Display category ID: slug for direct (UI), id for others
  const displayCategoryId = React.useMemo(() => {
    if (!isDirectCategory) return formData.category_id;
    // show slug in UI if possible
    const found = [...directSlugToDb.entries()].find(([, db]) => db.id === formData.category_id);
    return found?.[0] || '';
  }, [isDirectCategory, formData.category_id, directSlugToDb]);

  const handleChange = (field, value) => {
    if (field === 'listing_type') {
      // Reset category and subcategory when listing_type changes
      setFormData(prev => ({ ...prev, [field]: value, category_id: '', subcategory_id: '', direct_category: '', category_slug: '', category: '', subcategory: '' }));
    } else if (field === 'category_id') {
      // value may be slug (direct) or db id (normal)
      let dbCat = null;
      let slug = '';

      if (isDirectCategory) {
        // For direct categories: value is the slug
        slug = value;
        dbCat = directSlugToDb.get(value) || null;
      } else {
        // For DB categories: value is the ID
        dbCat = allCategories.find(c => c.id === value) || null;
      }

      setFormData(prev => ({
        ...prev,
        category_id: dbCat?.id || '',           // DB ID only (empty for direct)
        direct_category: slug,                  // Slug for direct categories
        category_slug: slug,                    // Keep for backward compat
        category: dbCat?.name || prev.category,
        subcategory_id: '',
        subcategory: ''
      }));
    } else if (field === 'subcategory_id') {
      const sub = allCategories.find(c => c.id === value);
      setFormData(prev => ({ ...prev, subcategory_id: value, subcategory: sub?.name || '' }));
    } else if (field === 'city') {
      setFormData(prev => ({ ...prev, [field]: value, town: '', quarter: '' }));
    } else if (field === 'town') {
      setFormData(prev => ({ ...prev, [field]: value, quarter: '' }));
    } else {
      setFormData(prev => ({ ...prev, [field]: value }));
    }
  };



  const handleMediaUpload = async (e) => {
    const files = Array.from(e.target.files);
    
    // Rate limit check for uploads
    try {
      const rateLimitCheck = await base44.functions.invoke('rateLimitCheck', {
        action: 'upload_image'
      });
      
      if (!rateLimitCheck.data.allowed) {
        toast.error(rateLimitCheck.data.error || 'Upload limit exceeded. Maximum 15 images per hour.');
        return;
      }
    } catch (err) {
      console.warn('[AdForm] Rate limit check failed, continuing:', err);
    }
    
    // Validate max images
    if (formData.media.length + files.length > 6) {
      toast.error('Maximum 6 photos/videos allowed');
      return;
    }
    
    // Validate file sizes
    const maxImageSize = 5 * 1024 * 1024; // 5MB
    const maxVideoSize = 20 * 1024 * 1024; // 20MB
    
    for (const file of files) {
      if (file.type.startsWith('image/') && file.size > maxImageSize) {
        toast.error(`${file.name} is too large (max 5MB for images)`);
        return;
      }
      if (file.type.startsWith('video/') && file.size > maxVideoSize) {
        toast.error(`${file.name} is too large (max 20MB for videos)`);
        return;
      }
    }

    setUploading(true);
    setUploadProgress({ current: 0, total: files.length });
    const newMedia = [...formData.media];

    try {
      // Separate images and videos
      const images = files.filter(f => f.type.startsWith('image/'));
      const videos = files.filter(f => f.type.startsWith('video/'));
      
      // Validate video size (max 20MB)
      for (const video of videos) {
        if (video.size > 20 * 1024 * 1024) {
          toast.error(`${video.name} is too large (max 20MB for videos)`);
          setUploading(false);
          return;
        }
      }
      
      // Compress images before upload with WebP
      let processedImages = images;
      if (images.length > 0) {
        const compressToast = toast.loading('📦 Compressing images...');
        processedImages = await compressImages(images, (current, total) => {
          setUploadProgress({ current, total: files.length });
        });
        toast.dismiss(compressToast);
      }
      
      const allFiles = [...processedImages, ...videos];
      
      // Upload with progress
      const uploadToast = toast.loading('📤 Uploading...');
      let videoThumbnail = null;
      
      for (let i = 0; i < allFiles.length; i++) {
        const file = allFiles[i];
        setUploadProgress({ current: i + 1, total: allFiles.length });
        
        const { file_url } = await base44.integrations.Core.UploadFile({ file });
        const type = file.type.startsWith('video/') ? 'video' : 'image';
        newMedia.push({ url: file_url, type });
        
        // Generate thumbnail for first video
        if (type === 'video' && !videoThumbnail) {
          try {
            const thumbBlob = await generateVideoThumbnail(file, 1);
            videoThumbnail = await uploadVideoThumbnail(thumbBlob, file.name, base44);
          } catch (thumbError) {
            console.warn('Failed to generate video thumbnail:', thumbError);
          }
        }
      }
      toast.dismiss(uploadToast);
      
      // Generate thumbnails for images
      const imageUrls = newMedia.filter(m => m.type === 'image').map(m => m.url);
      if (imageUrls.length > 0) {
        try {
          await base44.functions.invoke('ensureThumbnails', {
            imageUrls,
            adId: null
          });
        } catch (err) {
          console.warn('Thumbnail generation failed:', err);
        }
      }
      
      setFormData(prev => ({ 
        ...prev, 
        media: newMedia,
        video_thumbnail_url: videoThumbnail || prev.video_thumbnail_url
      }));
      toast.success(`✅ ${files.length} file${files.length > 1 ? 's' : ''} uploaded`);
    } catch (error) {
      console.error('Upload error:', error);
      toast.error('Failed to upload media');
    } finally {
      setUploading(false);
      setUploadProgress({ current: 0, total: 0 });
    }
  };

  const removeMedia = (index) => {
    setFormData(prev => ({
      ...prev,
      media: prev.media.filter((_, i) => i !== index)
    }));
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    
    console.log('[AdForm] 🔴 STEP 1: CLICKED - Form submit button clicked');
    toast.loading('Validating form...', { id: 'ad-form-progress' });
    
    // Clear previous errors
    setErrors({});
    const newErrors = {};
    
    // Validate required fields
    console.log('[AdForm] 🔴 STEP 2: VALIDATING - Checking required fields...');
    
    // Get current user first to check accountType
    console.log('[AdForm] 🔴 STEP 2A: ACCOUNT_CHECK - Checking account type restrictions...');
    let currentUser = null;
    try {
      currentUser = await base44.auth.me();
      console.log('[AdForm] ✅ User account type:', currentUser.accountType);
      
      // Check account type restrictions
      const accountType = currentUser.accountType || 'personal';
      
      if (accountType === 'business_seller' && formData.listing_type !== 'sale') {
        newErrors.listing_type = 'You can only post Product listings. Switch to Business Premium in Profile settings to post services.';
        console.log('[AdForm] ❌ Account type restriction: Business Seller cannot post non-product listings');
      } else if (accountType === 'service_provider' && formData.listing_type !== 'service') {
        newErrors.listing_type = 'You can only post Service listings. Switch to Business Premium in Profile settings to post products.';
        console.log('[AdForm] ❌ Account type restriction: Service Provider cannot post non-service listings');
      } else if (accountType === 'business_seller' || accountType === 'service_provider') {
        // Allowed types
        console.log('[AdForm] ✅ Account type allows this listing type');
      }
      
      if (Object.keys(newErrors).length > 0) {
        setErrors(newErrors);
        toast.error(newErrors.listing_type, { id: 'ad-form-progress', duration: 5000 });
        return;
      }
    } catch (e) {
      console.warn('[AdForm] Could not check account type, continuing...');
    }
    
    // Image required (unless editing)
    if (!ad && formData.media.length === 0) {
      newErrors.media = 'Please upload at least one photo or video';
      console.log('[AdForm] ❌ Validation failed: No media');
    }
    
    if (!formData.title || formData.title.length < 5) {
      newErrors.title = 'Title must be at least 5 characters';
      console.log('[AdForm] ❌ Validation failed: Title too short');
    }
    
    if (!formData.listing_type) {
      newErrors.listing_type = 'Please select a listing type';
      console.log('[AdForm] ❌ Validation failed: No listing type');
    }
    
    // For direct categories (rent/kids): require direct_category; for DB categories: require category_id
    const isDirectMode = formData.listing_type === 'rent' || formData.listing_type === 'kids';
    if (isDirectMode && !formData.direct_category) {
      newErrors.category_id = 'Please select a category';
      if (DEBUG) console.log('[AdForm] ❌ Validation failed: No direct_category');
      toast.error('Please select a category');
    } else if (!isDirectMode && !formData.category_id) {
      newErrors.category_id = 'Please select a category';
      if (DEBUG) console.log('[AdForm] ❌ Validation failed: No category_id');
      toast.error('Please select a category');
    }
    
    // Subcategory required only if it has subcategories (NOT for kids/rent)
    if (!formData.subcategory_id && !isDirectMode && subcategories.length > 0) {
      newErrors.subcategory_id = 'Please select a subcategory';
      if (DEBUG) console.log('[AdForm] ❌ Validation failed: No subcategory');
      toast.error('Please select a subcategory');
    }
    
    if (!formData.city) {
      newErrors.city = 'Please select a city';
      console.log('[AdForm] ❌ Validation failed: No city');
    }
    
    if (!formData.description || formData.description.length < 20) {
      newErrors.description = `Description must be at least 20 characters (current: ${formData.description?.length || 0})`;
      console.log('[AdForm] ❌ Validation failed: Description too short');
    } else if (formData.description.length < 50) {
      // Soft warning for short descriptions
      toast.warning('💡 Tip: Longer descriptions (50+ characters) get more responses!', { duration: 4000 });
    }
    
    if (!formData.whatsapp) {
      newErrors.whatsapp = 'WhatsApp number is required';
      console.log('[AdForm] ❌ Validation failed: No WhatsApp');
    } else if (!validateCameroonPhone(formData.whatsapp)) {
      newErrors.whatsapp = 'Invalid phone number format';
      console.log('[AdForm] ❌ Validation failed: Invalid WhatsApp format');
    }
    
    // Show errors if any
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      console.log('[AdForm] ❌ VALIDATION FAILED:', Object.keys(newErrors));
      
      // Scroll to first error
      const firstErrorField = Object.keys(newErrors)[0];
      const errorElement = document.getElementById(firstErrorField) || 
                          document.querySelector(`[data-error="${firstErrorField}"]`);
      if (errorElement) {
        errorElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      
      toast.error(`⚠️ ${newErrors[firstErrorField]}`, { id: 'ad-form-progress' });
      return;
    }
    
    console.log('[AdForm] ✅ STEP 2 COMPLETE: Validation passed');
    toast.loading('Checking user...', { id: 'ad-form-progress' });
    
    // Get current user
    console.log('[AdForm] 🔴 STEP 3: USER_CHECK - Fetching current user...');
    let userId = 'anonymous';
    try {
      currentUser = await base44.auth.me();
      userId = currentUser.id;
      console.log('[AdForm] ✅ User authenticated:', {
        id: currentUser.id,
        account_type: currentUser.account_type,
        shop_enabled: currentUser.shop_enabled
      });
    } catch (e) {
      console.error('[AdForm] ❌ User not authenticated:', e);
      toast.error('Please login to post ads', { id: 'ad-form-progress' });
      return;
    }
    
    // Rate limiting check (skip for edits)
    console.log('[AdForm] 🔴 STEP 4: RATE_LIMIT - Checking submission frequency...');
    if (!ad && !checkRateLimit('post_ad', userId, 3, 300000)) {
      console.log('[AdForm] ❌ Rate limit exceeded');
      toast.error('Too many submissions. Please wait a few minutes.', { id: 'ad-form-progress' });
      return;
    }
    
    // Spam checks
    console.log('[AdForm] 🔴 STEP 5: SPAM_CHECK - Validating content...');
    if (!checkSpamContent(formData.title + ' ' + formData.description)) {
      console.log('[AdForm] ❌ Spam detected');
      toast.error('Content contains spam patterns', { id: 'ad-form-progress' });
      return;
    }
    
    console.log('[AdForm] ✅ All validation checks passed');
    toast.loading('Preparing data...', { id: 'ad-form-progress' });
    
    const payload = {
      ...formData,
      // For direct categories: clear DB IDs, set direct_category slug
      // For DB categories: clear direct_category
      ...(isDirectMode && { category_id: '', subcategory_id: '' }),
      ...(!isDirectMode && { direct_category: '' }),
      price: formData.price ? Number(formData.price) : null,
      product_quantity: formData.product_quantity ? Number(formData.product_quantity) : undefined,
      property_size: formData.property_size ? Number(formData.property_size) : undefined,
      property_bedrooms: formData.property_bedrooms ? Number(formData.property_bedrooms) : undefined,
      property_bathrooms: formData.property_bathrooms ? Number(formData.property_bathrooms) : undefined,
      service_years_experience: formData.service_years_experience ? Number(formData.service_years_experience) : undefined,
      job_salary: formData.job_salary ? Number(formData.job_salary) : undefined,
      valentine_discount: formData.valentine_discount && formData.is_valentine 
        ? Number(formData.valentine_discount) 
        : undefined,
      original_price: formData.original_price ? Number(formData.original_price) : undefined,
      discount_price: formData.discount_price ? Number(formData.discount_price) : undefined,
      discount_percentage: formData.discount_percentage ? Number(formData.discount_percentage) : undefined
    };

    // Remove undefined/empty fields to prevent validation errors
    Object.keys(payload).forEach(key => {
      if (payload[key] === undefined || payload[key] === '' || payload[key] === null) {
        delete payload[key];
      }
    });
    
    console.log('[AdForm] 🔴 STEP 6: PAYLOAD_READY - Final payload:', {
      listing_type: payload.listing_type,
      city: payload.city,
      media_count: payload.media?.length,
      has_price: !!payload.price,
      category: payload.category,
      subcategory: payload.subcategory
    });
    
    console.log('[AdForm] 📦 FULL PAYLOAD:', JSON.stringify(payload, null, 2));
    
    console.log('[AdForm] 🔴 STEP 7: CALLING_SUBMIT - Calling onSubmit handler...');
    toast.loading('Saving draft...', { id: 'ad-form-progress' });
    
    try {
      console.log('[AdForm] 📤 Calling onSubmit with payload...');
      await onSubmit(payload);
      console.log('[AdForm] ✅ STEP 7 COMPLETE: onSubmit completed successfully');
      toast.dismiss('ad-form-progress');
    } catch (error) {
      console.error('[AdForm] ❌ STEP 7 FAILED:', error);
      console.error('[AdForm] Error stack:', error.stack);
      toast.error(`Failed to submit: ${error.message}`, { id: 'ad-form-progress', duration: 5000 });
    }
  };

  return (
    <form onSubmit={handleFormSubmit} className="space-y-6">
      {/* Media (Photos & Videos) */}
      <div data-error="media">
        <Label className="text-sm font-medium">
          Photos <span className="text-red-500">*</span>
          <span className="ml-2 text-xs text-slate-500">
            ({formData.media.length}/6) - First photo is the main image
          </span>
        </Label>
        {errors.media && <p className="text-sm text-red-500 mt-1">{errors.media}</p>}
        <div className={`mt-2 grid grid-cols-3 gap-3 ${errors.media ? 'ring-2 ring-red-300 rounded-xl p-2' : ''}`}>
          {formData.media.map((item, index) => (
            <div key={index} className="relative aspect-square rounded-xl overflow-hidden bg-slate-100">
              {item.type === 'video' ? (
                <>
                  <video src={item.url} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                    <Video className="w-8 h-8 text-white" />
                  </div>
                </>
              ) : (
                <img src={item.url} alt="" className="w-full h-full object-cover" />
              )}
              <button
                type="button"
                onClick={() => removeMedia(index)}
                className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
          {formData.media.length < 6 && (
            <label className="aspect-square rounded-xl border-2 border-dashed border-slate-300 flex flex-col items-center justify-center cursor-pointer hover:border-emerald-500 hover:bg-emerald-50 transition-colors">
              {uploading ? (
                <div className="text-center px-2">
                  <Loader2 className="w-8 h-8 text-emerald-500 animate-spin mx-auto mb-2" />
                  {uploadProgress.total > 0 && (
                    <>
                      <div className="text-xs font-medium text-slate-600 mb-1">
                        Uploading {uploadProgress.current}/{uploadProgress.total}
                      </div>
                      <div className="w-full bg-slate-200 rounded-full h-1.5">
                        <div 
                          className="bg-emerald-600 h-1.5 rounded-full transition-all"
                          style={{ width: `${(uploadProgress.current / uploadProgress.total) * 100}%` }}
                        />
                      </div>
                    </>
                  )}
                </div>
              ) : (
                <>
                  <div className="flex gap-2 mb-2">
                    <Camera className="w-6 h-6 text-slate-400" />
                  </div>
                  <span className="text-xs text-slate-500 text-center">Add Photo</span>
                </>
              )}
              <input
                type="file"
                accept="image/*,video/*"
                multiple
                onChange={handleMediaUpload}
                className="hidden"
                disabled={uploading}
              />
            </label>
          )}
        </div>
        <p className="text-xs text-slate-500 mt-2">
          💡 Upload 1-6 photos/videos (max 5MB per image, 20MB per video). Images auto-compressed to WebP format.
        </p>
      </div>

      {/* Title */}
      <div>
        <Label htmlFor="title">Title <span className="text-red-500">*</span></Label>
        <Input
          id="title"
          value={formData.title}
          onChange={(e) => handleChange('title', e.target.value)}
          placeholder="e.g., 2 Bedroom Apartment in Bonamoussadi"
          className={`mt-2 ${errors.title ? 'border-red-500' : ''}`}
          required
        />
        {errors.title && <p className="text-sm text-red-500 mt-1">{errors.title}</p>}
      </div>

      {/* Listing Type */}
      <div>
        <Label>Listing Type <span className="text-red-500">*</span></Label>
        <Select
          value={formData.listing_type}
          onValueChange={(value) => handleChange('listing_type', value)}
        >
          <SelectTrigger className="mt-2">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="sale">🛍️ BUY (Products for Sale)</SelectItem>
            <SelectItem value="rent">🏠 RENT (Property Rentals)</SelectItem>
            <SelectItem value="service">🧰 SERVICES (Hire Professionals)</SelectItem>
            <SelectItem value="job">💼 JOBS (Find Work)</SelectItem>
            <SelectItem value="kids">👨‍👩‍👧 KIDS & FAMILY</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Category - Dynamic from database or direct categories */}
      <div>
       <Label htmlFor="category_id">Category <span className="text-red-500">*</span></Label>
       {categoriesLoading ? (
         <div className="mt-2 h-10 flex items-center justify-center border rounded-lg bg-slate-50">
           <Loader2 className="w-4 h-4 animate-spin text-slate-400" />
         </div>
       ) : (isDirectCategory && directCategories.length === 0) || (!isDirectCategory && dbMainCategories.length === 0) ? (
         <div className="mt-2 p-3 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-800">
           No categories found for this listing type. Please refresh the page.
         </div>
       ) : (
         <Select
           value={isDirectCategory ? (formData.direct_category || '') : (formData.category_id || '')}
           onValueChange={(value) => handleChange('category_id', value)}
         >
           <SelectTrigger className={`mt-2 ${errors.category_id ? 'border-red-500' : ''}`}>
             <SelectValue placeholder="Select category" />
           </SelectTrigger>
           <SelectContent>
             {isDirectCategory ? (
               directCategories.map((cat) => (
                 <SelectItem key={cat.slug} value={cat.slug}>
                   {cat.icon && `${cat.icon} `}{cat.name}
                 </SelectItem>
               ))
             ) : (
               dbMainCategories.map((cat) => (
                 <SelectItem key={cat.id} value={cat.id}>
                   {cat.icon && `${cat.icon} `}{cat.name}
                 </SelectItem>
               ))
             )}
           </SelectContent>
         </Select>
       )}
       {errors.category_id && <p className="text-sm text-red-500 mt-1">{errors.category_id}</p>}
      </div>

      {/* Subcategory - Optional for Kids & Family */}
      {formData.category_id && subcategories.length > 0 && (
        <div>
          <Label htmlFor="subcategory_id">Subcategory {formData.listing_type !== 'kids' && <span className="text-red-500">*</span>}</Label>
          <Select
            value={formData.subcategory_id}
            onValueChange={(value) => handleChange('subcategory_id', value)}
          >
            <SelectTrigger className={`mt-2 ${errors.subcategory_id ? 'border-red-500' : ''}`}>
              <SelectValue placeholder="Select subcategory" />
            </SelectTrigger>
            <SelectContent>
              {subcategories.map((sub) => (
                <SelectItem key={sub.id} value={sub.id}>{sub.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.subcategory_id && <p className="text-sm text-red-500 mt-1">{errors.subcategory_id}</p>}
          {formData.listing_type === 'kids' && (
            <p className="text-xs text-slate-500 mt-1">💡 Optional - use the main category if no specific subcategory applies</p>
          )}
        </div>
      )}

      {/* No subcategories message */}
      {formData.category_id && subcategories.length === 0 && !isDirectCategory && (
       <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-800">
         ✅ No subcategories needed. Your "{selectedCategory?.name || 'category'}" listing is ready to post.
       </div>
      )}

      {/* Price & Condition */}
      {formData.listing_type !== 'job' && (formData.listing_type === 'sale' || (formData.listing_type === 'service' && formData.category !== 'agriculture')) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="price">Price (CFA){formData.listing_type === 'rent' ? ' per month' : ''} <span className="text-red-500">*</span></Label>
            <div className="flex gap-3 mt-2">
              <Input
                id="price"
                type="number"
                value={formData.price}
                onChange={(e) => handleChange('price', e.target.value)}
                placeholder={formData.listing_type === 'rent' ? 'Monthly rent' : 'Enter price'}
                className="flex-1"
                required
              />
              <label className="flex items-center gap-2 text-sm whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={formData.price_negotiable}
                  onChange={(e) => handleChange('price_negotiable', e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-emerald-600"
                />
                Negotiable
              </label>
            </div>
          </div>
          {formData.listing_type === 'sale' && (
            <div>
              <Label>Condition</Label>
              <Select value={formData.product_condition} onValueChange={(v) => handleChange('product_condition', v)}>
                <SelectTrigger className="mt-2">
                  <SelectValue placeholder="Select condition" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="new">✨ New</SelectItem>
                  <SelectItem value="used">📦 Used</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
        </div>
      )}

      {/* SERVICES - Starting Price (Optional) */}
      {formData.listing_type === 'service' && formData.category !== 'agriculture' && (
        <div>
          <Label htmlFor="price">Starting Price (Optional)</Label>
          <Input
            id="price"
            type="number"
            value={formData.price}
            onChange={(e) => handleChange('price', e.target.value)}
            placeholder="Starting price in CFA"
            className="mt-2"
          />
          <p className="text-xs text-slate-500 mt-1">💡 Leave empty if price varies based on service</p>
        </div>
      )}

      {/* AGRICULTURE - Flexible Price (Product or Service) */}
      {formData.category === 'agriculture' && (
        <div className="bg-green-50 border border-green-200 rounded-xl p-4 space-y-4">
          <h3 className="font-semibold text-green-900 flex items-center gap-2">
            🌾 Agriculture & Livestock Details
          </h3>
          <div>
            <Label htmlFor="price">
              Price (CFA) {formData.subcategory !== 'Farm Services' && <span className="text-red-500">*</span>}
            </Label>
            <Input
              id="price"
              type="number"
              value={formData.price}
              onChange={(e) => handleChange('price', e.target.value)}
              placeholder={
                formData.subcategory === 'Livestock' ? 'Price per animal' :
                formData.subcategory === 'Eggs (Bulk & Retail)' ? 'Price per crate/dozen' :
                formData.subcategory === 'Fish Farming' ? 'Price per kg' :
                formData.subcategory === 'Crops & Produce' ? 'Price per kg/bag' :
                formData.subcategory === 'Farm Inputs' ? 'Price per unit' :
                formData.subcategory === 'Farm Equipment' ? 'Price or rental rate' :
                'Starting price (optional for services)'
              }
              className="mt-2 bg-white"
              required={formData.subcategory !== 'Farm Services'}
            />
            <p className="text-xs text-slate-500 mt-1">
              {formData.subcategory === 'Farm Services' 
                ? '💡 Optional for farm services (e.g., plowing, harvesting)'
                : '💡 Specify unit price clearly in description (per kg, per crate, per animal, etc.)'
              }
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="product_quantity">Quantity Available</Label>
              <Input
                id="product_quantity"
                type="number"
                min="1"
                value={formData.product_quantity}
                onChange={(e) => handleChange('product_quantity', e.target.value)}
                placeholder={
                  formData.subcategory === 'Livestock' ? 'Number of animals' :
                  formData.subcategory === 'Eggs (Bulk & Retail)' ? 'Number of crates' :
                  formData.subcategory === 'Fish Farming' ? 'Kg available' :
                  'Quantity'
                }
                className="mt-2 bg-white"
              />
            </div>
            
            <div className="flex items-end">
              <label className="flex items-center gap-2 h-9 text-sm">
                <input
                  type="checkbox"
                  checked={formData.delivery_available}
                  onChange={(e) => handleChange('delivery_available', e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-green-600"
                />
                🚗 Delivery Available
              </label>
            </div>
          </div>
        </div>
      )}

      {/* BUY (Products) Additional Fields */}
      {formData.listing_type === 'sale' && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 space-y-4">
          <h3 className="font-semibold text-emerald-900 flex items-center gap-2">
            🛍️ Product Details (BUY Listings Only)
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="product_quantity">Quantity Available</Label>
              <Input
                id="product_quantity"
                type="number"
                min="1"
                value={formData.product_quantity}
                onChange={(e) => handleChange('product_quantity', e.target.value)}
                placeholder="e.g., 10"
                className="mt-2 bg-white"
              />
            </div>
            
            <div>
              <Label htmlFor="product_brand">Brand</Label>
              <Input
                id="product_brand"
                value={formData.product_brand}
                onChange={(e) => handleChange('product_brand', e.target.value)}
                placeholder="e.g., Samsung, Nike..."
                className="mt-2 bg-white"
              />
            </div>

            <div className="flex items-end">
              <label className="flex items-center gap-2 h-9 text-sm">
                <input
                  type="checkbox"
                  checked={formData.delivery_available}
                  onChange={(e) => handleChange('delivery_available', e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-emerald-600"
                />
                🚗 Delivery Available
              </label>
            </div>
          </div>

          {/* Wholesale/Bulk tag */}
          <div className="pt-2 border-t border-emerald-200">
            <Label className="text-sm mb-3">Listing Type</Label>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleChange('is_wholesale', !formData.is_wholesale)}
                className={`px-3 py-2 rounded-full text-sm font-medium transition-colors ${
                  formData.is_wholesale
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                📦 Wholesale/Bulk
              </button>
            </div>
            <p className="text-xs text-slate-600 mt-2">
              Click the tag if you're selling items in bulk quantities (e.g., wholesale, cartons, pallets)
            </p>
          </div>
        </div>
      )}

      {/* SERVICES Additional Fields */}
      {formData.listing_type === 'service' && (
        <div className="bg-purple-50 border border-purple-200 rounded-xl p-4 space-y-4">
          <h3 className="font-semibold text-purple-900 flex items-center gap-2">
            🧰 Service Provider Details
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="service_business_name">Business Name <span className="text-red-500">*</span></Label>
              <Input
                id="service_business_name"
                value={formData.service_business_name}
                onChange={(e) => handleChange('service_business_name', e.target.value)}
                placeholder="e.g., John's Plumbing Services"
                className="mt-2 bg-white"
                required
              />
            </div>

            <div>
              <Label htmlFor="service_coverage_area">Service Coverage Area <span className="text-red-500">*</span></Label>
              <Input
                id="service_coverage_area"
                value={formData.service_coverage_area}
                onChange={(e) => handleChange('service_coverage_area', e.target.value)}
                placeholder="e.g., Douala and nearby areas"
                className="mt-2 bg-white"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="service_availability">Availability</Label>
              <Input
                id="service_availability"
                value={formData.service_availability}
                onChange={(e) => handleChange('service_availability', e.target.value)}
                placeholder="e.g., Mon-Sat, 8am-6pm"
                className="mt-2 bg-white"
              />
            </div>

            <div>
              <Label htmlFor="service_years_experience">Years of Experience</Label>
              <Input
                id="service_years_experience"
                type="number"
                min="0"
                value={formData.service_years_experience}
                onChange={(e) => handleChange('service_years_experience', e.target.value)}
                placeholder="e.g., 5"
                className="mt-2 bg-white"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="service_experience">Experience & Expertise</Label>
            <Textarea
              id="service_experience"
              value={formData.service_experience}
              onChange={(e) => handleChange('service_experience', e.target.value)}
              placeholder="Describe your experience, certifications, specializations..."
              className="mt-2 bg-white min-h-[80px]"
            />
          </div>
        </div>
      )}

      {/* JOBS Additional Fields */}
      {formData.listing_type === 'job' && (
        <div className="bg-orange-50 border border-orange-200 rounded-xl p-4 space-y-4">
          <h3 className="font-semibold text-orange-900 flex items-center gap-2">
            💼 Job Posting Details
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="job_company_name">Company Name <span className="text-red-500">*</span></Label>
              <Input
                id="job_company_name"
                value={formData.job_company_name}
                onChange={(e) => handleChange('job_company_name', e.target.value)}
                placeholder="e.g., ABC Company Ltd"
                className="mt-2 bg-white"
                required
              />
            </div>

            <div>
              <Label htmlFor="job_type">Job Type <span className="text-red-500">*</span></Label>
              <Select value={formData.job_type} onValueChange={(v) => handleChange('job_type', v)}>
                <SelectTrigger className="mt-2 bg-white">
                  <SelectValue placeholder="Select job type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="full-time">💼 Full-time</SelectItem>
                  <SelectItem value="part-time">⏰ Part-time</SelectItem>
                  <SelectItem value="contract">📝 Contract</SelectItem>
                  <SelectItem value="internship">🎓 Internship</SelectItem>
                  <SelectItem value="freelance">💻 Freelance</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="job_salary">Salary (CFA)</Label>
              <Input
                id="job_salary"
                type="number"
                value={formData.job_salary}
                onChange={(e) => handleChange('job_salary', e.target.value)}
                placeholder="e.g., 150000"
                className="mt-2 bg-white"
              />
              <p className="text-xs text-slate-500 mt-1">💡 Optional - leave empty if not disclosed</p>
            </div>

            <div>
              <Label htmlFor="job_deadline">Application Deadline</Label>
              <Input
                id="job_deadline"
                type="date"
                value={formData.job_deadline}
                onChange={(e) => handleChange('job_deadline', e.target.value)}
                className="mt-2 bg-white"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="job_application_email">Application Email (Optional)</Label>
            <Input
              id="job_application_email"
              type="email"
              value={formData.job_application_email}
              onChange={(e) => handleChange('job_application_email', e.target.value)}
              placeholder="hr@company.com"
              className="mt-2 bg-white"
            />
            <p className="text-xs text-slate-500 mt-1">📧 Applicants can also contact via WhatsApp</p>
          </div>
        </div>
      )}

      {/* RENT Additional Fields */}
      {formData.listing_type === 'rent' && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 space-y-4">
          <h3 className="font-semibold text-blue-900 flex items-center gap-2">
            {formData.rent_subcategory === 'vehicles' ? '🚗 Vehicle Rental Details' : '🏠 Property Details'}
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="property_rental_period">Price Type <span className="text-red-500">*</span></Label>
              <Select value={formData.property_rental_period} onValueChange={(v) => handleChange('property_rental_period', v)}>
                <SelectTrigger className="mt-2 bg-white">
                  <SelectValue placeholder="Select period" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="monthly">🗓 Monthly</SelectItem>
                  <SelectItem value="weekly">📅 Weekly</SelectItem>
                  <SelectItem value="daily">📆 Daily</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Property-specific fields (hide for vehicles) */}
            {formData.rent_subcategory !== 'vehicles' && (
              <>
                <div>
                  <Label htmlFor="property_bedrooms">Bedrooms <span className="text-red-500">*</span></Label>
                  <Input
                    id="property_bedrooms"
                    type="number"
                    min="0"
                    value={formData.property_bedrooms}
                    onChange={(e) => handleChange('property_bedrooms', e.target.value)}
                    placeholder="e.g., 2"
                    className="mt-2 bg-white"
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="property_bathrooms">Bathrooms <span className="text-red-500">*</span></Label>
                  <Input
                    id="property_bathrooms"
                    type="number"
                    min="0"
                    value={formData.property_bathrooms}
                    onChange={(e) => handleChange('property_bathrooms', e.target.value)}
                    placeholder="e.g., 1"
                    className="mt-2 bg-white"
                    required
                  />
                </div>
              </>
            )}

            {/* Vehicle-specific fields (show only for vehicles) */}
            {formData.rent_subcategory === 'vehicles' && (
              <>
                <div>
                  <Label htmlFor="vehicle_make">Vehicle Type <span className="text-red-500">*</span></Label>
                  <Input
                    id="vehicle_make"
                    value={formData.vehicle_make}
                    onChange={(e) => handleChange('vehicle_make', e.target.value)}
                    placeholder="e.g., Toyota, Honda..."
                    className="mt-2 bg-white"
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="vehicle_model">Model</Label>
                  <Input
                    id="vehicle_model"
                    value={formData.vehicle_model}
                    onChange={(e) => handleChange('vehicle_model', e.target.value)}
                    placeholder="e.g., Camry, Civic..."
                    className="mt-2 bg-white"
                  />
                </div>
              </>
            )}
          </div>

          {/* Property size and parking (only for properties) */}
          {formData.rent_subcategory !== 'vehicles' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="property_size">Property Size (m²)</Label>
                <Input
                  id="property_size"
                  type="number"
                  min="0"
                  value={formData.property_size}
                  onChange={(e) => handleChange('property_size', e.target.value)}
                  placeholder="e.g., 80"
                  className="mt-2 bg-white"
                />
              </div>

              <div className="flex items-end">
                <label className="flex items-center gap-2 h-9 text-sm">
                  <input
                    type="checkbox"
                    checked={formData.property_parking_available}
                    onChange={(e) => handleChange('property_parking_available', e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-blue-600"
                  />
                  🚗 Parking Available
                </label>
              </div>
            </div>
          )}

          {/* Vehicle-specific additional fields */}
          {formData.rent_subcategory === 'vehicles' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="vehicle_transmission">Transmission</Label>
                <Select value={formData.vehicle_transmission} onValueChange={(v) => handleChange('vehicle_transmission', v)}>
                  <SelectTrigger className="mt-2 bg-white">
                    <SelectValue placeholder="Select transmission" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="automatic">Automatic</SelectItem>
                    <SelectItem value="manual">Manual</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-end">
                <label className="flex items-center gap-2 h-9 text-sm">
                  <input
                    type="checkbox"
                    checked={formData.vehicle_insurance_included}
                    onChange={(e) => handleChange('vehicle_insurance_included', e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-blue-600"
                  />
                  🛡️ Insurance Included
                </label>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Deal / Badge Section - Category Aware */}
      <DealSelector 
        listingType={formData.listing_type}
        value={{
          is_deal: formData.is_deal,
          deal_type: formData.deal_type,
          deal_text: formData.deal_text,
          original_price: formData.original_price,
          discount_price: formData.discount_price,
          discount_percentage: formData.discount_percentage,
          deal_end_date: formData.deal_end_date
        }}
        onChange={(dealData) => {
          setFormData(prev => ({ ...prev, ...dealData }));
        }}
      />

      {/* Valentine Special Section */}
      <div className="bg-gradient-to-r from-pink-50 to-red-50 border-2 border-pink-200 rounded-xl p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="text-2xl">💝</span>
            <div>
              <h3 className="font-semibold text-slate-800">Valentine's Day Special</h3>
              <p className="text-xs text-slate-600">Mark your ad as Valentine offer</p>
            </div>
          </div>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={formData.is_valentine}
              onChange={(e) => handleChange('is_valentine', e.target.checked)}
              className="w-5 h-5 rounded border-slate-300 text-pink-600"
            />
          </label>
        </div>
        {formData.is_valentine && (
          <div>
            <Label htmlFor="valentine_discount" className="text-sm">Discount % (Optional)</Label>
            <Input
              id="valentine_discount"
              type="number"
              min="0"
              max="100"
              value={formData.valentine_discount}
              onChange={(e) => handleChange('valentine_discount', e.target.value)}
              placeholder="e.g., 20"
              className="mt-2 bg-white"
            />
            <p className="text-xs text-slate-600 mt-1">Enter discount percentage if applicable</p>
          </div>
        )}
      </div>

      {/* Location */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Label>City <span className="text-red-500">*</span></Label>
          <Select value={formData.city} onValueChange={(v) => handleChange('city', v)} required>
            <SelectTrigger className={`mt-2 ${errors.city ? 'border-red-500' : ''}`}>
              <SelectValue placeholder="Select city" />
            </SelectTrigger>
            <SelectContent>
              {cities.map((city) => (
                <SelectItem key={city} value={city}>{city}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.city && <p className="text-sm text-red-500 mt-1">{errors.city}</p>}
        </div>
        <div>
          <Label>Neighborhood (Optional)</Label>
          <Input
            value={formData.quarter}
            onChange={(e) => handleChange('quarter', e.target.value)}
            placeholder="e.g., Bonamoussadi, Bastos..."
            className="mt-2"
          />
        </div>
      </div>

      {/* Description */}
      <div>
        <Label htmlFor="description">
          Description <span className="text-red-500">*</span>
          <span className="ml-2 text-xs text-slate-500">
            ({formData.description?.length || 0} characters)
          </span>
        </Label>
        <Textarea
          id="description"
          value={formData.description}
          onChange={(e) => handleChange('description', e.target.value)}
          placeholder="Describe what you're selling or offering..."
          className={`mt-2 min-h-[150px] ${errors.description ? 'border-red-500' : ''}`}
          required
        />
        {errors.description && <p className="text-sm text-red-500 mt-1">{errors.description}</p>}
        {formData.description?.length > 0 && formData.description.length < 50 && (
          <p className="text-sm text-amber-600 mt-1 flex items-center gap-1">
            💡 Add {50 - formData.description.length} more characters for better results
          </p>
        )}
      </div>

      {/* Contact */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="whatsapp">WhatsApp Number <span className="text-red-500">*</span></Label>
          <Input
            id="whatsapp"
            value={formData.whatsapp}
            onChange={(e) => handleChange('whatsapp', e.target.value)}
            placeholder="+237 6XX XXX XXX"
            className={`mt-2 ${errors.whatsapp ? 'border-red-500' : ''}`}
            required
          />
          {errors.whatsapp && <p className="text-sm text-red-500 mt-1">{errors.whatsapp}</p>}
        </div>
        <div>
          <Label htmlFor="phone">Phone Number</Label>
          <Input
            id="phone"
            value={formData.phone}
            onChange={(e) => handleChange('phone', e.target.value)}
            placeholder="+237 6XX XXX XXX"
            className="mt-2"
          />
        </div>
      </div>

      <Button 
        type="submit" 
        className="w-full h-14 text-lg bg-emerald-600 hover:bg-emerald-700"
        disabled={isLoading}
      >
        {isLoading ? (
          <>
            <Loader2 className="w-5 h-5 mr-2 animate-spin" />
            Processing...
          </>
        ) : (
          ad ? 'Update & Continue' : 'Continue to Select Plan'
        )}
      </Button>
    </form>
  );
}
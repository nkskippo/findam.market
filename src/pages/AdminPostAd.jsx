import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useMutation } from '@tanstack/react-query';
import { createPageUrl } from '@/utils';
import {
  Shield, Upload, X, Loader2, CheckCircle, Info, Video, Play, Copy, MessageCircle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import { locationData } from '@/components/utils/locationData';
import DealSelector from '@/components/forms/DealSelector';
import { useQuery } from '@tanstack/react-query';
import { fetchCategories, getMainCategories, getSubcategories } from '@/components/utils/categoryHelper';

// Map listing_type to category type
const listingTypeToCategory = {
  sale: 'buy',
  rent: 'real_estate',
  service: 'services',
  job: 'jobs',
  kids: 'kids'
};

export default function AdminPostAd() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [createdAd, setCreatedAd] = useState(null);
  const [showClaimLink, setShowClaimLink] = useState(false);
  const [users, setUsers] = useState([]);
  const [assignToUser, setAssignToUser] = useState(null);
  const [userSearch, setUserSearch] = useState('');

  const [formData, setFormData] = useState({
    // Seller Info
    seller_name: '',
    seller_email: '',
    whatsapp: '',
    phone: '',
    
    // Listing Info
    title: '',
    listing_type: 'sale',
    category_id: '',
    subcategory_id: '',
    category: '',
    subcategory: '',
    description: '',
    price: '',
    price_negotiable: false,
    city: '',
    town: '',
    quarter: '',
    images: [],
    media: [],
    delivery_available: false,
    is_wholesale: false,
    product_quantity: '',
    product_brand: '',
    is_valentine: false,
    valentine_discount: '',
    is_deal: false,
    deal_type: '',
    deal_text: '',
    original_price: '',
    discount_price: '',
    discount_percentage: '',
    deal_end_date: '',
    
    // Admin tracking
    admin_posting_source: 'other',
    admin_notes: '',
    posted_by_admin: true,
    claimable: true,
    status: 'active'
  });

  // Fetch all categories
  const { data: allCategories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: fetchCategories,
    staleTime: 5 * 60 * 1000
  });

  // Get main categories for current listing type
  const categoryType = listingTypeToCategory[formData.listing_type] || 'buy';
  const mainCategories = getMainCategories(allCategories, categoryType);

  // Get subcategories for selected main category
  const subcategoriesList = formData.category_id 
    ? getSubcategories(allCategories, formData.category_id)
    : [];

  useEffect(() => {
    checkAuth();
    loadUsers();
  }, []);

  const checkAuth = async () => {
    try {
      const u = await base44.auth.me();
      if (u.role !== 'admin') {
        navigate('/');
        return;
      }
      setUser(u);
    } catch (e) {
      navigate('/');
    }
  };

  const loadUsers = async () => {
    try {
      const allUsers = await base44.entities.User.list();
      const sellers = allUsers.filter(u => 
        u.account_type === 'seller' || 
        u.account_type === 'service_provider' ||
        u.shop_enabled
      );
      setUsers(sellers);
    } catch (e) {
      console.error('Failed to load users:', e);
    }
  };

  const handleMediaUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length + formData.media.length > 8) {
      toast.error('Maximum 8 photos/videos allowed');
      return;
    }

    setUploadingImages(true);
    try {
      const newMedia = [];
      for (const file of files) {
        const { file_url } = await base44.integrations.Core.UploadFile({ file });
        const type = file.type.startsWith('video/') ? 'video' : 'image';
        newMedia.push({ url: file_url, type });
      }
      setFormData(prev => ({ ...prev, media: [...prev.media, ...newMedia] }));
      toast.success('Media uploaded');
    } catch (error) {
      toast.error('Failed to upload media');
    } finally {
      setUploadingImages(false);
    }
  };

  const removeMedia = (index) => {
    setFormData(prev => ({
      ...prev,
      media: prev.media.filter((_, i) => i !== index)
    }));
  };

  const createAdMutation = useMutation({
    mutationFn: async (data) => {
      try {
        const now = new Date().toISOString();
        const adData = {
          ...data,
          seller_id: assignToUser ? assignToUser.id : 'admin_posted',
          seller_name: assignToUser ? assignToUser.full_name : data.seller_name,
          created_date: now,
          claimable: !assignToUser,
          expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
        };
        
        console.log('Creating ad with data:', adData);
        const ad = await base44.entities.Ad.create(adData);
        console.log('Ad created:', ad);
        
        // Track analytics
        await base44.analytics.track({
          eventName: 'admin_assisted_post',
          properties: {
            category: data.category,
            city: data.city,
            source: data.admin_posting_source
          }
        });
        
        return ad;
      } catch (error) {
        console.error('Error creating ad:', error);
        throw error;
      }
    },
    onSuccess: (ad) => {
      setCreatedAd(ad);
      setShowClaimLink(true);
      toast.success('Listing created successfully!');
    },
    onError: (error) => {
      console.error('Mutation error:', error);
      toast.error('Failed to create listing: ' + (error.message || 'Unknown error'));
    }
  });

  const handleSubmit = (e) => {
    e.preventDefault();

    // Validation
    if (!formData.seller_name || !formData.whatsapp || !formData.title || 
        !formData.category_id || !formData.subcategory_id || !formData.city || !formData.description) {
      toast.error('Please fill in all required fields');
      return;
    }

    if (formData.media.length === 0) {
      toast.error('Please upload at least one photo or video');
      return;
    }

    // Prepare data for submission - convert numeric fields, remove empty strings
    const submitData = {
      ...formData,
      price: formData.price ? Number(formData.price) : null,
      valentine_discount: formData.valentine_discount ? Number(formData.valentine_discount) : null,
      original_price: formData.original_price ? Number(formData.original_price) : null,
      discount_price: formData.discount_price ? Number(formData.discount_price) : null,
      discount_percentage: formData.discount_percentage ? Number(formData.discount_percentage) : null,
      product_quantity: formData.product_quantity ? Number(formData.product_quantity) : undefined
    };

    // Remove undefined fields to prevent validation errors
    Object.keys(submitData).forEach(key => {
      if (submitData[key] === undefined || submitData[key] === '') {
        delete submitData[key];
      }
    });

    console.log('Submitting ad data:', submitData);
    createAdMutation.mutate(submitData);
  };

  if (!user) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <Loader2 className="w-8 h-8 animate-spin mx-auto text-emerald-600" />
      </div>
    );
  }

  const towns = formData.city && locationData[formData.city] 
    ? Object.keys(locationData[formData.city]) 
    : [];
  const quarters = formData.city && formData.town && locationData[formData.city]?.[formData.town]
    ? locationData[formData.city][formData.town]
    : [];

  // Generate claim link
  const claimLink = createdAd 
    ? `${window.location.origin}${createPageUrl('ClaimAd')}?id=${createdAd.id}`
    : '';

  const copyClaimLink = () => {
    navigator.clipboard.writeText(claimLink);
    toast.success('Claim link copied to clipboard!');
  };

  const shareViaWhatsApp = () => {
    const message = encodeURIComponent(
      `Hello! Your ad "${createdAd.title}" has been posted on FindAm. ` +
      `Click this link to verify and claim it: ${claimLink}`
    );
    window.open(`https://wa.me/${formData.whatsapp}?text=${message}`, '_blank');
  };

  // Show success screen with claim link
  if (showClaimLink && createdAd) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
          <div className="bg-emerald-600 text-white p-6">
            <div className="flex items-center gap-3 mb-2">
              <CheckCircle className="w-8 h-8" />
              <h1 className="text-2xl md:text-3xl font-bold">Ad Posted Successfully!</h1>
            </div>
            <p className="text-emerald-100">Share the claim link with the seller</p>
          </div>

          <div className="p-6 space-y-6">
            <div>
              <h3 className="font-semibold text-slate-800 mb-3">Claim Link</h3>
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 mb-3">
                <code className="text-sm text-slate-700 break-all">{claimLink}</code>
              </div>
              <div className="flex flex-wrap gap-3">
                <Button onClick={copyClaimLink} variant="outline">
                  <Copy className="w-4 h-4 mr-2" />
                  Copy Link
                </Button>
                <Button onClick={shareViaWhatsApp} className="bg-green-500 hover:bg-green-600">
                  <MessageCircle className="w-4 h-4 mr-2" />
                  Share via WhatsApp
                </Button>
              </div>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
              <p className="text-sm text-blue-800">
                <strong>Instructions for seller:</strong> Send them this link so they can verify their WhatsApp number and claim ownership of the ad. Once claimed, they can manage it from their dashboard.
              </p>
            </div>

            <div className="flex gap-3">
              <Button 
                onClick={() => navigate(createPageUrl('AdDetails') + `?id=${createdAd.id}`)}
                className="flex-1"
              >
                View Ad
              </Button>
              <Button 
                onClick={() => {
                  setShowClaimLink(false);
                  setCreatedAd(null);
                  window.location.reload();
                }}
                variant="outline"
                className="flex-1"
              >
                Post Another Ad
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center gap-3 mb-8">
        <div className="p-3 bg-purple-100 rounded-xl">
          <Shield className="w-6 h-6 text-purple-600" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Admin Assisted Posting</h1>
          <p className="text-slate-600">Create listing on behalf of seller</p>
        </div>
      </div>

      {/* Info Banner */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-8 flex items-start gap-3">
        <Info className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
        <div className="text-sm text-blue-800">
          <p className="font-medium mb-1">Admin Posting Guidelines</p>
          <ul className="list-disc list-inside space-y-1 text-blue-700">
            <li>Ensure seller gave permission to post</li>
            <li>Contact info should go directly to the seller</li>
            <li>Listing will show "Posted by FindAm Admin" badge</li>
            <li>Seller can claim this listing later</li>
          </ul>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Assign to Existing User */}
        <div className="bg-purple-50 border border-purple-200 rounded-2xl p-6">
          <h2 className="text-xl font-bold text-slate-800 mb-4">Assign to User Shop (Optional)</h2>
          <p className="text-sm text-slate-600 mb-4">Select a registered seller to assign this listing directly to their shop</p>
          
          <div className="mb-3">
            <Input
              id="user-search"
              name="user-search"
              placeholder="Search users by name or email..."
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              className="bg-white"
            />
          </div>
          
          <Select
            value={assignToUser?.id || ''}
            onValueChange={(userId) => {
              const selectedUser = users.find(u => u.id === userId);
              setAssignToUser(selectedUser || null);
              if (selectedUser) {
                setFormData({
                  ...formData,
                  seller_name: selectedUser.full_name,
                  whatsapp: selectedUser.whatsapp_number || '',
                  seller_email: selectedUser.email || ''
                });
              }
            }}
          >
            <SelectTrigger id="assign-user">
              <SelectValue placeholder="Select user or leave empty for manual entry" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={null}>No assignment - Create claimable listing</SelectItem>
              {users
                .filter(u => 
                  !userSearch || 
                  u.full_name?.toLowerCase().includes(userSearch.toLowerCase()) ||
                  u.email?.toLowerCase().includes(userSearch.toLowerCase())
                )
                .map((u) => (
                  <SelectItem key={u.id} value={u.id}>
                    {u.full_name} ({u.email})
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
          
          {assignToUser && (
            <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-sm text-green-800">
                ✅ Listing will be assigned to <strong>{assignToUser.full_name}</strong>'s shop
              </p>
            </div>
          )}
        </div>

        {/* Seller Information */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <h2 className="text-xl font-bold text-slate-800 mb-6">Seller Information</h2>
          
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <Label htmlFor="seller_name">Business / Seller Name *</Label>
              <Input
                id="seller_name"
                value={formData.seller_name}
                onChange={(e) => setFormData({ ...formData, seller_name: e.target.value })}
                placeholder="e.g., John's Properties"
                required
              />
            </div>

            <div>
              <Label htmlFor="whatsapp">WhatsApp Number *</Label>
              <Input
                id="whatsapp"
                value={formData.whatsapp}
                onChange={(e) => setFormData({ ...formData, whatsapp: e.target.value })}
                placeholder="e.g., +237 6XX XXX XXX"
                required
              />
            </div>

            <div>
              <Label htmlFor="phone">Phone Number (Optional)</Label>
              <Input
                id="phone"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="e.g., +237 6XX XXX XXX"
              />
            </div>

            <div>
              <Label htmlFor="seller_email">Email (Optional)</Label>
              <Input
                id="seller_email"
                type="email"
                value={formData.seller_email}
                onChange={(e) => setFormData({ ...formData, seller_email: e.target.value })}
                placeholder="seller@example.com"
              />
            </div>
          </div>
        </div>

        {/* Listing Information */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <h2 className="text-xl font-bold text-slate-800 mb-6">Listing Information</h2>
          
          <div className="space-y-6">
            <div>
              <Label htmlFor="title">Ad Title *</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="e.g., 2 Bedroom Apartment in Douala"
                required
              />
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <Label htmlFor="category_id">Category *</Label>
                <Select
                  value={formData.category_id}
                  onValueChange={(value) => setFormData({ ...formData, category_id: value, subcategory_id: '' })}
                >
                  <SelectTrigger id="category_id">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {mainCategories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>
                        {cat.icon && `${cat.icon} `}{cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {formData.category_id && subcategoriesList.length > 0 && (
                <div>
                  <Label htmlFor="subcategory_id">Subcategory *</Label>
                  <Select
                    value={formData.subcategory_id}
                    onValueChange={(value) => setFormData({ ...formData, subcategory_id: value })}
                  >
                    <SelectTrigger id="subcategory_id">
                      <SelectValue placeholder="Select subcategory" />
                    </SelectTrigger>
                    <SelectContent>
                      {subcategoriesList.map((sub) => (
                        <SelectItem key={sub.id} value={sub.id}>{sub.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>

            <div>
              <Label htmlFor="description">Description *</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={6}
                placeholder="Provide detailed description..."
                required
              />
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <Label htmlFor="price">Price (CFA)</Label>
                <Input
                  id="price"
                  type="number"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  placeholder="Leave empty if price is negotiable"
                />
              </div>

              <div className="flex flex-col gap-3 mt-2">
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="price_negotiable"
                    checked={formData.price_negotiable}
                    onCheckedChange={(checked) => setFormData({ ...formData, price_negotiable: checked })}
                  />
                  <Label htmlFor="price_negotiable" className="cursor-pointer">
                    Price is negotiable
                  </Label>
                </div>
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="delivery_available"
                    checked={formData.delivery_available}
                    onCheckedChange={(checked) => setFormData({ ...formData, delivery_available: checked })}
                  />
                  <Label htmlFor="delivery_available" className="cursor-pointer">
                    🚗 Delivery available
                  </Label>
                </div>
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="is_wholesale"
                    checked={formData.is_wholesale}
                    onCheckedChange={(checked) => setFormData({ ...formData, is_wholesale: checked })}
                  />
                  <Label htmlFor="is_wholesale" className="cursor-pointer">
                    📦 Wholesale / Bulk selling
                  </Label>
                </div>
              </div>
            </div>

            {/* Wholesale/Bulk Fields */}
            {formData.is_wholesale && (
              <div className="grid md:grid-cols-2 gap-6 bg-blue-50 border border-blue-200 rounded-xl p-4">
                <div>
                  <Label htmlFor="product_quantity">Available Quantity</Label>
                  <Input
                    id="product_quantity"
                    type="number"
                    min="1"
                    value={formData.product_quantity || ''}
                    onChange={(e) => setFormData({ ...formData, product_quantity: e.target.value })}
                    placeholder="e.g., 100"
                  />
                </div>
                <div>
                  <Label htmlFor="product_brand">Brand / Manufacturer</Label>
                  <Input
                    id="product_brand"
                    value={formData.product_brand || ''}
                    onChange={(e) => setFormData({ ...formData, product_brand: e.target.value })}
                    placeholder="e.g., Samsung, LG, etc."
                  />
                </div>
              </div>
            )}

            {/* Deal / Badge Section */}
            <div>
              <Label htmlFor="listing_type">Listing Type *</Label>
              <Select
                value={formData.listing_type}
                onValueChange={(value) => setFormData({ ...formData, listing_type: value })}
              >
                <SelectTrigger id="listing_type">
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
                    <p className="text-xs text-slate-600">Mark this ad as Valentine offer</p>
                  </div>
                </div>
                <Checkbox
                  id="is_valentine"
                  checked={formData.is_valentine}
                  onCheckedChange={(checked) => setFormData({ ...formData, is_valentine: checked })}
                />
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
                    onChange={(e) => setFormData({ ...formData, valentine_discount: e.target.value })}
                    placeholder="e.g., 20"
                    className="mt-2 bg-white"
                  />
                  <p className="text-xs text-slate-600 mt-1">Enter discount percentage if applicable</p>
                </div>
              )}
            </div>

            {/* Location */}
            <div className="grid md:grid-cols-3 gap-6">
              <div>
                <Label htmlFor="city">City *</Label>
                <Select
                  value={formData.city}
                  onValueChange={(value) => setFormData({ ...formData, city: value, town: '', quarter: '' })}
                >
                  <SelectTrigger id="city">
                    <SelectValue placeholder="Select city" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.keys(locationData).map((city) => (
                      <SelectItem key={city} value={city}>{city}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="town">Town</Label>
                <Select
                  value={formData.town}
                  onValueChange={(value) => setFormData({ ...formData, town: value, quarter: '' })}
                  disabled={!formData.city}
                >
                  <SelectTrigger id="town">
                    <SelectValue placeholder="Select town" />
                  </SelectTrigger>
                  <SelectContent>
                    {towns.map((town) => (
                      <SelectItem key={town} value={town}>{town}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="quarter">Quarter</Label>
                <Select
                  value={formData.quarter}
                  onValueChange={(value) => setFormData({ ...formData, quarter: value })}
                  disabled={!formData.town}
                >
                  <SelectTrigger id="quarter">
                    <SelectValue placeholder="Select quarter" />
                  </SelectTrigger>
                  <SelectContent>
                    {quarters.map((quarter) => (
                      <SelectItem key={quarter} value={quarter}>{quarter}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Photos & Videos */}
            <div>
              <Label>Photos & Videos (Up to 8)</Label>
              <div className="mt-2 space-y-4">
                {formData.media.length > 0 && (
                  <div className="grid grid-cols-3 gap-4">
                    {formData.media.map((item, index) => (
                      <div key={index} className="relative group">
                        {item.type === 'video' ? (
                          <>
                            <video src={item.url} className="w-full h-32 object-cover rounded-lg border border-slate-200" />
                            <div className="absolute inset-0 bg-black/40 rounded-lg flex items-center justify-center">
                              <Play className="w-8 h-8 text-white" />
                            </div>
                          </>
                        ) : (
                          <img
                            src={item.url}
                            alt={`Upload ${index + 1}`}
                            className="w-full h-32 object-cover rounded-lg border border-slate-200"
                          />
                        )}
                        <button
                          type="button"
                          onClick={() => removeMedia(index)}
                          className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity z-10"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {formData.media.length < 8 && (
                  <div>
                    <input
                      type="file"
                      accept="image/*,video/*"
                      multiple
                      onChange={handleMediaUpload}
                      className="hidden"
                      id="media-upload"
                      disabled={uploadingImages}
                    />
                    <label
                      htmlFor="media-upload"
                      className="flex flex-col items-center justify-center gap-2 w-full h-32 border-2 border-dashed border-slate-300 rounded-lg cursor-pointer hover:border-emerald-500 hover:bg-emerald-50 transition-colors"
                    >
                      {uploadingImages ? (
                        <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
                      ) : (
                        <>
                          <div className="flex gap-2">
                            <Upload className="w-6 h-6 text-slate-400" />
                            <Video className="w-6 h-6 text-slate-400" />
                          </div>
                          <span className="text-sm text-slate-500">Click to upload photos or videos</span>
                        </>
                      )}
                    </label>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Admin Tracking */}
        <div className="bg-slate-50 rounded-2xl border border-slate-200 p-6">
          <h2 className="text-xl font-bold text-slate-800 mb-6">Admin Tracking (Internal)</h2>
          
          <div className="space-y-6">
            <div>
              <Label htmlFor="admin_posting_source">How did you receive this listing?</Label>
              <Select
                value={formData.admin_posting_source}
                onValueChange={(value) => setFormData({ ...formData, admin_posting_source: value })}
              >
                <SelectTrigger id="admin_posting_source">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="facebook">Facebook Message</SelectItem>
                  <SelectItem value="whatsapp">WhatsApp</SelectItem>
                  <SelectItem value="phone_call">Phone Call</SelectItem>
                  <SelectItem value="in_person">In Person</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="admin_notes">Internal Notes (Optional)</Label>
              <Textarea
                id="admin_notes"
                value={formData.admin_notes}
                onChange={(e) => setFormData({ ...formData, admin_notes: e.target.value })}
                rows={3}
                placeholder="Any additional notes about this listing..."
              />
            </div>

            {!assignToUser && (
              <div className="flex items-center gap-2">
                <Checkbox
                  id="claimable"
                  checked={formData.claimable}
                  onCheckedChange={(checked) => setFormData({ ...formData, claimable: checked })}
                />
                <Label htmlFor="claimable" className="cursor-pointer">
                  Allow seller to claim this listing
                </Label>
              </div>
            )}
          </div>
        </div>

        {/* Ownership Notice */}
        <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
          <div className="flex items-start gap-3">
            <Checkbox id="ownership_confirm" required />
            <Label htmlFor="ownership_confirm" className="cursor-pointer text-sm text-yellow-900">
              I confirm that this listing was posted by FindAm Admin on behalf of the seller with their permission.
              This notice will be displayed publicly on the listing.
            </Label>
          </div>
        </div>

        {/* Submit */}
        <div className="flex gap-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate(createPageUrl('Admin'))}
            className="flex-1"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={createAdMutation.isPending}
            className="flex-1 bg-emerald-600 hover:bg-emerald-700"
          >
            {createAdMutation.isPending ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Creating...
              </>
            ) : (
              <>
                <CheckCircle className="w-4 h-4 mr-2" />
                Publish Listing
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
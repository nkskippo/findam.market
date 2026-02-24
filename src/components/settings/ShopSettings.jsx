import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Store, Upload, X, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';
import { getCities } from '@/components/utils/locationData';

export default function ShopSettings({ user, onUpdate }) {
  const isSeller = user?.account_type === 'seller';
  
  const [shopData, setShopData] = useState({
    shop_enabled: user?.shop_enabled || false,
    shop_name: user?.shop_name || '',
    shop_category: user?.shop_category || '',
    shop_description: user?.shop_description || '',
    shop_banner: user?.shop_banner || '',
    shop_logo: user?.shop_logo || '',
    city: user?.city || ''
  });
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const updateShopMutation = useMutation({
    mutationFn: async () => {
      console.log('[ShopSettings] Saving shop settings:', {
        user_id: user.id,
        shop_enabled: shopData.shop_enabled,
        shop_name: shopData.shop_name
      });
      
      await base44.auth.updateMe(shopData);
      
      // Re-fetch latest user to ensure app state is updated
      const updatedUser = await base44.auth.me({ refresh: true });
      console.log('[ShopSettings] User updated:', {
        shop_enabled: updatedUser.shop_enabled,
        shop_name: updatedUser.shop_name,
        city: updatedUser.city
      });
      
      return updatedUser;
    },
    onSuccess: (updatedUser) => {
      toast.success('Shop settings saved!');
      if (onUpdate) onUpdate(updatedUser);
      
      // If shop was just enabled, redirect to PostAd
      if (shopData.shop_enabled && !user?.shop_enabled) {
        toast.success('Shop enabled! You can now post ads.');
        setTimeout(() => {
          window.location.href = '/PostAd';
        }, 1500);
      }
    },
    onError: (error) => {
      console.error('[ShopSettings] Failed to update:', error);
      toast.error('Failed to update shop settings');
    }
  });

  // If not a seller, show info message
  if (!isSeller) {
    return (
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-3">
          <Store className="w-6 h-6 text-amber-600" />
          <h2 className="text-lg font-semibold text-amber-900">Shop Feature - Sellers Only</h2>
        </div>
        <p className="text-amber-800 mb-4">
          The shop feature with banners, logos, and product catalogs is only available for seller accounts. 
          Service providers can post individual service listings with WhatsApp contact directly on each listing.
        </p>
        <div className="bg-white border border-amber-200 rounded-lg p-4">
          <p className="text-sm text-slate-700">
            <strong>Your account type:</strong> {user?.account_type === 'service_provider' ? 'Service Provider' : 'Buyer'}
          </p>
          <p className="text-sm text-slate-600 mt-2">
            To upgrade to a seller account and access shop features, please contact support.
          </p>
        </div>
      </div>
    );
  }

  const handleShopBannerUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploadingBanner(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setShopData({ ...shopData, shop_banner: file_url });
      toast.success('Shop banner uploaded');
    } catch (error) {
      toast.error('Failed to upload banner');
    } finally {
      setUploadingBanner(false);
    }
  };

  const handleShopLogoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploadingLogo(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setShopData({ ...shopData, shop_logo: file_url });
      toast.success('Shop logo uploaded');
    } catch (error) {
      toast.error('Failed to upload logo');
    } finally {
      setUploadingLogo(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center">
          <Store className="w-6 h-6 text-emerald-600" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-slate-800">Vendor Shop Settings</h2>
          <p className="text-sm text-slate-500">Create a shop for your services, cosmetics, electronics, and fashion products</p>
        </div>
      </div>

      <div className="space-y-6">
        {/* City Selection - Required */}
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl">
          <Label className="text-base font-medium">Shop Location (Required) *</Label>
          <p className="text-sm text-amber-700 mt-1 mb-3">
            Select your city to build buyer trust and reduce scams. This will be displayed publicly.
          </p>
          <Select 
            value={shopData.city} 
            onValueChange={(value) => setShopData({ ...shopData, city: value })}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select your city" />
            </SelectTrigger>
            <SelectContent>
              {getCities().map((city) => (
                <SelectItem key={city} value={city}>
                  {city}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Enable Shop Toggle */}
        <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl">
          <div>
            <Label className="text-base font-medium">Enable Vendor Shop</Label>
            <p className="text-sm text-slate-500 mt-1">
              {!shopData.city 
                ? 'Please select your city first to enable your shop'
                : shopData.shop_enabled 
                  ? 'Your shop is live and visible to customers'
                  : 'Enable to create a storefront for your products'
              }
            </p>
          </div>
          <Switch
            checked={shopData.shop_enabled}
            onCheckedChange={(checked) => {
              if (!shopData.city) {
                toast.error('Please select your city first');
                return;
              }
              setShopData({ ...shopData, shop_enabled: checked });
            }}
            disabled={!shopData.city}
          />
        </div>

        {shopData.shop_enabled && (
          <>
            <div>
              <Label>Shop Name *</Label>
              <Input
                value={shopData.shop_name}
                onChange={(e) => setShopData({ ...shopData, shop_name: e.target.value })}
                placeholder="My Amazing Shop"
                className="mt-2"
              />
            </div>

            <div>
              <Label>Primary Shop Category *</Label>
              <Select 
                value={shopData.shop_category} 
                onValueChange={(value) => setShopData({ ...shopData, shop_category: value })}
              >
                <SelectTrigger className="mt-2">
                  <SelectValue placeholder="Select primary category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cosmetics">💄 Cosmetics</SelectItem>
                  <SelectItem value="electronics">📱 Electronics</SelectItem>
                  <SelectItem value="fashion">👗 Fashion</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Shop Description</Label>
              <Textarea
                value={shopData.shop_description}
                onChange={(e) => setShopData({ ...shopData, shop_description: e.target.value })}
                placeholder="Tell customers about your shop, products, and services..."
                rows={4}
                className="mt-2"
              />
            </div>

            <div>
              <Label>Shop Banner (Recommended: 1200x400px)</Label>
              <div className="mt-2">
                {shopData.shop_banner ? (
                  <div className="relative aspect-[3/1] rounded-xl overflow-hidden border border-slate-200">
                    <img src={shopData.shop_banner} alt="Shop banner" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setShopData({ ...shopData, shop_banner: '' })}
                      className="absolute top-2 right-2 w-8 h-8 bg-red-500 rounded-full flex items-center justify-center text-white hover:bg-red-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center h-40 border-2 border-dashed border-slate-300 rounded-xl cursor-pointer hover:border-emerald-500 transition-colors">
                    <Upload className="w-8 h-8 text-slate-400 mb-2" />
                    <span className="text-sm text-slate-600">Click to upload banner</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleShopBannerUpload}
                      className="hidden"
                      disabled={uploadingBanner}
                    />
                  </label>
                )}
              </div>
            </div>

            <div>
              <Label>Shop Logo (Recommended: 400x400px)</Label>
              <div className="mt-2">
                {shopData.shop_logo ? (
                  <div className="relative w-32 h-32">
                    <img src={shopData.shop_logo} alt="Shop logo" className="w-full h-full object-cover rounded-xl border border-slate-200" />
                    <button
                      type="button"
                      onClick={() => setShopData({ ...shopData, shop_logo: '' })}
                      className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center text-white hover:bg-red-600"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center w-32 h-32 border-2 border-dashed border-slate-300 rounded-xl cursor-pointer hover:border-emerald-500 transition-colors">
                    <Upload className="w-6 h-6 text-slate-400 mb-1" />
                    <span className="text-xs text-slate-600">Upload logo</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleShopLogoUpload}
                      className="hidden"
                      disabled={uploadingLogo}
                    />
                  </label>
                )}
              </div>
            </div>
          </>
        )}

        <Button
          onClick={() => updateShopMutation.mutate()}
          disabled={updateShopMutation.isPending || (shopData.shop_enabled && (!shopData.shop_name || !shopData.shop_category || !shopData.city))}
          className="w-full bg-emerald-600 hover:bg-emerald-700"
        >
          {updateShopMutation.isPending ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Saving...
            </>
          ) : (
            'Save Shop Settings'
          )}
        </Button>
      </div>
    </div>
  );
}
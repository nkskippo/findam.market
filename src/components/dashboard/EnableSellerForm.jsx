import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Store, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { getCities } from '@/components/utils/locationData';

export default function EnableSellerForm({ onSuccess, onCancel }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    city: '',
    whatsapp: '',
    business_name: '',
    terms_accepted: false
  });

  const cities = getCities();

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.city || !formData.whatsapp) {
      toast.error('City and WhatsApp number are required');
      return;
    }

    if (!formData.terms_accepted) {
      toast.error('You must accept the Seller Terms');
      return;
    }

    setLoading(true);
    try {
      const user = await base44.auth.me();
      
      await base44.entities.User.update(user.id, {
        account_type: 'seller',
        city: formData.city,
        whatsapp: formData.whatsapp,
        shop_name: formData.business_name || user.full_name,
        shop_enabled: true,
        is_verified: false
      });

      // Refresh user data to update UI instantly
      await base44.auth.me({ refresh: true });

      toast.success('Seller account enabled! Redirecting to shop setup...');
      
      // Redirect to shop settings page
      setTimeout(() => {
        navigate(createPageUrl('EditProfile'));
        onSuccess();
      }, 1500);
    } catch (error) {
      console.error('Enable seller error:', error);
      toast.error('Failed to enable seller account');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 mb-4">
        <div className="flex gap-3">
          <Store className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="font-semibold text-emerald-900 mb-1">Enable Seller Account</h3>
            <p className="text-sm text-emerald-700">
              Sell physical products, create your shop, upload product listings with images and prices.
            </p>
          </div>
        </div>
      </div>

      <div>
        <Label htmlFor="city">City *</Label>
        <Select value={formData.city} onValueChange={(value) => setFormData({ ...formData, city: value })}>
          <SelectTrigger>
            <SelectValue placeholder="Select your city" />
          </SelectTrigger>
          <SelectContent>
            {cities.map((city) => (
              <SelectItem key={city} value={city}>{city}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label htmlFor="whatsapp">WhatsApp Number *</Label>
        <Input
          id="whatsapp"
          type="tel"
          placeholder="e.g., 237671234567"
          value={formData.whatsapp}
          onChange={(e) => setFormData({ ...formData, whatsapp: e.target.value })}
          required
        />
        <p className="text-xs text-slate-500 mt-1">Include country code (237 for Cameroon)</p>
      </div>

      <div>
        <Label htmlFor="business_name">Business/Shop Name (Optional)</Label>
        <Input
          id="business_name"
          placeholder="e.g., MyShop Electronics"
          value={formData.business_name}
          onChange={(e) => setFormData({ ...formData, business_name: e.target.value })}
        />
      </div>

      <div className="flex items-start gap-2">
        <Checkbox
          id="terms"
          checked={formData.terms_accepted}
          onCheckedChange={(checked) => setFormData({ ...formData, terms_accepted: checked })}
        />
        <Label htmlFor="terms" className="text-sm font-normal cursor-pointer">
          I accept the{' '}
          <a href={'/terms'} target="_blank" className="text-emerald-600 hover:underline">
            Seller Terms & Conditions
          </a>
        </Label>
      </div>

      <div className="flex gap-3 pt-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={loading} className="flex-1">
          Cancel
        </Button>
        <Button type="submit" disabled={loading} className="flex-1 bg-emerald-600 hover:bg-emerald-700">
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Enabling...
            </>
          ) : (
            'Enable Seller Account'
          )}
        </Button>
      </div>
    </form>
  );
}
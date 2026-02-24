import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Briefcase, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { getCities } from '@/components/utils/locationData';

const serviceCategories = [
  { value: 'repairs', label: 'Repairs & Maintenance' },
  { value: 'plumbing_electrical', label: 'Plumbing & Electrical' },
  { value: 'construction_painting', label: 'Construction & Painting' },
  { value: 'beauty_hair', label: 'Beauty & Hair Services' },
  { value: 'photography_videography', label: 'Photography & Videography' },
  { value: 'tutoring_coaching', label: 'Tutoring & Coaching' },
  { value: 'cleaning', label: 'Cleaning Services' },
  { value: 'moving_delivery', label: 'Moving & Delivery' },
  { value: 'tailoring_fashion', label: 'Tailoring & Fashion Design' },
  { value: 'catering_events', label: 'Catering & Events' },
  { value: 'graphic_design_digital', label: 'Graphic Design & Digital Services' }
];

export default function EnableServiceProviderForm({ onSuccess, onCancel }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    city: '',
    whatsapp: '',
    service_category: '',
    bio: '',
    business_name: '',
    terms_accepted: false
  });

  const cities = getCities();

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.city || !formData.whatsapp || !formData.service_category) {
      toast.error('City, WhatsApp, and Service Category are required');
      return;
    }

    if (!formData.terms_accepted) {
      toast.error('You must accept the Service Provider Terms');
      return;
    }

    setLoading(true);
    try {
      const user = await base44.auth.me();
      
      await base44.entities.User.update(user.id, {
        account_type: 'service_provider',
        city: formData.city,
        whatsapp: formData.whatsapp,
        service_category: formData.service_category,
        bio: formData.bio || null,
        shop_name: formData.business_name || user.full_name,
        service_location: formData.city,
        is_verified: false
      });

      // Refresh user data to update UI instantly
      await base44.auth.me({ refresh: true });

      toast.success('Service Provider account enabled! Redirecting to create your first service post...');
      
      // Redirect to PostAd page
      setTimeout(() => {
        navigate(createPageUrl('PostAd'));
        onSuccess();
      }, 1500);
    } catch (error) {
      console.error('Enable service provider error:', error);
      toast.error('Failed to enable service provider account');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="bg-purple-50 border border-purple-200 rounded-lg p-4 mb-4">
        <div className="flex gap-3">
          <Briefcase className="w-5 h-5 text-purple-600 flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="font-semibold text-purple-900 mb-1">Enable Service Provider Account</h3>
            <p className="text-sm text-purple-700">
              Offer professional services, showcase portfolio, accept bookings via WhatsApp.
            </p>
          </div>
        </div>
      </div>

      <div>
        <Label htmlFor="business_name">Business/Service Name (Optional)</Label>
        <Input
          id="business_name"
          placeholder="e.g., Pro Plumbing Services"
          value={formData.business_name}
          onChange={(e) => setFormData({ ...formData, business_name: e.target.value })}
        />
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
        <Label htmlFor="service_category">Service Category *</Label>
        <Select value={formData.service_category} onValueChange={(value) => setFormData({ ...formData, service_category: value })}>
          <SelectTrigger>
            <SelectValue placeholder="Select service type" />
          </SelectTrigger>
          <SelectContent>
            {serviceCategories.map((cat) => (
              <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label htmlFor="bio">Short Bio (Recommended)</Label>
        <Textarea
          id="bio"
          placeholder="Describe your experience, expertise, and what services you offer..."
          value={formData.bio}
          onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
          rows={3}
        />
        <p className="text-xs text-slate-500 mt-1">Tell potential clients about your services and experience</p>
      </div>

      <div className="flex items-start gap-2">
        <Checkbox
          id="terms"
          checked={formData.terms_accepted}
          onCheckedChange={(checked) => setFormData({ ...formData, terms_accepted: checked })}
        />
        <Label htmlFor="terms" className="text-sm font-normal cursor-pointer">
          I accept the{' '}
          <a href={'/terms'} target="_blank" className="text-purple-600 hover:underline">
            Service Provider Terms & Conditions
          </a>
        </Label>
      </div>

      <div className="flex gap-3 pt-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={loading} className="flex-1">
          Cancel
        </Button>
        <Button type="submit" disabled={loading} className="flex-1 bg-purple-600 hover:bg-purple-700">
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Enabling...
            </>
          ) : (
            'Enable Service Provider'
          )}
        </Button>
      </div>
    </form>
  );
}
import React, { useState } from 'react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Zap, Tag, Percent, Calendar } from 'lucide-react';

// Category-aware deal options
const DEAL_OPTIONS = {
  sale: [
    { value: 'new', label: 'New Arrival', icon: Tag },
    { value: 'hot', label: 'Hot Deal', icon: Zap },
    { value: 'flash_sale', label: 'Flash Sale', icon: Zap },
    { value: 'discount', label: '% Off', icon: Percent, requiresPrice: true },
    { value: 'limited_time', label: 'Limited Time', icon: Zap },
    { value: 'limited_stock', label: 'Limited Stock', icon: Tag }
  ],
  rent: [
    { value: 'promo', label: 'Promo', icon: Tag },
    { value: 'discounted_rent', label: 'Discounted Rent', icon: Percent },
    { value: 'no_agent_fee', label: 'No Agent Fee', icon: Tag },
    { value: 'new_listing', label: 'New Listing', icon: Tag }
  ],
  service: [
    { value: 'promo', label: 'Promo', icon: Tag },
    { value: 'free_consultation', label: 'Free Consultation', icon: Tag },
    { value: 'limited_offer', label: 'Limited Offer', icon: Zap },
    { value: 'available_today', label: 'Available Today', icon: Zap }
  ],
  job: [
    { value: 'urgent_hiring', label: 'Urgent Hiring', icon: Zap },
    { value: 'featured', label: 'Featured', icon: Tag },
    { value: 'new_today', label: 'New Today', icon: Tag }
  ],
  kids: [
    { value: 'new', label: 'New Arrival', icon: Tag },
    { value: 'hot', label: 'Hot Deal', icon: Zap },
    { value: 'flash_sale', label: 'Flash Sale', icon: Zap },
    { value: 'discount', label: '% Off', icon: Percent, requiresPrice: true },
    { value: 'limited_time', label: 'Limited Time', icon: Zap },
    { value: 'limited_stock', label: 'Limited Stock', icon: Tag }
  ]
};

export default function DealSelector({ listingType, value = {}, onChange }) {
  const options = DEAL_OPTIONS[listingType] || [];
  const [dealData, setDealData] = useState({
    is_deal: value.is_deal || false,
    deal_type: value.deal_type || '',
    deal_text: value.deal_text || '',
    original_price: value.original_price || '',
    discount_price: value.discount_price || '',
    discount_percentage: value.discount_percentage || '',
    deal_end_date: value.deal_end_date || ''
  });

  const selectedOption = options.find(opt => opt.value === dealData.deal_type);

  const handleToggleDeal = () => {
    const newValue = {
      ...dealData,
      is_deal: !dealData.is_deal,
      deal_type: !dealData.is_deal ? (options[0]?.value || '') : ''
    };
    setDealData(newValue);
    onChange(newValue);
  };

  const handleSelectType = (type) => {
    const newValue = { ...dealData, deal_type: type };
    setDealData(newValue);
    onChange(newValue);
  };

  const handleFieldChange = (field, val) => {
    const newValue = { ...dealData, [field]: val };
    
    // Auto-calculate discount percentage
    if (field === 'original_price' || field === 'discount_price') {
      const orig = parseFloat(field === 'original_price' ? val : dealData.original_price);
      const disc = parseFloat(field === 'discount_price' ? val : dealData.discount_price);
      if (orig && disc && orig > disc) {
        newValue.discount_percentage = Math.round(((orig - disc) / orig) * 100);
      }
    }
    
    setDealData(newValue);
    onChange(newValue);
  };

  if (options.length === 0) return null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Label className="text-base font-semibold">Deal / Badge (Optional)</Label>
        <button
          type="button"
          onClick={handleToggleDeal}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            dealData.is_deal
              ? 'bg-emerald-600 text-white'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          {dealData.is_deal ? 'Deal Enabled' : 'Add Deal'}
        </button>
      </div>

      {dealData.is_deal && (
        <Card className="p-4 space-y-4">
          {/* Deal Type Selection */}
          <div>
            <Label className="text-sm mb-2 block">Select Deal Type</Label>
            <div className="grid grid-cols-2 gap-2">
              {options.map((option) => {
                const Icon = option.icon;
                const isSelected = dealData.deal_type === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => handleSelectType(option.value)}
                    className={`p-3 rounded-lg border-2 transition-all text-left ${
                      isSelected
                        ? 'border-emerald-600 bg-emerald-50'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Icon className={`w-4 h-4 ${isSelected ? 'text-emerald-600' : 'text-slate-400'}`} />
                      <span className={`text-sm font-medium ${isSelected ? 'text-emerald-900' : 'text-slate-700'}`}>
                        {option.label}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Price Fields for Discount Deals */}
          {selectedOption?.requiresPrice && (
            <div className="space-y-3">
              <div>
                <Label htmlFor="original_price" className="text-sm">Original Price (CFA)</Label>
                <Input
                  id="original_price"
                  type="number"
                  value={dealData.original_price}
                  onChange={(e) => handleFieldChange('original_price', e.target.value)}
                  placeholder="e.g., 50000"
                />
              </div>
              <div>
                <Label htmlFor="discount_price" className="text-sm">Discounted Price (CFA)</Label>
                <Input
                  id="discount_price"
                  type="number"
                  value={dealData.discount_price}
                  onChange={(e) => handleFieldChange('discount_price', e.target.value)}
                  placeholder="e.g., 40000"
                />
              </div>
              {dealData.discount_percentage > 0 && (
                <Badge className="bg-emerald-100 text-emerald-700">
                  {dealData.discount_percentage}% OFF
                </Badge>
              )}
            </div>
          )}

          {/* Custom Deal Text */}
          <div>
            <Label htmlFor="deal_text" className="text-sm">
              Custom Badge Text (Optional)
            </Label>
            <Input
              id="deal_text"
              value={dealData.deal_text}
              onChange={(e) => handleFieldChange('deal_text', e.target.value)}
              placeholder="e.g., 'Limited Time Only'"
              maxLength={30}
            />
          </div>

          {/* End Date */}
          <div>
            <Label htmlFor="deal_end_date" className="text-sm flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              Deal End Date (Optional)
            </Label>
            <Input
              id="deal_end_date"
              type="date"
              value={dealData.deal_end_date ? dealData.deal_end_date.split('T')[0] : ''}
              onChange={(e) => handleFieldChange('deal_end_date', e.target.value)}
              min={new Date().toISOString().split('T')[0]}
            />
          </div>
        </Card>
      )}
    </div>
  );
}
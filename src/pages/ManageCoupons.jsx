import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { getVendorCoupons, isCouponCodeUnique } from '@/components/utils/couponHelper';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Trash2, Edit2, Plus, Loader2 } from 'lucide-react';
import { useAuth } from '@/components/auth/AuthContext';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';

export default function ManageCoupons() {
  const { user, isLoadingAuth } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [selectedVendorId, setSelectedVendorId] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    code: '',
    discount_type: 'percent',
    discount_value: 10,
    applies_to: 'shop',
    product_ids: [],
    start_date: new Date().toISOString().split('T')[0],
    end_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    usage_limit: '',
    min_order_amount: '',
    is_active: true,
  });

  const [errors, setErrors] = useState({});

  // For admins, allow selecting a vendor
  const vendorIdToUse = user?.role === 'admin' && selectedVendorId ? selectedVendorId : user?.id;

  // Fetch vendor's coupons
  const { data: coupons = [], isLoading: couponsLoading } = useQuery({
    queryKey: ['vendorCoupons', vendorIdToUse],
    queryFn: () => getVendorCoupons(vendorIdToUse, true),
    enabled: !!vendorIdToUse,
  });

  // Create/Update mutation
  const saveMutation = useMutation({
    mutationFn: async (data) => {
      const validationErrors = validateForm(data);
      if (Object.keys(validationErrors).length > 0) {
        setErrors(validationErrors);
        throw new Error('Validation failed');
      }

      const payload = {
        vendor_id: vendorIdToUse,
        code: data.code.toUpperCase(),
        title: data.title,
        discount_type: data.discount_type,
        discount_value: parseFloat(data.discount_value),
        applies_to: data.applies_to,
        product_ids: data.applies_to === 'shop' ? [] : data.product_ids,
        start_date: new Date(data.start_date).toISOString(),
        end_date: new Date(data.end_date).toISOString(),
        usage_limit: data.usage_limit ? parseInt(data.usage_limit) : null,
        min_order_amount: data.min_order_amount ? parseFloat(data.min_order_amount) : null,
        is_active: data.is_active,
      };

      if (editingId) {
        return base44.entities.Coupon.update(editingId, payload);
      }
      return base44.entities.Coupon.create(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendorCoupons'] });
      resetForm();
      setShowForm(false);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (couponId) => base44.entities.Coupon.delete(couponId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendorCoupons'] });
    },
  });

  const validateForm = (data) => {
    const errs = {};

    if (!data.title.trim()) errs.title = 'Title is required';
    if (!data.code.trim()) errs.code = 'Code is required';
    if (data.discount_value <= 0) errs.discount_value = 'Discount must be > 0';
    if (new Date(data.end_date) <= new Date(data.start_date)) {
      errs.end_date = 'End date must be after start date';
    }

    return errs;
  };

  const resetForm = () => {
    setFormData({
      title: '',
      code: '',
      discount_type: 'percent',
      discount_value: 10,
      applies_to: 'shop',
      product_ids: [],
      start_date: new Date().toISOString().split('T')[0],
      end_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      usage_limit: '',
      min_order_amount: '',
      is_active: true,
    });
    setErrors({});
    setEditingId(null);
  };

  const handleEdit = (coupon) => {
    setFormData({
      title: coupon.title,
      code: coupon.code,
      discount_type: coupon.discount_type,
      discount_value: coupon.discount_value,
      applies_to: coupon.applies_to,
      product_ids: coupon.product_ids || [],
      start_date: coupon.start_date.split('T')[0],
      end_date: coupon.end_date.split('T')[0],
      usage_limit: coupon.usage_limit || '',
      min_order_amount: coupon.min_order_amount || '',
      is_active: coupon.is_active,
    });
    setEditingId(coupon.id);
    setShowForm(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    saveMutation.mutate(formData);
  };

  const activeCoupons = coupons.filter((c) => c.is_active && new Date(c.end_date) >= new Date());
  const expiredCoupons = coupons.filter((c) => !c.is_active || new Date(c.end_date) < new Date());

  if (isLoadingAuth) {
    return <div className="p-4">Loading...</div>;
  }

  if (!user) {
    return (
      <div className="p-4">
        <p>Please log in to manage coupons.</p>
        <Button onClick={() => base44.auth.redirectToLogin()}>Log In</Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8 pb-20 md:pb-8">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold">Manage Coupons</h1>
          <Button
            onClick={() => {
              if (showForm) {
                setShowForm(false);
                resetForm();
              } else {
                setShowForm(true);
              }
            }}
            className="bg-emerald-600 hover:bg-emerald-700"
          >
            <Plus className="w-4 h-4 mr-2" />
            {showForm ? 'Cancel' : 'Create Coupon'}
          </Button>
        </div>

        {/* Admin vendor selector */}
        {user?.role === 'admin' && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
            <Label className="text-sm font-semibold mb-2 block">Select Vendor</Label>
            <Input
              placeholder="Enter vendor ID or leave empty for your own"
              value={selectedVendorId || ''}
              onChange={(e) => setSelectedVendorId(e.target.value || null)}
              className="mt-1"
            />
            {selectedVendorId && (
              <p className="text-xs text-slate-600 mt-2">
                Managing coupons for vendor: <code className="bg-white px-2 py-1 rounded">{selectedVendorId}</code>
              </p>
            )}
          </div>
        )}

        {/* Form */}
        {showForm && (
          <div className="bg-white rounded-2xl p-6 shadow-sm mb-8">
            <h2 className="text-xl font-bold mb-6">
              {editingId ? 'Edit Coupon' : 'Create New Coupon'}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label>Title</Label>
                  <Input
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="e.g., Weekend Promo"
                    className="mt-1"
                  />
                  {errors.title && <p className="text-red-500 text-sm mt-1">{errors.title}</p>}
                </div>

                <div>
                  <Label>Code (Auto-Uppercase)</Label>
                  <Input
                    value={formData.code}
                    onChange={(e) =>
                      setFormData({ ...formData, code: e.target.value.toUpperCase() })
                    }
                    placeholder="e.g., FINDAM10"
                    className="mt-1 font-mono uppercase"
                  />
                  {errors.code && <p className="text-red-500 text-sm mt-1">{errors.code}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label>Discount Type</Label>
                  <Select
                    value={formData.discount_type}
                    onValueChange={(v) =>
                      setFormData({ ...formData, discount_type: v })
                    }
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="percent">Percentage (%)</SelectItem>
                      <SelectItem value="fixed">Fixed Amount (CFA)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Discount Value</Label>
                  <Input
                    type="number"
                    value={formData.discount_value}
                    onChange={(e) =>
                      setFormData({ ...formData, discount_value: e.target.value })
                    }
                    placeholder="10"
                    className="mt-1"
                  />
                  {errors.discount_value && (
                    <p className="text-red-500 text-sm mt-1">{errors.discount_value}</p>
                  )}
                </div>

                <div>
                  <Label>Applies To</Label>
                  <Select
                    value={formData.applies_to}
                    onValueChange={(v) => setFormData({ ...formData, applies_to: v })}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="shop">Entire Shop</SelectItem>
                      <SelectItem value="products">Specific Products</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label>Start Date</Label>
                  <Input
                    type="date"
                    value={formData.start_date}
                    onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label>End Date</Label>
                  <Input
                    type="date"
                    value={formData.end_date}
                    onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                    className="mt-1"
                  />
                  {errors.end_date && <p className="text-red-500 text-sm mt-1">{errors.end_date}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label>Usage Limit (Leave empty for unlimited)</Label>
                  <Input
                    type="number"
                    value={formData.usage_limit}
                    onChange={(e) => setFormData({ ...formData, usage_limit: e.target.value })}
                    placeholder="e.g., 50"
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label>Minimum Order Amount (Optional)</Label>
                  <Input
                    type="number"
                    value={formData.min_order_amount}
                    onChange={(e) =>
                      setFormData({ ...formData, min_order_amount: e.target.value })
                    }
                    placeholder="e.g., 50000"
                    className="mt-1"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="is_active"
                  checked={formData.is_active}
                  onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                  className="w-4 h-4"
                />
                <Label htmlFor="is_active" className="mb-0">
                  Active
                </Label>
              </div>

              <div className="flex gap-2">
                <Button type="submit" disabled={saveMutation.isPending} className="flex-1">
                  {saveMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  {editingId ? 'Update Coupon' : 'Create Coupon'}
                </Button>
              </div>
            </form>
          </div>
        )}

        {/* Active Coupons */}
        {activeCoupons.length > 0 && (
          <div className="mb-8">
            <h2 className="text-xl font-bold mb-4">Active Coupons</h2>
            <div className="space-y-2">
              {activeCoupons.map((coupon) => (
                <div
                  key={coupon.id}
                  className="bg-white p-4 rounded-lg border border-slate-100 flex items-center justify-between"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-1">
                      <p className="font-bold text-lg">{coupon.title}</p>
                      <code className="bg-slate-100 px-2 py-1 rounded text-sm font-mono">
                        {coupon.code}
                      </code>
                    </div>
                    <p className="text-sm text-slate-600">
                      {coupon.discount_type === 'percent'
                        ? `${coupon.discount_value}% off`
                        : `${coupon.discount_value} CFA off`}
                      {' • '}
                      Used: {coupon.used_count}
                      {coupon.usage_limit ? `/${coupon.usage_limit}` : ''}
                      {' • '}
                      Ends: {new Date(coupon.end_date).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="icon"
                      variant="outline"
                      onClick={() => handleEdit(coupon)}
                    >
                      <Edit2 className="w-4 h-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="outline"
                      onClick={() => {
                        if (
                          confirm('Are you sure? This cannot be undone.')
                        ) {
                          deleteMutation.mutate(coupon.id);
                        }
                      }}
                      disabled={deleteMutation.isPending}
                    >
                      <Trash2 className="w-4 h-4 text-red-500" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Expired Coupons */}
        {expiredCoupons.length > 0 && (
          <div>
            <h2 className="text-lg font-bold mb-4 text-slate-500">Expired Coupons</h2>
            <div className="space-y-2">
              {expiredCoupons.map((coupon) => (
                <div
                  key={coupon.id}
                  className="bg-slate-50 p-4 rounded-lg border border-slate-200 opacity-60"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-bold">{coupon.title}</p>
                      <p className="text-sm text-slate-600">
                        {coupon.code} • {coupon.used_count} uses
                      </p>
                    </div>
                    <Button
                      size="icon"
                      variant="outline"
                      onClick={() => {
                        if (confirm('Are you sure?')) {
                          deleteMutation.mutate(coupon.id);
                        }
                      }}
                      disabled={deleteMutation.isPending}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {couponsLoading && <p>Loading coupons...</p>}
        {!couponsLoading && coupons.length === 0 && (
          <div className="text-center py-12">
            <p className="text-slate-600 mb-4">No coupons yet. Create your first one!</p>
            <Button onClick={() => setShowForm(true)} className="bg-emerald-600">
              <Plus className="w-4 h-4 mr-2" />
              Create Coupon
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
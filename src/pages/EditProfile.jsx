import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { useMutation } from '@tanstack/react-query';
import { User, Upload, Loader2, Shield, CheckCircle, Store } from 'lucide-react';
import ShopSettings from '@/components/settings/ShopSettings';
import AccountTypeSelector from '@/components/settings/AccountTypeSelector';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import EmailPreferences from '@/components/settings/EmailPreferences';
import DeleteAccount from '@/components/settings/DeleteAccount';
import UpgradeAccount from '@/components/dashboard/UpgradeAccount';

export default function EditProfile() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [formData, setFormData] = useState({
    display_name: '',
    phone: '',
    profile_picture: '',
    bio: '',
    whatsapp: '',
    facebook: '',
    instagram: '',
    twitter: '',
    accountType: 'personal'
  });

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const u = await base44.auth.me();
      setUser(u);
      setFormData({
        display_name: u.display_name || u.full_name || '',
        phone: u.phone || '',
        profile_picture: u.profile_picture || '',
        bio: u.bio || '',
        whatsapp: u.whatsapp || '',
        facebook: u.facebook || '',
        instagram: u.instagram || '',
        twitter: u.twitter || '',
        accountType: u.accountType || 'personal'
      });
    } catch (e) {
      base44.auth.redirectToLogin();
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setFormData(prev => ({ ...prev, profile_picture: file_url }));
      toast.success('Profile picture uploaded!');
    } catch (error) {
      toast.error('Failed to upload image');
    } finally {
      setUploading(false);
    }
  };

  const updateProfileMutation = useMutation({
    mutationFn: async () => {
      // Update all fields using User entity (display_name is custom field)
      await base44.entities.User.update(user.id, {
        display_name: formData.display_name,
        phone: formData.phone,
        profile_picture: formData.profile_picture,
        bio: formData.bio,
        whatsapp: formData.whatsapp,
        facebook: formData.facebook,
        instagram: formData.instagram,
        twitter: formData.twitter,
        accountType: formData.accountType
      });
    },
    onSuccess: async () => {
      toast.success('Profile updated successfully!');
      await loadUser();
      navigate(createPageUrl('UserProfile') + `?id=${user.id}`);
    },
    onError: (error) => {
      console.error('Update error:', error);
      toast.error('Failed to update profile: ' + (error.message || 'Unknown error'));
    }
  });

  if (!user) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <div className="animate-spin w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full mx-auto" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-800 mb-2">Edit Profile</h1>
        <p className="text-slate-600">Update your profile information</p>
      </div>

      {/* Verification Status */}
      {user.is_verified ? (
        <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-xl flex items-center justify-between">
          <div className="flex items-center gap-3">
            <CheckCircle className="w-5 h-5 text-green-600" />
            <span className="text-green-800 font-medium">Verified Seller</span>
          </div>
        </div>
      ) : user.verification_status === 'pending' ? (
        <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-xl flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Shield className="w-5 h-5 text-yellow-600" />
            <span className="text-yellow-800 font-medium">Verification Pending</span>
          </div>
        </div>
      ) : (
        <div className="mb-6 p-4 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Shield className="w-5 h-5 text-slate-400" />
            <span className="text-slate-600">Get verified to build trust with buyers</span>
          </div>
          <Button
            onClick={() => navigate(createPageUrl('VerifySeller'))}
            size="sm"
            className="bg-emerald-600 hover:bg-emerald-700"
          >
            Get Verified
          </Button>
        </div>
      )}

      <div className="space-y-6">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
        <div className="space-y-6">
          {/* Profile Picture */}
          <div>
            <Label>Profile Picture</Label>
            <div className="flex items-center gap-4 mt-2">
              {formData.profile_picture ? (
                <img
                  src={formData.profile_picture}
                  alt="Profile"
                  className="w-24 h-24 rounded-xl object-cover border-2 border-slate-200"
                />
              ) : (
                <div className="w-24 h-24 rounded-xl bg-slate-100 flex items-center justify-center border-2 border-slate-200">
                  <User className="w-12 h-12 text-slate-400" />
                </div>
              )}
              <div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                  id="profile-upload"
                  disabled={uploading}
                />
                <label htmlFor="profile-upload">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={uploading}
                    className="cursor-pointer"
                    onClick={() => document.getElementById('profile-upload').click()}
                  >
                    {uploading ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Uploading...
                      </>
                    ) : (
                      <>
                        <Upload className="w-4 h-4 mr-2" />
                        Upload Photo
                      </>
                    )}
                  </Button>
                </label>
              </div>
            </div>
          </div>

          {/* Basic Info */}
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="display_name">Display Name</Label>
              <Input
                id="display_name"
                type="text"
                placeholder="Your display name"
                value={formData.display_name}
                onChange={(e) => setFormData(prev => ({ ...prev, display_name: e.target.value }))}
                className="mt-2"
                required
              />
            </div>
            <div>
              <Label htmlFor="phone">Phone Number</Label>
              <Input
                id="phone"
                type="tel"
                placeholder="+237 XXX XXX XXX"
                value={formData.phone}
                onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                className="mt-2"
              />
            </div>
          </div>

          {/* Bio */}
          <div>
            <Label htmlFor="bio">Bio</Label>
            <Textarea
              id="bio"
              placeholder="Tell others about yourself..."
              value={formData.bio}
              onChange={(e) => setFormData(prev => ({ ...prev, bio: e.target.value }))}
              className="mt-2 h-24"
              maxLength={500}
            />
            <p className="text-xs text-slate-500 mt-1">{formData.bio.length}/500 characters</p>
          </div>

          {/* Contact Info */}
          <div>
            <Label htmlFor="whatsapp">WhatsApp Number</Label>
            <Input
              id="whatsapp"
              type="tel"
              placeholder="+237 XXX XXX XXX"
              value={formData.whatsapp}
              onChange={(e) => setFormData(prev => ({ ...prev, whatsapp: e.target.value }))}
              className="mt-2"
            />
          </div>

          {/* Social Media */}
          <div>
            <Label className="text-base font-semibold mb-3 block">Social Media</Label>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="facebook" className="text-sm">Facebook URL</Label>
                <Input
                  id="facebook"
                  type="url"
                  placeholder="https://facebook.com/..."
                  value={formData.facebook}
                  onChange={(e) => setFormData(prev => ({ ...prev, facebook: e.target.value }))}
                  className="mt-2"
                />
              </div>
              <div>
                <Label htmlFor="instagram" className="text-sm">Instagram Handle</Label>
                <Input
                  id="instagram"
                  placeholder="@username"
                  value={formData.instagram}
                  onChange={(e) => setFormData(prev => ({ ...prev, instagram: e.target.value }))}
                  className="mt-2"
                />
              </div>
              <div>
                <Label htmlFor="twitter" className="text-sm">Twitter Handle</Label>
                <Input
                  id="twitter"
                  placeholder="@username"
                  value={formData.twitter}
                  onChange={(e) => setFormData(prev => ({ ...prev, twitter: e.target.value }))}
                  className="mt-2"
                />
              </div>
            </div>
          </div>



          {/* Actions */}
          <div className="flex gap-3 pt-4">
            <Button
              onClick={() => updateProfileMutation.mutate()}
              disabled={updateProfileMutation.isPending}
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              {updateProfileMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                'Save Changes'
              )}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate(-1)}
            >
              Cancel
            </Button>
          </div>
        </div>
        </div>

        {/* Account Upgrade - Always show (handles all account types) */}
        <UpgradeAccount user={user} onUpgradeComplete={loadUser} />

        {/* Email Preferences */}
        <EmailPreferences user={user} onUpdate={loadUser} />

        {/* Shop Settings */}
        <ShopSettings user={user} onUpdate={loadUser} />

        {/* Account Deletion */}
        <DeleteAccount user={user} />
      </div>
    </div>
  );
}
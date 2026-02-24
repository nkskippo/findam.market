import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { Shield, Upload, CheckCircle, AlertCircle, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';

export default function VerifyID() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    id_document_type: '',
    id_number: '',
    full_legal_name: '',
    date_of_birth: '',
    address: '',
    id_document_url: ''
  });

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const u = await base44.auth.me();
      setUser(u);
      
      // Pre-fill if user has already submitted
      if (u.verification_status === 'pending' || u.verification_status === 'approved') {
        setFormData({
          id_document_type: u.id_type || '',
          id_number: u.id_number || '',
          full_legal_name: u.full_name || '',
          date_of_birth: u.date_of_birth || '',
          address: u.address || '',
          id_document_url: u.id_photo_url || u.verification_documents?.[0] || ''
        });
      }
    } catch (e) {
      base44.auth.redirectToLogin(window.location.href);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error('File too large. Maximum 5MB');
      return;
    }

    setLoading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setFormData(prev => ({ ...prev, id_document_url: file_url }));
      toast.success('ID uploaded successfully');
    } catch (error) {
      toast.error('Failed to upload ID');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.id_document_url) {
      toast.error('Please upload your ID document');
      return;
    }

    if (!formData.id_document_type || !formData.id_number || !formData.full_legal_name) {
      toast.error('Please fill in all required fields');
      return;
    }

    setLoading(true);
    try {
      // Store in verification_documents array + update verification_status
      await base44.auth.updateMe({
        id_number: formData.id_number,
        id_type: formData.id_document_type,
        id_photo_url: formData.id_document_url,
        verification_status: 'pending',
        verification_documents: [formData.id_document_url],
        verification_method: 'id_card'
      });

      toast.success('ID verification submitted! We\'ll review it within 24 hours');
      navigate(createPageUrl('Dashboard'));
    } catch (error) {
      toast.error('Failed to submit verification');
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <div className="animate-spin w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full mx-auto" />
      </div>
    );
  }

  if (user.verification_status === 'approved' && user.verification_level === 2) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-blue-100 flex items-center justify-center">
          <CheckCircle className="w-10 h-10 text-blue-600" />
        </div>
        <h1 className="text-2xl font-bold text-slate-800 mb-4">🛡️ ID Verified!</h1>
        <p className="text-slate-600 mb-8">Your identity has been verified with ID card. You now have the blue badge.</p>
        <Button onClick={() => navigate(createPageUrl('Dashboard'))}>
          Go to Dashboard
        </Button>
      </div>
    );
  }

  if (user.verification_status === 'pending') {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-yellow-100 flex items-center justify-center">
          <AlertCircle className="w-10 h-10 text-yellow-600" />
        </div>
        <h1 className="text-2xl font-bold text-slate-800 mb-4">Verification Pending</h1>
        <p className="text-slate-600 mb-8">We're reviewing your ID. This usually takes up to 24 hours.</p>
        <Button onClick={() => navigate(createPageUrl('Dashboard'))}>
          Go to Dashboard
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center">
            <Shield className="w-6 h-6 text-emerald-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Verify Your ID</h1>
            <p className="text-slate-600">Required to post ads and sell on FindAm</p>
          </div>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-sm text-blue-800">
          <p className="font-medium mb-2">✅ ID Verification = Final verification (Blue badge)</p>
          <p className="mb-2">Gives the highest trust and score.</p>
          <ul className="space-y-1 text-blue-700">
            <li>• Protects buyers from scams and fraud</li>
            <li>• Your ID is stored securely and only shared with authorities in fraud cases</li>
            <li>• Builds trust and increases your credibility</li>
            <li>• Required by law for e-commerce platforms in Cameroon</li>
          </ul>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 bg-white rounded-2xl border border-slate-100 p-6">
        <div>
          <Label>ID Document Type *</Label>
          <Select 
            value={formData.id_document_type} 
            onValueChange={(value) => setFormData(prev => ({ ...prev, id_document_type: value }))}
          >
            <SelectTrigger className="mt-2">
              <SelectValue placeholder="Select document type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="national_id">National ID Card</SelectItem>
              <SelectItem value="passport">Passport</SelectItem>
              <SelectItem value="drivers_license">Driver's License</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label>Full Legal Name (as on ID) *</Label>
          <Input
            value={formData.full_legal_name}
            onChange={(e) => setFormData(prev => ({ ...prev, full_legal_name: e.target.value }))}
            placeholder="Enter your full name"
            className="mt-2"
            required
          />
        </div>

        <div>
          <Label>ID Number *</Label>
          <Input
            value={formData.id_number}
            onChange={(e) => setFormData(prev => ({ ...prev, id_number: e.target.value }))}
            placeholder="Enter your ID number"
            className="mt-2"
            required
          />
          <p className="text-xs text-slate-500 mt-1">This will be used for legal purposes in case of fraud</p>
        </div>

        <div>
          <Label>Date of Birth *</Label>
          <Input
            type="date"
            value={formData.date_of_birth}
            onChange={(e) => setFormData(prev => ({ ...prev, date_of_birth: e.target.value }))}
            className="mt-2"
            required
          />
        </div>

        <div>
          <Label>Physical Address *</Label>
          <Input
            value={formData.address}
            onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
            placeholder="Enter your full address"
            className="mt-2"
            required
          />
        </div>

        <div>
          <Label>Upload ID Document *</Label>
          <div className="mt-2">
            {formData.id_document_url ? (
              <div className="border-2 border-dashed border-emerald-300 rounded-xl p-4 bg-emerald-50">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <FileText className="w-8 h-8 text-emerald-600" />
                    <div>
                      <p className="font-medium text-slate-800">ID uploaded</p>
                      <p className="text-sm text-slate-500">Click to change</p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => document.getElementById('id-upload').click()}
                  >
                    Change
                  </Button>
                </div>
              </div>
            ) : (
              <div
                onClick={() => document.getElementById('id-upload').click()}
                className="border-2 border-dashed border-slate-300 rounded-xl p-8 text-center cursor-pointer hover:border-emerald-500 hover:bg-emerald-50 transition-colors"
              >
                <Upload className="w-12 h-12 text-slate-400 mx-auto mb-3" />
                <p className="text-slate-600 mb-1">Click to upload ID document</p>
                <p className="text-sm text-slate-500">PNG, JPG, PDF (Max 5MB)</p>
              </div>
            )}
            <input
              id="id-upload"
              type="file"
              accept="image/*,application/pdf"
              onChange={handleFileUpload}
              className="hidden"
            />
          </div>
          <p className="text-xs text-slate-500 mt-2">
            Take a clear photo of your ID. Make sure all details are readable.
          </p>
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800">
          <p className="font-medium mb-1">⚠️ Important</p>
          <p>Your ID information is encrypted and stored securely. It will only be shared with law enforcement in cases of confirmed fraud or scam.</p>
        </div>

        <Button type="submit" disabled={loading} className="w-full bg-emerald-600 hover:bg-emerald-700 h-12">
          {loading ? 'Submitting...' : 'Submit for Verification'}
        </Button>
      </form>
    </div>
  );
}
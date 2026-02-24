import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  Shield, AlertTriangle, Ban, FileText, Phone, Mail, 
  MapPin, Calendar, CheckCircle, Eye, Scale, Upload
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { format } from 'date-fns';
import { toast } from 'sonner';

export default function AdminFraud() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [createCaseDialog, setCreateCaseDialog] = useState({ open: false, report: null, reportedUser: null });
  const [caseDetailsDialog, setCaseDetailsDialog] = useState({ open: false, fraudCase: null });
  
  const [newCase, setNewCase] = useState({
    fraud_type: '',
    amount_lost: '',
    description: '',
    victim_name: '',
    victim_phone: '',
    victim_email: '',
    evidence_urls: []
  });

  useEffect(() => {
    checkAuth();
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

  const { data: userReports = [] } = useQuery({
    queryKey: ['admin-user-reports'],
    queryFn: () => base44.entities.UserReport.list('-created_date'),
    enabled: !!user
  });

  const { data: adReports = [] } = useQuery({
    queryKey: ['admin-ad-reports'],
    queryFn: () => base44.entities.Report.list('-created_date'),
    enabled: !!user
  });

  const { data: fraudCases = [] } = useQuery({
    queryKey: ['fraud-cases'],
    queryFn: () => base44.entities.FraudCase.list('-created_date'),
    enabled: !!user
  });

  const { data: allUsers = [] } = useQuery({
    queryKey: ['all-users'],
    queryFn: () => base44.entities.User.list('-created_date'),
    enabled: !!user
  });

  const fraudReports = [...userReports, ...adReports].filter(r => 
    ['scam', 'fraud', 'fake', 'fake_profile'].includes(r.reason)
  );

  const pendingIDVerifications = allUsers.filter(u => u.id_verification_status === 'pending');

  const createFraudCaseMutation = useMutation({
    mutationFn: async (caseData) => {
      const caseNumber = `FC-${Date.now().toString().slice(-8)}`;
      return await base44.entities.FraudCase.create({
        case_number: caseNumber,
        ...caseData,
        status: 'reported'
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['fraud-cases'] });
      toast.success('Fraud case created');
      setCreateCaseDialog({ open: false, report: null, reportedUser: null });
      resetCaseForm();
    }
  });

  const updateFraudCaseMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.FraudCase.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['fraud-cases'] });
      toast.success('Case updated');
    }
  });

  const banUserMutation = useMutation({
    mutationFn: async ({ userId, reason }) => {
      await base44.entities.User.update(userId, {
        is_blacklisted: true,
        blacklist_reason: reason,
        blacklisted_at: new Date().toISOString()
      });

      // Deactivate all user's ads
      const userAds = await base44.entities.Ad.filter({ seller_id: userId });
      for (const ad of userAds) {
        await base44.entities.Ad.update(ad.id, { status: 'rejected' });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-users'] });
      queryClient.invalidateQueries({ queryKey: ['admin-ads'] });
      toast.success('User banned and all ads deactivated');
    }
  });

  const approveIDMutation = useMutation({
    mutationFn: ({ userId }) => base44.entities.User.update(userId, {
      id_verification_status: 'approved',
      id_verified: true,
      id_verified_at: new Date().toISOString()
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-users'] });
      toast.success('ID verification approved');
    }
  });

  const rejectIDMutation = useMutation({
    mutationFn: ({ userId, reason }) => base44.entities.User.update(userId, {
      id_verification_status: 'rejected',
      verification_notes: reason
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-users'] });
      toast.success('ID verification rejected');
    }
  });

  const resetCaseForm = () => {
    setNewCase({
      fraud_type: '',
      amount_lost: '',
      description: '',
      victim_name: '',
      victim_phone: '',
      victim_email: '',
      evidence_urls: []
    });
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setNewCase(prev => ({
        ...prev,
        evidence_urls: [...prev.evidence_urls, file_url]
      }));
      toast.success('Evidence uploaded');
    } catch (error) {
      toast.error('Failed to upload file');
    }
  };

  const handleCreateCase = async () => {
    const report = createCaseDialog.report;
    const reportedUser = createCaseDialog.reportedUser;

    if (!newCase.fraud_type || !newCase.description) {
      toast.error('Please fill in required fields');
      return;
    }

    await createFraudCaseMutation.mutateAsync({
      reported_user_id: reportedUser.id,
      reported_user_name: reportedUser.full_name || reportedUser.full_name,
      reported_user_phone: reportedUser.whatsapp || reportedUser.phone,
      reported_user_id_number: reportedUser.id_number,
      reported_user_address: reportedUser.address,
      related_ad_id: report?.ad_id,
      ...newCase
    });
  };

  if (!user) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <div className="animate-spin w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full mx-auto" />
      </div>
    );
  }

  const stats = {
    totalFraudReports: fraudReports.length,
    pendingFraudReports: fraudReports.filter(r => r.status === 'pending').length,
    openCases: fraudCases.filter(c => !['resolved', 'closed'].includes(c.status)).length,
    reportedToPolice: fraudCases.filter(c => c.status === 'reported_to_police').length,
    bannedUsers: allUsers.filter(u => u.is_blacklisted).length,
    pendingIDVerifications: pendingIDVerifications.length
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex items-center gap-3 mb-8">
        <div className="p-3 bg-red-100 rounded-xl">
          <Shield className="w-6 h-6 text-red-600" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Fraud Management</h1>
          <p className="text-slate-600">Handle scams, verify IDs, and report to authorities</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
        <div className="bg-white rounded-xl p-4 border border-slate-100">
          <AlertTriangle className="w-5 h-5 text-orange-500 mb-2" />
          <p className="text-2xl font-bold text-slate-800">{stats.totalFraudReports}</p>
          <p className="text-xs text-slate-500">Fraud Reports</p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-slate-100">
          <FileText className="w-5 h-5 text-blue-500 mb-2" />
          <p className="text-2xl font-bold text-slate-800">{stats.openCases}</p>
          <p className="text-xs text-slate-500">Open Cases</p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-slate-100">
          <Scale className="w-5 h-5 text-purple-500 mb-2" />
          <p className="text-2xl font-bold text-slate-800">{stats.reportedToPolice}</p>
          <p className="text-xs text-slate-500">Police Reports</p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-slate-100">
          <Ban className="w-5 h-5 text-red-500 mb-2" />
          <p className="text-2xl font-bold text-slate-800">{stats.bannedUsers}</p>
          <p className="text-xs text-slate-500">Banned Users</p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-slate-100">
          <Shield className="w-5 h-5 text-emerald-500 mb-2" />
          <p className="text-2xl font-bold text-slate-800">{stats.pendingIDVerifications}</p>
          <p className="text-xs text-slate-500">ID Verifications</p>
        </div>
      </div>

      <Tabs defaultValue="id-verifications" className="space-y-6">
        <TabsList>
          <TabsTrigger value="id-verifications">ID Verifications ({stats.pendingIDVerifications})</TabsTrigger>
          <TabsTrigger value="fraud-reports">Fraud Reports ({stats.pendingFraudReports})</TabsTrigger>
          <TabsTrigger value="cases">Legal Cases ({fraudCases.length})</TabsTrigger>
          <TabsTrigger value="banned">Banned Users ({stats.bannedUsers})</TabsTrigger>
        </TabsList>

        {/* ID Verifications Tab */}
        <TabsContent value="id-verifications">
          <div className="bg-white rounded-xl border border-slate-100 overflow-hidden">
            <div className="divide-y divide-slate-100">
              {pendingIDVerifications.map((u) => (
                <div key={u.id} className="p-6 hover:bg-slate-50">
                  <div className="flex items-start justify-between gap-4 mb-4">
                    <div className="flex-1">
                      <h3 className="font-semibold text-slate-800 mb-2">{u.full_legal_name || u.full_name}</h3>
                      <div className="grid grid-cols-2 gap-3 text-sm">
                        <div>
                          <span className="text-slate-500">Email:</span>
                          <p className="font-medium">{u.email}</p>
                        </div>
                        <div>
                          <span className="text-slate-500">ID Type:</span>
                          <p className="font-medium capitalize">{u.id_document_type?.replace('_', ' ')}</p>
                        </div>
                        <div>
                          <span className="text-slate-500">ID Number:</span>
                          <p className="font-medium">{u.id_number}</p>
                        </div>
                        <div>
                          <span className="text-slate-500">Date of Birth:</span>
                          <p className="font-medium">{u.date_of_birth ? format(new Date(u.date_of_birth), 'MMM d, yyyy') : 'N/A'}</p>
                        </div>
                        <div className="col-span-2">
                          <span className="text-slate-500">Address:</span>
                          <p className="font-medium">{u.address}</p>
                        </div>
                      </div>
                    </div>
                    {u.id_document_url && (
                      <a 
                        href={u.id_document_url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="flex-shrink-0"
                      >
                        <Button variant="outline" size="sm">
                          <Eye className="w-4 h-4 mr-2" />
                          View ID
                        </Button>
                      </a>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      className="bg-green-600 hover:bg-green-700"
                      onClick={() => approveIDMutation.mutate({ userId: u.id })}
                    >
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Approve ID
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="border-red-200 text-red-600 hover:bg-red-50"
                      onClick={() => {
                        const reason = prompt('Reason for rejection:');
                        if (reason) {
                          rejectIDMutation.mutate({ userId: u.id, reason });
                        }
                      }}
                    >
                      Reject
                    </Button>
                  </div>
                </div>
              ))}
              {pendingIDVerifications.length === 0 && (
                <div className="text-center py-12 text-slate-500">
                  <Shield className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                  <p>No pending ID verifications</p>
                </div>
              )}
            </div>
          </div>
        </TabsContent>

        {/* Fraud Reports Tab */}
        <TabsContent value="fraud-reports">
          <div className="bg-white rounded-xl border border-slate-100 overflow-hidden">
            <div className="divide-y divide-slate-100">
              {fraudReports.map((report) => {
                const reportedUser = allUsers.find(u => u.id === report.reported_user_id);
                const isUserReport = !!report.reported_user_id;

                return (
                  <div key={report.id} className="p-6 hover:bg-slate-50">
                    <div className="flex items-start justify-between gap-4 mb-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-3">
                          <Badge variant="destructive" className="capitalize">
                            {report.reason.replace('_', ' ')}
                          </Badge>
                          {report.status === 'pending' && (
                            <Badge className="bg-yellow-100 text-yellow-700">Pending</Badge>
                          )}
                        </div>
                        <p className="text-sm text-slate-600 mb-3">{report.description}</p>
                        
                        {reportedUser && (
                          <div className="bg-slate-50 rounded-lg p-4 space-y-2 text-sm">
                            <h4 className="font-semibold text-slate-800">Reported User Info:</h4>
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <span className="text-slate-500">Name:</span>
                                <p className="font-medium">{reportedUser.full_name}</p>
                              </div>
                              <div>
                                <span className="text-slate-500">Email:</span>
                                <p className="font-medium">{reportedUser.email}</p>
                              </div>
                              {reportedUser.phone && (
                                <div>
                                  <span className="text-slate-500">Phone:</span>
                                  <p className="font-medium">{reportedUser.phone}</p>
                                </div>
                              )}
                              {reportedUser.id_verified && reportedUser.id_number && (
                                <div>
                                  <span className="text-slate-500">ID Number:</span>
                                  <p className="font-medium">{reportedUser.id_number}</p>
                                </div>
                              )}
                              {reportedUser.address && (
                                <div className="col-span-2">
                                  <span className="text-slate-500">Address:</span>
                                  <p className="font-medium">{reportedUser.address}</p>
                                </div>
                              )}
                              <div>
                                <span className="text-slate-500">Fraud Reports:</span>
                                <p className="font-medium text-red-600">{reportedUser.fraud_reports_count || 0}</p>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        className="bg-red-600 hover:bg-red-700"
                        onClick={() => setCreateCaseDialog({ 
                          open: true, 
                          report, 
                          reportedUser 
                        })}
                      >
                        <Scale className="w-4 h-4 mr-2" />
                        Create Legal Case
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-red-200 text-red-600"
                        onClick={() => {
                          if (confirm(`Ban ${reportedUser?.full_name || 'this user'}?`)) {
                            banUserMutation.mutate({ 
                              userId: reportedUser.id, 
                              reason: `Fraud: ${report.reason}` 
                            });
                          }
                        }}
                      >
                        <Ban className="w-4 h-4 mr-2" />
                        Ban User
                      </Button>
                    </div>
                  </div>
                );
              })}
              {fraudReports.length === 0 && (
                <div className="text-center py-12 text-slate-500">
                  <AlertTriangle className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                  <p>No fraud reports</p>
                </div>
              )}
            </div>
          </div>
        </TabsContent>

        {/* Legal Cases Tab */}
        <TabsContent value="cases">
          <div className="space-y-4">
            {fraudCases.map((fraudCase) => (
              <div key={fraudCase.id} className="bg-white rounded-xl border border-slate-100 p-6">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="font-bold text-slate-800 mb-2">Case #{fraudCase.case_number}</h3>
                    <div className="flex gap-2 mb-3">
                      <Badge variant="destructive" className="capitalize">
                        {fraudCase.fraud_type.replace('_', ' ')}
                      </Badge>
                      <Badge className={
                        fraudCase.status === 'reported_to_police' ? 'bg-purple-100 text-purple-700' :
                        fraudCase.status === 'resolved' ? 'bg-green-100 text-green-700' :
                        'bg-yellow-100 text-yellow-700'
                      }>
                        {fraudCase.status.replace('_', ' ')}
                      </Badge>
                      {fraudCase.arrest_made && (
                        <Badge className="bg-red-600 text-white">Arrest Made</Badge>
                      )}
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setCaseDetailsDialog({ open: true, fraudCase })}
                  >
                    View Details
                  </Button>
                </div>

                <div className="grid grid-cols-2 gap-4 text-sm mb-4">
                  <div>
                    <span className="text-slate-500">Suspect:</span>
                    <p className="font-medium">{fraudCase.reported_user_name}</p>
                  </div>
                  {fraudCase.amount_lost && (
                    <div>
                      <span className="text-slate-500">Amount Lost:</span>
                      <p className="font-medium text-red-600">{fraudCase.amount_lost} CFA</p>
                    </div>
                  )}
                  {fraudCase.police_case_number && (
                    <div>
                      <span className="text-slate-500">Police Case #:</span>
                      <p className="font-medium">{fraudCase.police_case_number}</p>
                    </div>
                  )}
                </div>

                <div className="flex gap-2">
                  {fraudCase.status !== 'reported_to_police' && (
                    <Button
                      size="sm"
                      className="bg-purple-600 hover:bg-purple-700"
                      onClick={() => {
                        const policeStation = prompt('Police station name:');
                        const policeCaseNum = prompt('Police case number:');
                        const policeContact = prompt('Police contact:');
                        
                        if (policeStation && policeCaseNum) {
                          updateFraudCaseMutation.mutate({
                            id: fraudCase.id,
                            data: {
                              status: 'reported_to_police',
                              police_station: policeStation,
                              police_case_number: policeCaseNum,
                              police_contact: policeContact,
                              reported_to_authorities_at: new Date().toISOString(),
                              reported_by_admin: user.email
                            }
                          });
                        }
                      }}
                    >
                      <Scale className="w-4 h-4 mr-2" />
                      Report to Police
                    </Button>
                  )}
                  
                  {fraudCase.status === 'reported_to_police' && !fraudCase.arrest_made && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        if (confirm('Confirm arrest was made?')) {
                          updateFraudCaseMutation.mutate({
                            id: fraudCase.id,
                            data: {
                              arrest_made: true,
                              arrest_date: new Date().toISOString(),
                              status: 'resolved'
                            }
                          });
                        }
                      }}
                    >
                      Mark Arrest Made
                    </Button>
                  )}
                </div>
              </div>
            ))}
            {fraudCases.length === 0 && (
              <div className="bg-white rounded-xl border border-slate-100 p-12 text-center text-slate-500">
                <FileText className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                <p>No legal cases filed yet</p>
              </div>
            )}
          </div>
        </TabsContent>

        {/* Banned Users Tab */}
        <TabsContent value="banned">
          <div className="bg-white rounded-xl border border-slate-100 overflow-hidden">
            <div className="divide-y divide-slate-100">
              {allUsers.filter(u => u.is_blacklisted).map((u) => (
                <div key={u.id} className="p-6">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-semibold text-slate-800 mb-2">{u.full_name}</h3>
                      <div className="space-y-1 text-sm">
                        <p><span className="text-slate-500">Email:</span> {u.email}</p>
                        {u.phone && <p><span className="text-slate-500">Phone:</span> {u.phone}</p>}
                        {u.id_number && <p><span className="text-slate-500">ID:</span> {u.id_number}</p>}
                        <p><span className="text-slate-500">Reason:</span> {u.blacklist_reason}</p>
                        <p className="text-slate-400">
                          Banned {u.blacklisted_at ? format(new Date(u.blacklisted_at), 'MMM d, yyyy') : 'N/A'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              {allUsers.filter(u => u.is_blacklisted).length === 0 && (
                <div className="text-center py-12 text-slate-500">
                  <Ban className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                  <p>No banned users</p>
                </div>
              )}
            </div>
          </div>
        </TabsContent>
      </Tabs>

      {/* Create Fraud Case Dialog */}
      <Dialog open={createCaseDialog.open} onOpenChange={(open) => {
        if (!open) resetCaseForm();
        setCreateCaseDialog({ open, report: null, reportedUser: null });
      }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create Legal Fraud Case</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-sm text-red-800">
              <p className="font-medium mb-1">⚖️ Legal Action</p>
              <p>This will prepare documentation for reporting to law enforcement authorities.</p>
            </div>

            <div>
              <Label>Fraud Type *</Label>
              <Select value={newCase.fraud_type} onValueChange={(value) => setNewCase(prev => ({ ...prev, fraud_type: value }))}>
                <SelectTrigger className="mt-2">
                  <SelectValue placeholder="Select fraud type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="payment_fraud">Payment Fraud</SelectItem>
                  <SelectItem value="fake_goods">Fake/Counterfeit Goods</SelectItem>
                  <SelectItem value="identity_theft">Identity Theft</SelectItem>
                  <SelectItem value="phishing">Phishing</SelectItem>
                  <SelectItem value="advance_fee">Advance Fee Scam</SelectItem>
                  <SelectItem value="counterfeit">Counterfeit Products</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Victim Name</Label>
              <Input
                value={newCase.victim_name}
                onChange={(e) => setNewCase(prev => ({ ...prev, victim_name: e.target.value }))}
                placeholder="Full name of victim"
                className="mt-2"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Victim Phone</Label>
                <Input
                  value={newCase.victim_phone}
                  onChange={(e) => setNewCase(prev => ({ ...prev, victim_phone: e.target.value }))}
                  placeholder="Phone number"
                  className="mt-2"
                />
              </div>
              <div>
                <Label>Victim Email</Label>
                <Input
                  value={newCase.victim_email}
                  onChange={(e) => setNewCase(prev => ({ ...prev, victim_email: e.target.value }))}
                  placeholder="Email address"
                  className="mt-2"
                />
              </div>
            </div>

            <div>
              <Label>Amount Lost (CFA)</Label>
              <Input
                type="number"
                value={newCase.amount_lost}
                onChange={(e) => setNewCase(prev => ({ ...prev, amount_lost: e.target.value }))}
                placeholder="0"
                className="mt-2"
              />
            </div>

            <div>
              <Label>Detailed Description *</Label>
              <Textarea
                value={newCase.description}
                onChange={(e) => setNewCase(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Describe the fraud in detail..."
                rows={4}
                className="mt-2"
              />
            </div>

            <div>
              <Label>Evidence (Screenshots, receipts, etc.)</Label>
              <div className="mt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => document.getElementById('evidence-upload').click()}
                  className="w-full"
                >
                  <Upload className="w-4 h-4 mr-2" />
                  Upload Evidence
                </Button>
                <input
                  id="evidence-upload"
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={handleFileUpload}
                  className="hidden"
                  multiple
                />
                {newCase.evidence_urls.length > 0 && (
                  <p className="text-sm text-green-600 mt-2">
                    {newCase.evidence_urls.length} file(s) uploaded
                  </p>
                )}
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateCaseDialog({ open: false, report: null, reportedUser: null })}>
              Cancel
            </Button>
            <Button
              onClick={handleCreateCase}
              className="bg-red-600 hover:bg-red-700"
              disabled={createFraudCaseMutation.isPending}
            >
              {createFraudCaseMutation.isPending ? 'Creating...' : 'Create Case'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Case Details Dialog */}
      <Dialog open={caseDetailsDialog.open} onOpenChange={(open) => setCaseDetailsDialog({ open, fraudCase: null })}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Case #{caseDetailsDialog.fraudCase?.case_number}</DialogTitle>
          </DialogHeader>

          {caseDetailsDialog.fraudCase && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-slate-500">Suspect:</span>
                  <p className="font-medium">{caseDetailsDialog.fraudCase.reported_user_name}</p>
                  {caseDetailsDialog.fraudCase.reported_user_id_number && (
                    <p className="text-xs text-slate-600">ID: {caseDetailsDialog.fraudCase.reported_user_id_number}</p>
                  )}
                </div>
                <div>
                  <span className="text-slate-500">Suspect Contact:</span>
                  <p className="font-medium">{caseDetailsDialog.fraudCase.reported_user_phone}</p>
                </div>
                {caseDetailsDialog.fraudCase.reported_user_address && (
                  <div className="col-span-2">
                    <span className="text-slate-500">Suspect Address:</span>
                    <p className="font-medium">{caseDetailsDialog.fraudCase.reported_user_address}</p>
                  </div>
                )}
                {caseDetailsDialog.fraudCase.victim_name && (
                  <>
                    <div>
                      <span className="text-slate-500">Victim:</span>
                      <p className="font-medium">{caseDetailsDialog.fraudCase.victim_name}</p>
                    </div>
                    <div>
                      <span className="text-slate-500">Victim Contact:</span>
                      <p className="font-medium">{caseDetailsDialog.fraudCase.victim_phone || caseDetailsDialog.fraudCase.victim_email}</p>
                    </div>
                  </>
                )}
                {caseDetailsDialog.fraudCase.amount_lost && (
                  <div>
                    <span className="text-slate-500">Amount Lost:</span>
                    <p className="font-medium text-red-600">{caseDetailsDialog.fraudCase.amount_lost} CFA</p>
                  </div>
                )}
              </div>

              <div>
                <Label className="text-slate-500">Description:</Label>
                <p className="mt-2 text-sm">{caseDetailsDialog.fraudCase.description}</p>
              </div>

              {caseDetailsDialog.fraudCase.police_station && (
                <div className="bg-purple-50 rounded-lg p-4">
                  <h4 className="font-semibold mb-2">Police Information</h4>
                  <div className="space-y-1 text-sm">
                    <p><span className="text-slate-600">Station:</span> {caseDetailsDialog.fraudCase.police_station}</p>
                    <p><span className="text-slate-600">Case #:</span> {caseDetailsDialog.fraudCase.police_case_number}</p>
                    {caseDetailsDialog.fraudCase.police_contact && (
                      <p><span className="text-slate-600">Contact:</span> {caseDetailsDialog.fraudCase.police_contact}</p>
                    )}
                    {caseDetailsDialog.fraudCase.reported_to_authorities_at && (
                      <p className="text-slate-500">
                        Reported {format(new Date(caseDetailsDialog.fraudCase.reported_to_authorities_at), 'MMM d, yyyy')}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {caseDetailsDialog.fraudCase.evidence_urls?.length > 0 && (
                <div>
                  <Label className="text-slate-500">Evidence:</Label>
                  <div className="flex gap-2 mt-2">
                    {caseDetailsDialog.fraudCase.evidence_urls.map((url, idx) => (
                      <a 
                        key={idx} 
                        href={url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-sm text-emerald-600 hover:underline"
                      >
                        Evidence {idx + 1}
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
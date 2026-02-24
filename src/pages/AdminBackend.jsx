import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Code, Key, Zap, RefreshCw, Play, Bell, Send, Users, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';

export default function AdminBackend() {
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('functions');
  const [testFunction, setTestFunction] = useState('');
  const [testPayload, setTestPayload] = useState('{}');
  const [testResult, setTestResult] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [recentExecutions, setRecentExecutions] = useState([]);
  const [pushTitle, setPushTitle] = useState('');
  const [pushMessage, setPushMessage] = useState('');
  const [pushLink, setPushLink] = useState('');
  const [isSendingPush, setIsSendingPush] = useState(false);
  const [sendingReminder, setSendingReminder] = useState(false);
  const [subscribers, setSubscribers] = useState([]);
  const [isPromotingTikTok, setIsPromotingTikTok] = useState(false);
  const [allUsers, setAllUsers] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [eligibleTikTokAds, setEligibleTikTokAds] = useState([]);
  const [selectedAdIds, setSelectedAdIds] = useState([]);
  const [isLoadingAds, setIsLoadingAds] = useState(false);
  const [promotedAds, setPromotedAds] = useState([]);
  const [isLoadingPromoted, setIsLoadingPromoted] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState({});
  const [tiktokBudget, setTiktokBudget] = useState(10);
  const [tiktokDuration, setTiktokDuration] = useState(7);
  const [tiktokLocation, setTiktokLocation] = useState('CM');

  const knownFunctions = [
    'notifyNewAd',
    'sendPushNotification',
    'notifyPriceDrops',
    'checkSavedSearches',
    'notifyExpiringAds',
    'sendWeeklyDigest',
    'notifyAdComment',
    'notifyAdStatusChange',
    'notifyNewMessage',
    'notifyNewReview',
    'expirePromotions',
    'promoteFacebookAds',
    'promoteTikTokAds',
    'trackReferral',
    'generateSitemap'
  ];

  const existingSecrets = ['VAPID_PRIVATE_KEY', 'VAPID_PUBLIC_KEY', 'API_KEY'];

  useEffect(() => {
    checkAuth();
    loadRecentExecutions();
    loadSubscribers();
    loadAllUsers();
  }, []);

  useEffect(() => {
    if (!user) return;

    // Subscribe to Notification entity for backend events
    const unsubscribe = base44.entities.Notification.subscribe((event) => {
      if (event.type === 'create' && event.data.type === 'payment') {
        // Reload executions when new backend events occur
        loadRecentExecutions();
      }
    });

    // Auto-refresh every 30 seconds
    const interval = setInterval(loadRecentExecutions, 30000);

    return () => {
      unsubscribe();
      clearInterval(interval);
    };
  }, [user]);

  const loadRecentExecutions = async () => {
    try {
      // Get recent notifications that indicate backend activity
      const notifications = await base44.entities.Notification.filter(
        { type: 'payment' },
        '-created_date',
        10
      );
      setRecentExecutions(notifications);
    } catch (e) {
      // Silently fail
    }
  };

  const loadSubscribers = async () => {
    try {
      const users = await base44.entities.User.list();
      const subsWithPush = users.filter(u => u.push_subscription);
      setSubscribers(subsWithPush);
    } catch (e) {
      // Silently fail
    }
  };

  const loadAllUsers = async () => {
    try {
      const users = await base44.entities.User.list();
      setAllUsers(users);
    } catch (e) {
      console.error('Failed to load users:', e);
    }
  };

  const handleSendPushNotification = async () => {
    if (!pushTitle || !pushMessage) {
      toast.error('Please enter title and message');
      return;
    }

    setIsSendingPush(true);

    try {
      const response = await base44.functions.invoke('sendPushNotification', {
        title: pushTitle,
        message: pushMessage,
        link: pushLink || undefined
      });

      toast.success(`Push notification sent to ${subscribers.length} users!`);
      setPushTitle('');
      setPushMessage('');
      setPushLink('');
      
      // Track in recent executions
      loadRecentExecutions();
    } catch (error) {
      toast.error('Failed to send push notification: ' + error.message);
    } finally {
      setIsSendingPush(false);
    }
  };

  const handleSendPostReminders = async () => {
    if (!confirm('Send "Post Your Ad Today" reminder to all users? This will send push notifications and in-app notifications.')) {
      return;
    }

    setSendingReminder(true);
    try {
      const result = await base44.functions.invoke('sendPostAdReminder');
      toast.success(`Sent to ${result.data.sent} users!`);
    } catch (error) {
      toast.error('Failed: ' + error.message);
    } finally {
      setSendingReminder(false);
    }
  };

  const loadEligibleTikTokAds = async () => {
    setIsLoadingAds(true);
    try {
      const ads = await base44.entities.Ad.filter({
        status: 'active'
      });
      setEligibleTikTokAds(ads);
    } catch (error) {
      toast.error('Failed to load ads: ' + error.message);
    } finally {
      setIsLoadingAds(false);
    }
  };

  const handlePromoteTikTok = async () => {
    if (selectedAdIds.length === 0) {
      toast.error('Please select at least one ad to promote');
      return;
    }

    setIsPromotingTikTok(true);
    try {
      const response = await base44.functions.invoke('promoteTikTokAds', {
        ad_ids: selectedAdIds,
        budget: tiktokBudget,
        duration_days: tiktokDuration,
        location: tiktokLocation
      });
      
      if (response.data.errors && response.data.errors.length > 0) {
        toast.error(`Promoted ${response.data.promoted} ads, ${response.data.failed} failed. Check console for details.`);
        console.error('TikTok promotion errors:', response.data.errors);
      } else {
        toast.success(`Successfully promoted ${response.data.promoted} ads to TikTok!`);
      }
      
      setSelectedAdIds([]);
      loadEligibleTikTokAds(); // Reload to see updated promotion dates
    } catch (error) {
      toast.error('TikTok promotion failed: ' + error.message);
      console.error('TikTok error:', error);
    } finally {
      setIsPromotingTikTok(false);
    }
  };

  const toggleAdSelection = (adId) => {
    setSelectedAdIds(prev => 
      prev.includes(adId) 
        ? prev.filter(id => id !== adId)
        : [...prev, adId]
    );
  };

  const selectAllAds = () => {
    setSelectedAdIds(eligibleTikTokAds.map(ad => ad.id));
  };

  const deselectAllAds = () => {
    setSelectedAdIds([]);
  };

  const loadPromotedAds = async () => {
    setIsLoadingPromoted(true);
    try {
      const ads = await base44.entities.Ad.filter({
        status: 'active'
      });
      const promoted = ads.filter(ad => ad.tiktok_ad_id && ad.tiktok_promoted_at);
      setPromotedAds(promoted);
    } catch (error) {
      toast.error('Failed to load promoted ads: ' + error.message);
    } finally {
      setIsLoadingPromoted(false);
    }
  };

  const checkAdStatus = async (adId) => {
    setCheckingStatus(prev => ({ ...prev, [adId]: true }));
    try {
      const response = await base44.functions.invoke('checkTikTokCampaignStatus', { ad_id: adId });
      const data = response.data;
      
      if (data.status === 'success') {
        toast.success(`Campaign is ${data.campaign.status}`);
        return data.campaign;
      } else {
        toast.info(data.message || 'Campaign status unknown');
        return null;
      }
    } catch (error) {
      toast.error('Failed to check status: ' + error.message);
      return null;
    } finally {
      setCheckingStatus(prev => ({ ...prev, [adId]: false }));
    }
  };

  const checkAuth = async () => {
    try {
      const u = await base44.auth.me();
      if (u.role !== 'admin') {
        window.location.href = '/';
        return;
      }
      setUser(u);
    } catch (e) {
      base44.auth.redirectToLogin(window.location.href);
    }
  };

  const handleTestFunction = async () => {
    if (!testFunction) {
      toast.error('Please enter a function name');
      return;
    }

    setIsLoading(true);
    setTestResult('');

    try {
      let payload = {};
      try {
        payload = JSON.parse(testPayload);
      } catch (e) {
        toast.error('Invalid JSON payload');
        setIsLoading(false);
        return;
      }

      const response = await base44.functions.invoke(testFunction, payload);
      setTestResult(JSON.stringify(response.data, null, 2));
      toast.success('Function executed successfully');
    } catch (error) {
      setTestResult(`Error: ${error.message}`);
      toast.error('Function execution failed');
    } finally {
      setIsLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-800 mb-2">Backend Management</h1>
        <p className="text-slate-600">Manage functions, secrets, and automations</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 border-b overflow-x-auto">
        <button
          onClick={() => setActiveTab('users')}
          className={`px-4 py-2 font-medium whitespace-nowrap ${
            activeTab === 'users'
              ? 'text-emerald-600 border-b-2 border-emerald-600'
              : 'text-slate-600'
          }`}
        >
          <Users className="w-4 h-4 inline mr-2" />
          Users
        </button>
        <button
          onClick={() => setActiveTab('functions')}
          className={`px-4 py-2 font-medium whitespace-nowrap ${
            activeTab === 'functions'
              ? 'text-emerald-600 border-b-2 border-emerald-600'
              : 'text-slate-600'
          }`}
        >
          <Code className="w-4 h-4 inline mr-2" />
          Functions
        </button>
        <button
          onClick={() => setActiveTab('push')}
          className={`px-4 py-2 font-medium whitespace-nowrap ${
            activeTab === 'push'
              ? 'text-emerald-600 border-b-2 border-emerald-600'
              : 'text-slate-600'
          }`}
        >
          <Bell className="w-4 h-4 inline mr-2" />
          Push Notifications
        </button>
        <button
          onClick={() => setActiveTab('tiktok')}
          className={`px-4 py-2 font-medium whitespace-nowrap ${
            activeTab === 'tiktok'
              ? 'text-emerald-600 border-b-2 border-emerald-600'
              : 'text-slate-600'
          }`}
        >
          <Zap className="w-4 h-4 inline mr-2" />
          TikTok Ads
        </button>
        <button
          onClick={() => setActiveTab('secrets')}
          className={`px-4 py-2 font-medium whitespace-nowrap ${
            activeTab === 'secrets'
              ? 'text-emerald-600 border-b-2 border-emerald-600'
              : 'text-slate-600'
          }`}
        >
          <Key className="w-4 h-4 inline mr-2" />
          Secrets
        </button>
        <button
          onClick={() => setActiveTab('test')}
          className={`px-4 py-2 font-medium whitespace-nowrap ${
            activeTab === 'test'
              ? 'text-emerald-600 border-b-2 border-emerald-600'
              : 'text-slate-600'
          }`}
        >
          <Play className="w-4 h-4 inline mr-2" />
          Test Function
        </button>
      </div>

      {/* Users Tab */}
      {activeTab === 'users' && (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>All Users ({allUsers.length})</CardTitle>
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <Input
                      placeholder="Search users..."
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      className="pl-10 w-64"
                    />
                  </div>
                  <Button variant="ghost" size="sm" onClick={loadAllUsers}>
                    <RefreshCw className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {allUsers
                  .filter(u => 
                    !userSearch || 
                    u.full_name?.toLowerCase().includes(userSearch.toLowerCase()) ||
                    u.email?.toLowerCase().includes(userSearch.toLowerCase())
                  )
                  .map((u) => (
                    <Link key={u.id} to={createPageUrl('UserProfile') + `?id=${u.id}`}>
                      <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer">
                        <div className="flex items-center gap-3">
                          {u.profile_picture ? (
                            <img 
                              src={u.profile_picture} 
                              alt={u.full_name}
                              className="w-10 h-10 rounded-full object-cover"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center">
                              <Users className="w-5 h-5 text-emerald-600" />
                            </div>
                          )}
                          <div>
                            <p className="font-medium text-slate-800">{u.full_name || 'Unnamed User'}</p>
                            <p className="text-sm text-slate-500">{u.email}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {u.role === 'admin' && (
                            <span className="text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded">
                              Admin
                            </span>
                          )}
                          {u.verified_seller && (
                            <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded">
                              Verified
                            </span>
                          )}
                          <span className="text-xs text-slate-400">
                            {new Date(u.created_date).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    </Link>
                  ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Functions Tab */}
      {activeTab === 'functions' && (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Backend Functions</CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={loadRecentExecutions}
                  className="gap-2"
                >
                  <RefreshCw className="w-4 h-4" />
                  Refresh
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {knownFunctions.map((fn) => (
                  <div key={fn} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <Code className="w-4 h-4 text-slate-600" />
                      <span className="font-mono text-sm">{fn}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                      <span className="text-xs text-green-600 bg-green-50 px-2 py-1 rounded">
                        Active
                      </span>
                    </div>
                  </div>
                ))}
              </div>
              <p className="text-sm text-slate-500 mt-4">
                To edit functions, go to Base44 Dashboard → Code → Functions
              </p>
            </CardContent>
          </Card>

          {/* Recent Activity */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
            </CardHeader>
            <CardContent>
              {recentExecutions.length === 0 ? (
                <p className="text-sm text-slate-500">No recent activity</p>
              ) : (
                <div className="space-y-2">
                  {recentExecutions.slice(0, 5).map((exec) => (
                    <div key={exec.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg text-sm">
                      <div>
                        <p className="font-medium text-slate-800">{exec.title}</p>
                        <p className="text-slate-500 text-xs">{exec.message}</p>
                      </div>
                      <span className="text-xs text-slate-400">
                        {new Date(exec.created_date).toLocaleTimeString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Push Notifications Tab */}
      {activeTab === 'push' && (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Send Push Notification</CardTitle>
                <div className="text-sm text-slate-600">
                  {subscribers.length} subscribers
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Title</label>
                <Input
                  placeholder="e.g., New Featured Ads Available!"
                  value={pushTitle}
                  onChange={(e) => setPushTitle(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Message</label>
                <Textarea
                  placeholder="Check out the latest ads in your area..."
                  value={pushMessage}
                  onChange={(e) => setPushMessage(e.target.value)}
                  rows={4}
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Link (Optional)</label>
                <Input
                  placeholder="/Listings"
                  value={pushLink}
                  onChange={(e) => setPushLink(e.target.value)}
                />
              </div>

              <Button
                onClick={handleSendPushNotification}
                disabled={isSendingPush || !pushTitle || !pushMessage}
                className="w-full bg-emerald-600 hover:bg-emerald-700"
              >
                {isSendingPush ? (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                    Sending to {subscribers.length} users...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4 mr-2" />
                    Send Push Notification
                  </>
                )}
              </Button>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm">
                <p className="text-blue-800 font-medium mb-2">💡 Auto-Send Tips:</p>
                <ul className="text-blue-700 space-y-1 list-disc list-inside">
                  <li>New ads automatically trigger notifications via notifyNewAd function</li>
                  <li>Price drops notify saved search users automatically</li>
                  <li>Set up automations in Base44 Dashboard for scheduled notifications</li>
                </ul>
              </div>

              <div className="border-t border-slate-200 pt-6 mt-6">
                <h3 className="font-semibold text-slate-800 mb-4">📢 Broadcast Messages</h3>
                <div className="bg-emerald-50 rounded-xl p-4 mb-4 border border-emerald-200">
                  <p className="text-sm text-emerald-800 mb-2">
                    <strong>Post Ad Reminder</strong>
                  </p>
                  <p className="text-xs text-emerald-700 mb-4">
                    Sends a motivational message to all users encouraging them to post ads today. Includes push notification + in-app notification.
                  </p>
                  <Button
                    onClick={handleSendPostReminders}
                    disabled={sendingReminder}
                    className="w-full bg-emerald-600 hover:bg-emerald-700"
                  >
                    {sendingReminder ? 'Sending to all users...' : '📢 Send "Post Today" Reminder to All Users'}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Recent Push Stats */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Notifications</CardTitle>
            </CardHeader>
            <CardContent>
              {recentExecutions.length === 0 ? (
                <p className="text-sm text-slate-500">No notifications sent yet</p>
              ) : (
                <div className="space-y-2">
                  {recentExecutions.slice(0, 5).map((exec) => (
                    <div key={exec.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg text-sm">
                      <div>
                        <p className="font-medium text-slate-800">{exec.title}</p>
                        <p className="text-slate-500 text-xs">{exec.message}</p>
                      </div>
                      <span className="text-xs text-slate-400">
                        {new Date(exec.created_date).toLocaleTimeString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Secrets Tab */}
      {activeTab === 'secrets' && (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Environment Secrets</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {existingSecrets.map((secret) => (
                  <div key={secret} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <Key className="w-4 h-4 text-slate-600" />
                      <span className="font-mono text-sm">{secret}</span>
                    </div>
                    <span className="text-xs text-green-600">Set</span>
                  </div>
                ))}
              </div>
              <p className="text-sm text-slate-500 mt-4">
                To add or edit secrets, go to Base44 Dashboard → Settings → Secrets
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* TikTok Ads Tab */}
      {activeTab === 'tiktok' && (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>TikTok Ads Campaign</CardTitle>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={loadEligibleTikTokAds}
                  disabled={isLoadingAds}
                >
                  {isLoadingAds ? (
                    <>
                      <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                      Loading...
                    </>
                  ) : (
                    <>
                      <RefreshCw className="w-4 h-4 mr-2" />
                      Load Ads
                    </>
                  )}
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Eligible Ads List */}
              {eligibleTikTokAds.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium">
                      {eligibleTikTokAds.length} eligible ads • {selectedAdIds.length} selected
                    </p>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={selectAllAds}>
                        Select All
                      </Button>
                      <Button variant="outline" size="sm" onClick={deselectAllAds}>
                        Clear
                      </Button>
                    </div>
                  </div>

                  <div className="max-h-96 overflow-y-auto space-y-2 border rounded-lg p-3">
                    {eligibleTikTokAds.map((ad) => {
                      const lastPromoted = ad.tiktok_promoted_at 
                        ? new Date(ad.tiktok_promoted_at).toLocaleDateString()
                        : 'Never';
                      
                      return (
                        <div
                          key={ad.id}
                          onClick={() => toggleAdSelection(ad.id)}
                          className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                            selectedAdIds.includes(ad.id)
                              ? 'bg-emerald-50 border-emerald-300'
                              : 'bg-white hover:bg-slate-50'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={selectedAdIds.includes(ad.id)}
                            onChange={() => toggleAdSelection(ad.id)}
                            className="w-4 h-4 text-emerald-600"
                          />
                          {ad.images?.[0] || ad.media?.[0]?.url ? (
                            <img
                              src={ad.images?.[0] || ad.media?.[0]?.url}
                              alt={ad.title}
                              className="w-12 h-12 rounded object-cover"
                            />
                          ) : (
                            <div className="w-12 h-12 bg-slate-200 rounded flex items-center justify-center">
                              <Zap className="w-5 h-5 text-slate-400" />
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm truncate">{ad.title}</p>
                            <p className="text-xs text-slate-500">
                              {ad.category} • {ad.city} • Last promoted: {lastPromoted}
                            </p>
                          </div>
                          {ad.plan && (
                            <span className="text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded">
                              {ad.plan}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {eligibleTikTokAds.length === 0 && !isLoadingAds && (
                <div className="text-center py-8 text-slate-500">
                  <Zap className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                  <p>Click "Load Ads" to see all active ads for TikTok promotion</p>
                </div>
              )}

              <div className="bg-gradient-to-br from-black via-slate-900 to-purple-900 rounded-xl p-6 text-white space-y-4">
                <div>
                  <h3 className="text-lg font-bold mb-2">Run TikTok Promotion</h3>
                  <p className="text-white/80 text-sm">
                    Configure campaign settings and promote selected ads
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="text-sm text-white/80 block mb-1">Daily Budget (USD)</label>
                    <Input
                      type="number"
                      min="5"
                      value={tiktokBudget}
                      onChange={(e) => setTiktokBudget(Number(e.target.value))}
                      className="bg-white/10 border-white/20 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-sm text-white/80 block mb-1">Duration (Days)</label>
                    <Input
                      type="number"
                      min="1"
                      max="30"
                      value={tiktokDuration}
                      onChange={(e) => setTiktokDuration(Number(e.target.value))}
                      className="bg-white/10 border-white/20 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-sm text-white/80 block mb-1">Target Location</label>
                    <select
                      value={tiktokLocation}
                      onChange={(e) => setTiktokLocation(e.target.value)}
                      className="w-full h-9 rounded-md bg-white/10 border border-white/20 text-white px-3"
                    >
                      <option value="CM" className="bg-slate-900">Cameroon</option>
                      <option value="NG" className="bg-slate-900">Nigeria</option>
                      <option value="GH" className="bg-slate-900">Ghana</option>
                      <option value="KE" className="bg-slate-900">Kenya</option>
                    </select>
                  </div>
                </div>

                <div className="bg-white/10 rounded-lg p-3 text-xs text-white/70">
                  Total Cost: <strong className="text-white">${tiktokBudget * tiktokDuration} USD</strong> ({tiktokDuration} days × ${tiktokBudget}/day)
                </div>

                <Button
                  onClick={handlePromoteTikTok}
                  disabled={isPromotingTikTok || selectedAdIds.length === 0}
                  className="w-full bg-white text-black hover:bg-white/90"
                >
                  {isPromotingTikTok ? (
                    <>
                      <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                      Promoting {selectedAdIds.length} ads...
                    </>
                  ) : (
                    <>
                      <Zap className="w-4 h-4 mr-2" />
                      Promote {selectedAdIds.length} Ads (${tiktokBudget * tiktokDuration * selectedAdIds.length} total)
                    </>
                  )}
                </Button>
              </div>

              {/* Promoted Ads Tracking */}
              <Card className="mt-6">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>Running TikTok Campaigns</CardTitle>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={loadPromotedAds}
                      disabled={isLoadingPromoted}
                    >
                      {isLoadingPromoted ? (
                        <RefreshCw className="w-4 h-4 animate-spin" />
                      ) : (
                        <RefreshCw className="w-4 h-4" />
                      )}
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  {promotedAds.length > 0 ? (
                    <div className="space-y-2 max-h-96 overflow-y-auto">
                      {promotedAds.map((ad) => (
                        <div
                          key={ad.id}
                          className="flex items-center gap-3 p-3 rounded-lg border bg-white"
                        >
                          {ad.images?.[0] || ad.media?.[0]?.url ? (
                            <img
                              src={ad.images?.[0] || ad.media?.[0]?.url}
                              alt={ad.title}
                              className="w-12 h-12 rounded object-cover"
                            />
                          ) : (
                            <div className="w-12 h-12 bg-slate-200 rounded flex items-center justify-center">
                              <Zap className="w-5 h-5 text-slate-400" />
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm truncate">{ad.title}</p>
                            <p className="text-xs text-slate-500">
                              Campaign ID: {ad.tiktok_ad_id}
                            </p>
                            <p className="text-xs text-slate-400">
                              Promoted: {new Date(ad.tiktok_promoted_at).toLocaleDateString()} at {new Date(ad.tiktok_promoted_at).toLocaleTimeString()}
                            </p>
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => checkAdStatus(ad.id)}
                            disabled={checkingStatus[ad.id]}
                          >
                            {checkingStatus[ad.id] ? (
                              <RefreshCw className="w-4 h-4 animate-spin" />
                            ) : (
                              'Check Status'
                            )}
                          </Button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-slate-500">
                      <p>No promoted campaigns yet. Promote some ads to track them here.</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-sm">
                <p className="font-semibold text-amber-900 mb-2">Requirements:</p>
                <ul className="text-amber-800 space-y-1 list-disc list-inside">
                  <li>TIKTOK_ACCESS_TOKEN secret must be set</li>
                  <li>TIKTOK_ADVERTISER_ID secret must be set</li>
                  <li>Admin can promote any active ad</li>
                  <li>Ads won't be promoted again within 7 days</li>
                </ul>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm">
                <p className="font-semibold text-blue-900 mb-2">How it works:</p>
                <ul className="text-blue-800 space-y-1 list-disc list-inside">
                  <li>Admin selects which ads to promote</li>
                  <li>Creates TikTok ads for each listing</li>
                  <li>Targets relevant TikTok audiences</li>
                  <li>Drives traffic back to FindAm ad pages</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Test Function Tab */}
      {activeTab === 'test' && (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Test Function</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Function Name</label>
                <Input
                  placeholder="e.g., sendPushNotification"
                  value={testFunction}
                  onChange={(e) => setTestFunction(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Payload (JSON)</label>
                <Textarea
                  placeholder='{"title": "Test", "message": "Hello"}'
                  value={testPayload}
                  onChange={(e) => setTestPayload(e.target.value)}
                  rows={6}
                  className="font-mono text-sm"
                />
              </div>

              <Button onClick={handleTestFunction} disabled={isLoading} className="w-full">
                {isLoading ? (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                    Testing...
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 mr-2" />
                    Test Function
                  </>
                )}
              </Button>

              {testResult && (
                <div>
                  <label className="block text-sm font-medium mb-2">Result</label>
                  <pre className="bg-slate-900 text-green-400 p-4 rounded-lg text-sm overflow-auto max-h-96">
                    {testResult}
                  </pre>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { BarChart3, TrendingUp, Users, Eye, Phone, MessageCircle, FileText } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export default function Analytics() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);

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

  if (!user) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <div className="animate-spin w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full mx-auto" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex items-center gap-3 mb-8">
        <div className="p-3 bg-emerald-100 rounded-xl">
          <BarChart3 className="w-6 h-6 text-emerald-600" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Analytics & Insights</h1>
          <p className="text-slate-600">Track your platform's performance</p>
        </div>
      </div>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="conversions">Conversions</TabsTrigger>
          <TabsTrigger value="engagement">Engagement</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-slate-600">
                  Total Ad Posts
                </CardTitle>
                <FileText className="w-4 h-4 text-slate-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">Track via events</div>
                <p className="text-xs text-slate-500 mt-1">
                  Event: ad_posted
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-slate-600">
                  WhatsApp Clicks
                </CardTitle>
                <MessageCircle className="w-4 h-4 text-slate-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">Track via events</div>
                <p className="text-xs text-slate-500 mt-1">
                  Event: whatsapp_click
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-slate-600">
                  Phone Clicks
                </CardTitle>
                <Phone className="w-4 h-4 text-slate-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">Track via events</div>
                <p className="text-xs text-slate-500 mt-1">
                  Event: phone_click
                </p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Tracking Setup Guide</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h3 className="font-semibold text-slate-800 mb-2">📊 Analytics Dashboard</h3>
                <p className="text-sm text-slate-600 mb-2">
                  Go to your Base44 Dashboard → Analytics to view detailed metrics including:
                </p>
                <ul className="text-sm text-slate-600 space-y-1 ml-4">
                  <li>• Event tracking (ad_posted, whatsapp_click, phone_click, etc.)</li>
                  <li>• User engagement metrics</li>
                  <li>• Conversion funnels</li>
                  <li>• Time-based trends</li>
                </ul>
              </div>

              <div className="bg-slate-50 rounded-lg p-4">
                <h3 className="font-semibold text-slate-800 mb-2">🎯 Campaign Tracking</h3>
                <p className="text-sm text-slate-600 mb-3">
                  For tracking external ad campaigns (Google, Facebook, etc.), add UTM parameters:
                </p>
                <code className="text-xs bg-white px-3 py-2 rounded border block">
                  https://yoursite.com?utm_source=facebook&utm_medium=cpc&utm_campaign=launch
                </code>
                <p className="text-xs text-slate-500 mt-2">
                  These will automatically be tracked in your Base44 Analytics dashboard
                </p>
              </div>

              <div>
                <h3 className="font-semibold text-slate-800 mb-2">📈 Key Events Being Tracked</h3>
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm">
                    <div className="w-2 h-2 rounded-full bg-emerald-500" />
                    <span className="font-medium">ad_posted</span>
                    <span className="text-slate-500">- When users post new ads</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <div className="w-2 h-2 rounded-full bg-green-500" />
                    <span className="font-medium">whatsapp_click</span>
                    <span className="text-slate-500">- WhatsApp contact button clicks</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <div className="w-2 h-2 rounded-full bg-blue-500" />
                    <span className="font-medium">phone_click</span>
                    <span className="text-slate-500">- Phone call button clicks</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="conversions">
          <Card>
            <CardHeader>
              <CardTitle>Conversion Tracking</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <p className="text-sm text-slate-600">
                  View detailed conversion metrics in your Base44 Dashboard → Analytics section.
                </p>
                <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4">
                  <h4 className="font-semibold text-emerald-800 mb-2">✅ Tracking Active</h4>
                  <p className="text-sm text-emerald-700">
                    All key conversion points are now being tracked automatically. 
                    Check your Base44 Analytics dashboard for real-time data.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="engagement">
          <Card>
            <CardHeader>
              <CardTitle>Engagement Metrics</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-slate-600">
                Monitor user engagement through the Base44 Analytics dashboard. 
                All events are automatically tracked and available for analysis.
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
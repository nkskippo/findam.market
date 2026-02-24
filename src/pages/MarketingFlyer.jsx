import React, { useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Download, Share2, MapPin, Users, TrendingUp, Shield, Clock, Star } from 'lucide-react';
import { useLanguage } from '@/components/language/LanguageProvider';
import html2canvas from 'html2canvas';
import { toast } from 'sonner';

export default function MarketingFlyer() {
  const { t } = useLanguage();
  const flyerRef = useRef(null);

  const downloadFlyer = async () => {
    try {
      const element = flyerRef.current;
      const canvas = await html2canvas(element, {
        scale: 2,
        backgroundColor: '#ffffff',
        logging: false
      });
      
      const link = document.createElement('a');
      link.download = 'FindAm-Marketing-Flyer.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
      
      toast.success('Flyer downloaded successfully!');
    } catch (error) {
      toast.error('Failed to download flyer');
    }
  };

  const stats = [
    { icon: Users, value: '50K+', label: t('activeUsers') },
    { icon: TrendingUp, value: '10K+', label: t('activeAds') },
    { icon: MapPin, value: '10+', label: t('cities') },
    { icon: Clock, value: '24/7', label: t('support') }
  ];

  const features = [
    {
      icon: '🏠',
      title: t('property'),
      desc: 'Buy, sell, rent homes & apartments'
    },
    {
      icon: '💼',
      title: t('jobs'),
      desc: 'Find jobs & post opportunities'
    },
    {
      icon: '🧑‍🔧',
      title: t('services'),
      desc: 'Hire professionals & offer services'
    },
    {
      icon: '💄',
      title: t('cosmetics'),
      desc: 'Beauty products & cosmetics'
    },
    {
      icon: '🚗',
      title: t('vehicles'),
      desc: 'Cars, bikes & auto parts'
    },
    {
      icon: '📱',
      title: t('electronics'),
      desc: 'Phones, laptops & gadgets'
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 py-8 px-4">
      <div className="max-w-4xl mx-auto mb-8 flex gap-4 justify-center">
        <Button onClick={downloadFlyer} className="gap-2 bg-emerald-600 hover:bg-emerald-700">
          <Download className="w-4 h-4" />
          Download Flyer
        </Button>
        <Button
          onClick={() => {
            navigator.share?.({
              title: 'FindAm - Cameroon\'s #1 Classifieds',
              text: 'Check out FindAm - Buy, Sell, Rent anything in Cameroon!',
              url: window.location.origin
            });
          }}
          variant="outline"
          className="gap-2"
        >
          <Share2 className="w-4 h-4" />
          Share
        </Button>
      </div>

      <div ref={flyerRef} className="max-w-4xl mx-auto bg-white rounded-3xl shadow-2xl overflow-hidden">
        {/* Hero Section */}
        <div className="relative bg-gradient-to-br from-emerald-500 via-emerald-600 to-teal-600 text-white p-12 text-center">
          <div className="absolute inset-0 bg-black/10" />
          <div className="relative z-10">
            <div className="inline-flex items-center gap-3 mb-6">
              <div className="w-16 h-16 rounded-2xl bg-white flex items-center justify-center">
                <span className="text-emerald-600 font-bold text-3xl">F</span>
              </div>
              <h1 className="text-5xl font-bold">FindAm</h1>
            </div>
            <p className="text-2xl font-semibold mb-3">Cameroon's #1 Classifieds Platform</p>
            <p className="text-xl opacity-95 mb-6 max-w-2xl mx-auto">
              Buy, Sell, Rent or Find Services - All in One Place
            </p>
            <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-sm px-6 py-3 rounded-full">
              <MapPin className="w-5 h-5" />
              <span className="font-medium">Available in Douala, Yaoundé, Buea, Bamenda & More</span>
            </div>
          </div>
        </div>

        {/* Stats Section */}
        <div className="grid grid-cols-4 gap-6 p-8 border-b border-slate-100">
          {stats.map((stat, idx) => (
            <div key={idx} className="text-center">
              <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-emerald-50 flex items-center justify-center">
                <stat.icon className="w-7 h-7 text-emerald-600" />
              </div>
              <div className="text-3xl font-bold text-slate-800 mb-1">{stat.value}</div>
              <div className="text-sm text-slate-600">{stat.label}</div>
            </div>
          ))}
        </div>

        {/* Features Grid */}
        <div className="p-8 border-b border-slate-100">
          <h2 className="text-2xl font-bold text-slate-800 mb-6 text-center">
            What You Can Find on FindAm
          </h2>
          <div className="grid grid-cols-3 gap-4">
            {features.map((feature, idx) => (
              <div key={idx} className="bg-gradient-to-br from-slate-50 to-white p-6 rounded-2xl border border-slate-100">
                <div className="text-4xl mb-3">{feature.icon}</div>
                <h3 className="font-bold text-slate-800 mb-2">{feature.title}</h3>
                <p className="text-sm text-slate-600">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Why Choose FindAm */}
        <div className="p-8 border-b border-slate-100 bg-gradient-to-br from-emerald-50 to-teal-50">
          <h2 className="text-2xl font-bold text-slate-800 mb-6 text-center">
            Why Bloggers & Businesses Love FindAm
          </h2>
          <div className="grid grid-cols-2 gap-6">
            <div className="flex gap-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center flex-shrink-0">
                <Shield className="w-6 h-6 text-emerald-600" />
              </div>
              <div>
                <h3 className="font-bold text-slate-800 mb-1">Safe & Trusted</h3>
                <p className="text-sm text-slate-600">Verified sellers, secure transactions, and 24/7 moderation</p>
              </div>
            </div>
            <div className="flex gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center flex-shrink-0">
                <TrendingUp className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <h3 className="font-bold text-slate-800 mb-1">Growing Fast</h3>
                <p className="text-sm text-slate-600">50K+ active users and growing every day across Cameroon</p>
              </div>
            </div>
            <div className="flex gap-4">
              <div className="w-12 h-12 rounded-xl bg-purple-100 flex items-center justify-center flex-shrink-0">
                <Star className="w-6 h-6 text-purple-600" />
              </div>
              <div>
                <h3 className="font-bold text-slate-800 mb-1">Free to Use</h3>
                <p className="text-sm text-slate-600">Post free ads, upgrade for premium features when you want</p>
              </div>
            </div>
            <div className="flex gap-4">
              <div className="w-12 h-12 rounded-xl bg-orange-100 flex items-center justify-center flex-shrink-0">
                <Clock className="w-6 h-6 text-orange-600" />
              </div>
              <div>
                <h3 className="font-bold text-slate-800 mb-1">Mobile First</h3>
                <p className="text-sm text-slate-600">Works perfectly on any device, optimized for mobile users</p>
              </div>
            </div>
          </div>
        </div>

        {/* Call to Action */}
        <div className="p-8 text-center bg-gradient-to-r from-slate-800 to-slate-900 text-white">
          <h2 className="text-2xl font-bold mb-3">Ready to Get Started?</h2>
          <p className="text-lg opacity-90 mb-6">
            Join thousands of Cameroonians buying, selling, and connecting on FindAm
          </p>
          <div className="flex flex-col items-center gap-4">
            <div className="text-3xl font-bold">www.findam.market</div>
            <div className="flex gap-6 text-sm opacity-75">
              <div>📧 support@findam.market</div>
              <div>📱 +1 4075755460</div>
            </div>
          </div>
        </div>

        {/* Footer Badge */}
        <div className="bg-slate-50 px-8 py-4 text-center text-sm text-slate-600">
          <p>For advertising & partnerships: support@findam.market</p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto mt-8 text-center">
        <p className="text-slate-600 text-sm">
          💡 Tip: Download this flyer and share it with your audience to promote FindAm
        </p>
      </div>
    </div>
  );
}
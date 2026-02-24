import React, { useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Download, TrendingUp, Users, DollarSign, Target, Share2, Award, Zap } from 'lucide-react';
import html2canvas from 'html2canvas';
import { toast } from 'sonner';

export default function BloggerFlyer() {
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
      link.download = 'findam-blogger-promo.png';
      link.href = canvas.toDataURL();
      link.click();
      toast.success('Flyer downloaded!');
    } catch (error) {
      toast.error('Failed to download');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Actions */}
        <div className="flex justify-center gap-4 mb-8">
          <Button onClick={downloadFlyer} className="bg-emerald-600 hover:bg-emerald-700">
            <Download className="w-4 h-4 mr-2" />
            Download Flyer
          </Button>
          <Button variant="outline" onClick={() => {
            navigator.share?.({
              title: 'FindAm - Partner with Us',
              text: 'Join FindAm as a marketing partner!',
              url: window.location.href
            }) || toast.info('Copy the page URL to share');
          }}>
            <Share2 className="w-4 h-4 mr-2" />
            Share
          </Button>
        </div>

        {/* Flyer */}
        <div ref={flyerRef} className="bg-white rounded-3xl shadow-2xl overflow-hidden">
          {/* Header Section - Eye-catching gradient */}
          <div className="relative bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-500 px-8 py-12 text-white overflow-hidden">
            <div className="absolute inset-0 opacity-10">
              <div className="absolute top-10 left-10 w-40 h-40 bg-white rounded-full blur-3xl"></div>
              <div className="absolute bottom-10 right-10 w-60 h-60 bg-white rounded-full blur-3xl"></div>
            </div>
            
            <div className="relative z-10 text-center">
              <div className="inline-flex items-center gap-3 bg-white/20 backdrop-blur-sm px-6 py-2 rounded-full mb-6">
                <Zap className="w-5 h-5 text-yellow-300" />
                <span className="font-semibold">Limited Spots Available!</span>
              </div>
              
              <h1 className="text-4xl md:text-5xl font-black mb-4 leading-tight">
                Earn Money Promoting<br />
                <span className="text-yellow-300">Cameroon's #1</span> Marketplace
              </h1>
              
              <p className="text-xl md:text-2xl font-medium text-emerald-50 mb-6">
                Partner with FindAm & Get Paid to Share Ads!
              </p>
              
              <div className="flex flex-wrap justify-center gap-4 text-sm font-semibold">
                <div className="flex items-center gap-2 bg-white/20 backdrop-blur-sm px-4 py-2 rounded-full">
                  <Award className="w-4 h-4" />
                  <span>High Commission</span>
                </div>
                <div className="flex items-center gap-2 bg-white/20 backdrop-blur-sm px-4 py-2 rounded-full">
                  <Users className="w-4 h-4" />
                  <span>Growing Audience</span>
                </div>
                <div className="flex items-center gap-2 bg-white/20 backdrop-blur-sm px-4 py-2 rounded-full">
                  <TrendingUp className="w-4 h-4" />
                  <span>Trending Platform</span>
                </div>
              </div>
            </div>
          </div>

          {/* Stats Section */}
          <div className="grid grid-cols-3 gap-6 px-8 py-8 bg-gradient-to-b from-slate-50 to-white">
            <div className="text-center">
              <div className="w-16 h-16 mx-auto mb-3 rounded-2xl bg-emerald-100 flex items-center justify-center">
                <Users className="w-8 h-8 text-emerald-600" />
              </div>
              <div className="text-3xl font-black text-emerald-600 mb-1">10,000+</div>
              <div className="text-sm text-slate-600 font-medium">Active Users</div>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 mx-auto mb-3 rounded-2xl bg-blue-100 flex items-center justify-center">
                <Target className="w-8 h-8 text-blue-600" />
              </div>
              <div className="text-3xl font-black text-blue-600 mb-1">5,000+</div>
              <div className="text-sm text-slate-600 font-medium">Daily Visitors</div>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 mx-auto mb-3 rounded-2xl bg-purple-100 flex items-center justify-center">
                <TrendingUp className="w-8 h-8 text-purple-600" />
              </div>
              <div className="text-3xl font-black text-purple-600 mb-1">100+</div>
              <div className="text-sm text-slate-600 font-medium">New Ads Daily</div>
            </div>
          </div>

          {/* Benefits Section */}
          <div className="px-8 py-10">
            <h2 className="text-3xl font-black text-center text-slate-800 mb-8">
              Why Partner With FindAm?
            </h2>
            
            <div className="grid md:grid-cols-2 gap-6">
              <div className="flex gap-4 p-5 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 border-2 border-emerald-200">
                <div className="w-12 h-12 rounded-xl bg-emerald-500 flex items-center justify-center flex-shrink-0">
                  <DollarSign className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-lg text-slate-800 mb-2">Earn Real Money</h3>
                  <p className="text-slate-600">Get paid for every click, signup, or ad posted through your link. Easy passive income!</p>
                </div>
              </div>

              <div className="flex gap-4 p-5 rounded-2xl bg-gradient-to-br from-blue-50 to-cyan-50 border-2 border-blue-200">
                <div className="w-12 h-12 rounded-xl bg-blue-500 flex items-center justify-center flex-shrink-0">
                  <Target className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-lg text-slate-800 mb-2">Perfect Audience</h3>
                  <p className="text-slate-600">Your followers are already looking for houses, jobs, and services. This is what they need!</p>
                </div>
              </div>

              <div className="flex gap-4 p-5 rounded-2xl bg-gradient-to-br from-purple-50 to-pink-50 border-2 border-purple-200">
                <div className="w-12 h-12 rounded-xl bg-purple-500 flex items-center justify-center flex-shrink-0">
                  <Share2 className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-lg text-slate-800 mb-2">Easy to Promote</h3>
                  <p className="text-slate-600">We provide ready-made posts, graphics, and content. Just share and earn!</p>
                </div>
              </div>

              <div className="flex gap-4 p-5 rounded-2xl bg-gradient-to-br from-amber-50 to-orange-50 border-2 border-amber-200">
                <div className="w-12 h-12 rounded-xl bg-amber-500 flex items-center justify-center flex-shrink-0">
                  <TrendingUp className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-lg text-slate-800 mb-2">Growing Platform</h3>
                  <p className="text-slate-600">FindAm is Cameroon's fastest-growing marketplace. Get in early and grow with us!</p>
                </div>
              </div>
            </div>
          </div>

          {/* How It Works */}
          <div className="px-8 py-10 bg-slate-50">
            <h2 className="text-3xl font-black text-center text-slate-800 mb-8">
              How It Works (So Simple!)
            </h2>
            
            <div className="max-w-2xl mx-auto space-y-4">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-full bg-emerald-500 text-white font-black flex items-center justify-center flex-shrink-0 text-lg">
                  1
                </div>
                <div>
                  <h3 className="font-bold text-lg text-slate-800 mb-1">Contact Us</h3>
                  <p className="text-slate-600">Reach out via WhatsApp or email. We'll set up your unique partner link.</p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-full bg-emerald-500 text-white font-black flex items-center justify-center flex-shrink-0 text-lg">
                  2
                </div>
                <div>
                  <h3 className="font-bold text-lg text-slate-800 mb-1">Share Content</h3>
                  <p className="text-slate-600">Post ads, stories, and content about FindAm on your Facebook page using your link.</p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-full bg-emerald-500 text-white font-black flex items-center justify-center flex-shrink-0 text-lg">
                  3
                </div>
                <div>
                  <h3 className="font-bold text-lg text-slate-800 mb-1">Get Paid</h3>
                  <p className="text-slate-600">Earn commission for every user who signs up or posts ads through your referral!</p>
                </div>
              </div>
            </div>
          </div>

          {/* CTA Section */}
          <div className="px-8 py-12 bg-gradient-to-br from-emerald-600 to-teal-600 text-white text-center">
            <h2 className="text-3xl md:text-4xl font-black mb-4">
              Ready to Start Earning?
            </h2>
            <p className="text-xl text-emerald-50 mb-8 max-w-2xl mx-auto">
              Join our exclusive blogger network today! Limited spots available.
            </p>
            
            <div className="space-y-4">
              <div className="flex flex-wrap justify-center gap-4">
                <a 
                  href="https://wa.me/237123456789" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 bg-green-500 hover:bg-green-600 text-white font-bold px-8 py-4 rounded-full text-lg transition-all shadow-lg hover:shadow-xl"
                >
                  <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                  </svg>
                  WhatsApp: 237 123 456 789
                </a>
              </div>
              
              <div className="text-emerald-100 text-sm">
                📧 Email: partners@findam.market | 🌐 www.findam.market
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="px-8 py-6 bg-slate-900 text-center text-slate-400 text-sm">
            <p className="mb-2">🇨🇲 FindAm - Find Anything, Anywhere in Cameroon</p>
            <p>The Most Trusted Marketplace for Property, Jobs, Services & More</p>
          </div>
        </div>

        {/* Instructions Below */}
        <div className="mt-8 text-center text-slate-600 text-sm">
          <p>Download this flyer and share it with bloggers, influencers, or use it in your marketing materials!</p>
        </div>
      </div>
    </div>
  );
}
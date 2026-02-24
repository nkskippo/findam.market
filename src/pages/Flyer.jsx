import React, { useRef } from 'react';
import { Button } from '@/components/ui/button';
import { 
  Users, Shield, Zap, Heart, MapPin, Star,
  Download, Share2, Smartphone, Check
} from 'lucide-react';
import html2canvas from 'html2canvas';
import { toast } from 'sonner';

export default function Flyer() {
  const flyerRef = useRef(null);

  const downloadFlyer = async () => {
    if (!flyerRef.current) return;
    
    try {
      const canvas = await html2canvas(flyerRef.current, {
        scale: 2,
        backgroundColor: '#ffffff',
        logging: false
      });
      
      const link = document.createElement('a');
      link.download = 'FindAm-Flyer.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
      
      toast.success('Flyer downloaded!');
    } catch (error) {
      toast.error('Failed to download flyer');
    }
  };

  const shareFlyer = async () => {
    if (!flyerRef.current) return;
    
    try {
      const canvas = await html2canvas(flyerRef.current, {
        scale: 2,
        backgroundColor: '#ffffff'
      });
      
      canvas.toBlob(async (blob) => {
        const file = new File([blob], 'FindAm-Flyer.png', { type: 'image/png' });
        
        // Check if sharing files is supported
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: 'FindAm - Find Anything in Cameroon',
            text: 'Check out FindAm - The trusted marketplace for buying and selling in Cameroon!',
            files: [file]
          });
        } else if (navigator.share) {
          // Share without file if files not supported
          await navigator.share({
            title: 'FindAm - Find Anything in Cameroon',
            text: 'Check out FindAm - The trusted marketplace for buying and selling in Cameroon!'
          });
          toast.success('Link shared! Download the flyer to share the image.');
        } else {
          // Fallback to download
          downloadFlyer();
        }
      });
    } catch (error) {
      toast.error('Sharing cancelled or not supported');
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 py-8">
      <div className="max-w-4xl mx-auto px-4">
        {/* Controls */}
        <div className="flex gap-3 mb-6 justify-center">
          <Button 
            onClick={downloadFlyer}
            className="bg-emerald-600 hover:bg-emerald-700 gap-2"
          >
            <Download className="w-4 h-4" />
            Download Flyer
          </Button>
          <Button 
            onClick={shareFlyer}
            variant="outline"
            className="gap-2"
          >
            <Share2 className="w-4 h-4" />
            Share
          </Button>
        </div>

        {/* Flyer */}
        <div 
          ref={flyerRef}
          className="bg-white rounded-3xl shadow-2xl overflow-hidden"
          style={{ aspectRatio: '1/1.414' }}
        >
          {/* Header with gradient */}
          <div className="bg-gradient-to-br from-emerald-500 to-teal-600 text-white p-8 pb-16 relative overflow-hidden">
            {/* Decorative circles */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-32 -mt-32" />
            <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/10 rounded-full -ml-24 -mb-24" />
            
            <div className="relative z-10">
              {/* Logo */}
              <div className="flex items-center gap-3 mb-8">
                <div className="w-16 h-16 rounded-2xl bg-white flex items-center justify-center">
                  <span className="text-3xl font-bold text-emerald-600">F</span>
                </div>
                <div>
                  <h1 className="text-3xl font-bold">FindAm</h1>
                  <p className="text-emerald-100">Find Anything in Cameroon</p>
                </div>
              </div>

              {/* Main tagline */}
              <h2 className="text-4xl font-bold leading-tight mb-4">
                Buy, Sell & Find<br />Services Easily
              </h2>
              <p className="text-xl text-emerald-50">
                The trusted marketplace for all Cameroonians
              </p>
            </div>
          </div>

          {/* Stats bar */}
          <div className="bg-slate-900 text-white -mt-8 mx-8 rounded-2xl p-6 relative z-20 shadow-xl">
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <p className="text-3xl font-bold text-emerald-400">10+</p>
                <p className="text-xs text-slate-400">Cities</p>
              </div>
              <div>
                <p className="text-3xl font-bold text-emerald-400">1000+</p>
                <p className="text-xs text-slate-400">Listings</p>
              </div>
              <div>
                <p className="text-3xl font-bold text-emerald-400">500+</p>
                <p className="text-xs text-slate-400">Users</p>
              </div>
            </div>
          </div>

          {/* Mission */}
          <div className="px-8 pt-8 pb-6">
            <div className="bg-emerald-50 border-l-4 border-emerald-600 rounded-r-2xl p-6">
              <h3 className="text-lg font-bold text-slate-800 mb-3">Our Mission</h3>
              <p className="text-slate-700 text-sm leading-relaxed">
                FindAm was built to create a simple, trusted platform where Cameroonians can buy, sell, and find services without hassle. 
                We understand the unique challenges of our market and we've designed every feature with you in mind.
              </p>
            </div>
          </div>

          {/* Categories */}
          <div className="px-8 pb-8">
            <h3 className="text-xl font-bold text-slate-800 mb-4 flex items-center gap-2">
              <Star className="w-5 h-5 text-emerald-600" />
              Popular Categories
            </h3>
            <div className="grid grid-cols-2 gap-3 mb-8">
              {[
                { icon: '🏠', name: 'Property' },
                { icon: '🧑‍🔧', name: 'Services' },
                { icon: '💼', name: 'Jobs' },
                { icon: '💄', name: 'Cosmetics' },
                { icon: '🚗', name: 'Vehicles' },
                { icon: '📱', name: 'Electronics' }
              ].map((cat, i) => (
                <div key={i} className="flex items-center gap-2 bg-slate-50 rounded-xl p-3">
                  <span className="text-2xl">{cat.icon}</span>
                  <span className="font-medium text-slate-700 text-sm">{cat.name}</span>
                </div>
              ))}
            </div>

            {/* Features */}
            <h3 className="text-xl font-bold text-slate-800 mb-4">Why Choose FindAm?</h3>
            <div className="space-y-3 mb-8">
              {[
                { icon: Users, text: 'Built for Cameroonians' },
                { icon: Shield, text: 'Verified sellers & safe transactions' },
                { icon: Zap, text: 'Fast & mobile-optimized' },
                { icon: Heart, text: 'Free to start, upgrade anytime' }
              ].map((feature, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center flex-shrink-0">
                    <feature.icon className="w-4 h-4 text-emerald-600" />
                  </div>
                  <p className="text-slate-700">{feature.text}</p>
                </div>
              ))}
            </div>

            {/* Coverage */}
            <div className="bg-emerald-50 rounded-2xl p-6 mb-8">
              <div className="flex items-center gap-2 text-emerald-700 mb-3">
                <MapPin className="w-5 h-5" />
                <h4 className="font-semibold">Available in Major Cities</h4>
              </div>
              <div className="flex flex-wrap gap-2">
                {['Douala', 'Yaoundé', 'Bamenda', 'Bafoussam', 'Garoua', 'Maroua'].map((city) => (
                  <span key={city} className="text-xs bg-white px-3 py-1 rounded-full text-emerald-700 font-medium">
                    {city}
                  </span>
                ))}
              </div>
            </div>

            {/* CTA */}
            <div className="bg-gradient-to-r from-emerald-600 to-teal-600 rounded-2xl p-6 text-white text-center">
              <h3 className="text-2xl font-bold mb-2">Get Started Today!</h3>
              <p className="text-emerald-100 mb-4 text-sm">
                Post your first ad for FREE
              </p>
              <div className="flex items-center justify-center gap-2 bg-white text-slate-900 rounded-xl px-6 py-3 font-bold">
                <Smartphone className="w-5 h-5" />
                <span>Visit FindAm Now</span>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="bg-slate-900 text-white px-8 py-6 text-center">
            <p className="font-medium mb-1">FindAm Cameroon</p>
            <p className="text-slate-400 text-sm">Your Trusted Marketplace</p>
          </div>
        </div>

        <p className="text-center text-slate-500 text-sm mt-6">
          Click "Download" to save the flyer or "Share" to send it to others
        </p>
      </div>
    </div>
  );
}
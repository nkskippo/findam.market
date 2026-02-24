import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { CheckCircle, Upload, MessageCircle, Search, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function AdLanding() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const u = await base44.auth.me();
      setUser(u);
    } catch (e) {
      setUser(null);
    }
  };

  const handleSignup = () => {
    if (user) {
      window.location.href = createPageUrl('PostAd');
    } else {
      base44.auth.redirectToLogin(createPageUrl('PostAd'));
    }
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Simple Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link to={createPageUrl('Home')} className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center">
              <span className="text-white font-bold text-xl">F</span>
            </div>
            <span className="text-xl font-bold text-slate-800">FindAm</span>
          </Link>
          <div className="flex items-center gap-3">
            {user ? (
              <Button onClick={() => window.location.href = createPageUrl('PostAd')} className="bg-emerald-600 hover:bg-emerald-700 rounded-full">
                Post Free Ad
              </Button>
            ) : (
              <>
                <Button variant="ghost" onClick={() => base44.auth.redirectToLogin()}>
                  Login
                </Button>
                <Button onClick={handleSignup} className="bg-emerald-600 hover:bg-emerald-700 rounded-full">
                  Sign Up Free
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="bg-gradient-to-br from-emerald-600 via-emerald-500 to-teal-500 py-20 md:py-32">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h1 className="text-4xl md:text-6xl font-bold text-white mb-6 leading-tight">
            Post Your Ad Free & Get Customers on WhatsApp in Cameroon
          </h1>
          <p className="text-xl md:text-2xl text-emerald-100 mb-10 max-w-3xl mx-auto leading-relaxed">
            FindAm is a local online marketplace that helps businesses and individuals promote products and services and get contacted directly on WhatsApp.
          </p>
          <Button 
            onClick={handleSignup}
            size="lg" 
            className="bg-white text-emerald-600 hover:bg-emerald-50 text-xl px-12 py-7 rounded-full shadow-2xl font-bold"
          >
            Create Free Account
            <ArrowRight className="w-6 h-6 ml-2" />
          </Button>
          <p className="text-emerald-100 mt-6 text-sm">
            ✓ No credit card required • ✓ 100% Free forever
          </p>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 bg-white">
        <div className="max-w-5xl mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-slate-800 mb-4">How It Works</h2>
            <p className="text-xl text-slate-600">Get started in 3 simple steps</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 mb-12">
            <div className="text-center">
              <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-emerald-100 flex items-center justify-center">
                <Upload className="w-10 h-10 text-emerald-600" />
              </div>
              <div className="text-emerald-600 font-bold text-lg mb-3">Step 1</div>
              <h3 className="text-xl font-semibold text-slate-800 mb-2">Create a free account</h3>
              <p className="text-slate-600">Sign up in seconds, no payment needed</p>
            </div>

            <div className="text-center">
              <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-emerald-100 flex items-center justify-center">
                <Search className="w-10 h-10 text-emerald-600" />
              </div>
              <div className="text-emerald-600 font-bold text-lg mb-3">Step 2</div>
              <h3 className="text-xl font-semibold text-slate-800 mb-2">Post your ad in minutes</h3>
              <p className="text-slate-600">Add photos, description, and price</p>
            </div>

            <div className="text-center">
              <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-emerald-100 flex items-center justify-center">
                <MessageCircle className="w-10 h-10 text-emerald-600" />
              </div>
              <div className="text-emerald-600 font-bold text-lg mb-3">Step 3</div>
              <h3 className="text-xl font-semibold text-slate-800 mb-2">Customers contact you on WhatsApp</h3>
              <p className="text-slate-600">Chat directly with buyers</p>
            </div>
          </div>

          <div className="bg-emerald-50 border-2 border-emerald-200 rounded-2xl p-6 text-center">
            <p className="text-lg font-semibold text-emerald-800">
              ✓ No middleman • ✓ 100% free • ✓ Direct WhatsApp contact
            </p>
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-20 bg-slate-50">
        <div className="max-w-5xl mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-slate-800 mb-4">Why Choose FindAm?</h2>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 flex gap-4">
              <CheckCircle className="w-6 h-6 text-emerald-600 flex-shrink-0 mt-1" />
              <div>
                <h3 className="font-semibold text-slate-800 mb-2">100% Free Forever</h3>
                <p className="text-slate-600">No hidden fees, no subscription. Post unlimited ads for free.</p>
              </div>
            </div>

            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 flex gap-4">
              <CheckCircle className="w-6 h-6 text-emerald-600 flex-shrink-0 mt-1" />
              <div>
                <h3 className="font-semibold text-slate-800 mb-2">Direct WhatsApp Contact</h3>
                <p className="text-slate-600">Buyers contact you directly on WhatsApp, no middleman.</p>
              </div>
            </div>

            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 flex gap-4">
              <CheckCircle className="w-6 h-6 text-emerald-600 flex-shrink-0 mt-1" />
              <div>
                <h3 className="font-semibold text-slate-800 mb-2">Local Cameroon Marketplace</h3>
                <p className="text-slate-600">Reach customers in all cities across Cameroon.</p>
              </div>
            </div>

            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 flex gap-4">
              <CheckCircle className="w-6 h-6 text-emerald-600 flex-shrink-0 mt-1" />
              <div>
                <h3 className="font-semibold text-slate-800 mb-2">Post in 2 Minutes</h3>
                <p className="text-slate-600">Quick and easy ad posting process with photos.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-20 bg-gradient-to-br from-emerald-600 to-teal-500">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-5xl font-bold text-white mb-6">
            Ready to Get More Customers?
          </h2>
          <p className="text-xl text-emerald-100 mb-10">
            Join thousands of sellers on FindAm today
          </p>
          <Button 
            onClick={handleSignup}
            size="lg" 
            className="bg-white text-emerald-600 hover:bg-emerald-50 text-xl px-12 py-7 rounded-full shadow-2xl font-bold"
          >
            Create Free Account Now
            <ArrowRight className="w-6 h-6 ml-2" />
          </Button>
        </div>
      </section>

      {/* Simple Footer */}
      <footer className="bg-slate-900 text-white py-8">
        <div className="max-w-6xl mx-auto px-4 text-center">
          <p className="text-slate-400 text-sm">
            &copy; {new Date().getFullYear()} FindAm. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
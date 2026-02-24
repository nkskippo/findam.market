import React from 'react';
import { Shield, Users, Heart, Lightbulb, Target, Eye } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function MissionFlyer() {
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Print Button - hidden when printing */}
      <div className="fixed top-4 right-4 print:hidden z-50">
        <Button onClick={handlePrint} className="bg-emerald-600 hover:bg-emerald-700">
          Print Flyer
        </Button>
      </div>

      {/* Flyer Content */}
      <div className="max-w-3xl mx-auto p-8">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="flex items-center justify-center gap-2 mb-2">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center">
              <span className="text-white font-bold text-2xl">F</span>
            </div>
            <h1 className="text-4xl font-bold text-slate-800">FindAm</h1>
          </div>
          <p className="text-lg text-emerald-600 font-medium">Find Anything, Anywhere in Cameroon</p>
        </div>

        {/* Mission & Vision Combined */}
        <div className="mb-6 border-2 border-emerald-500 rounded-2xl p-5 bg-gradient-to-br from-emerald-50 to-white">
          <div className="flex items-center gap-2 mb-2">
            <Target className="w-6 h-6 text-emerald-600" />
            <h2 className="text-xl font-bold text-slate-800">Our Mission</h2>
          </div>
          <p className="text-sm text-slate-700 mb-3">
            Cameroon's premier classifieds platform connecting buyers and sellers across every major city.
          </p>
          <div className="flex items-center gap-2 mb-2">
            <Eye className="w-6 h-6 text-emerald-600" />
            <h2 className="text-xl font-bold text-slate-800">Our Vision</h2>
          </div>
          <p className="text-sm text-slate-700">
            The most trusted marketplace in Cameroon, empowering communities through safe and efficient trading.
          </p>
        </div>

        {/* Core Values */}
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-slate-800 text-center mb-4">Our Core Values</h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="border-2 border-emerald-400 rounded-xl p-4 bg-white">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center">
                  <Shield className="w-4 h-4 text-emerald-600" />
                </div>
                <h3 className="text-base font-bold text-slate-800">Trust & Safety</h3>
              </div>
              <p className="text-xs text-slate-600">Secure transactions and verified sellers</p>
            </div>

            <div className="border-2 border-emerald-400 rounded-xl p-4 bg-white">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center">
                  <Users className="w-4 h-4 text-emerald-600" />
                </div>
                <h3 className="text-base font-bold text-slate-800">Local Focus</h3>
              </div>
              <p className="text-xs text-slate-600">Built for Cameroon communities</p>
            </div>

            <div className="border-2 border-emerald-400 rounded-xl p-4 bg-white">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center">
                  <Heart className="w-4 h-4 text-emerald-600" />
                </div>
                <h3 className="text-base font-bold text-slate-800">Community First</h3>
              </div>
              <p className="text-xs text-slate-600">Supporting local businesses</p>
            </div>

            <div className="border-2 border-emerald-400 rounded-xl p-4 bg-white">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center">
                  <Lightbulb className="w-4 h-4 text-emerald-600" />
                </div>
                <h3 className="text-base font-bold text-slate-800">Innovation</h3>
              </div>
              <p className="text-xs text-slate-600">Modern features, better experience</p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center pt-4 border-t-2 border-slate-200">
          <p className="text-lg font-bold text-slate-800 mb-1">Join thousands of Cameroonians on FindAm</p>
          <p className="text-base text-emerald-600 font-medium">www.findam.cm</p>
          <p className="text-xs text-slate-600 mt-1">Available on Web & Mobile App</p>
        </div>
      </div>

      <style>{`
        @media print {
          body {
            print-color-adjust: exact;
            -webkit-print-color-adjust: exact;
          }
          .print\\:hidden {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
}
import React from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { 
  ShieldCheck, AlertTriangle, CheckCircle, XCircle, Phone, 
  MessageCircle, Eye, FileText, Flag, Lock, MapPin 
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import SEOHead from '@/components/seo/SEOHead';

export default function SafetyPolicy() {
  return (
    <div className="min-h-screen bg-slate-50">
      <SEOHead
        title="Safety, Trust & Anti-Scam Policy - FindAm"
        description="Learn how FindAm keeps you safe. Our trust and safety guidelines, anti-scam policies, and tips for secure buying and selling in Cameroon."
        keywords="FindAm safety, anti-scam Cameroon, safe buying selling, fraud prevention, trust policy"
      />

      {/* Hero */}
      <div className="bg-gradient-to-r from-emerald-600 to-emerald-700 py-12 md:py-16">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <ShieldCheck className="w-16 h-16 mx-auto mb-4 text-white" />
          <h1 className="text-3xl md:text-4xl font-bold text-white mb-4">
            Safety, Trust & Anti-Scam Policy
          </h1>
          <p className="text-lg text-emerald-50">
            Your safety is our priority. Learn how FindAm works and how to protect yourself.
          </p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-12">
        {/* Important Notice */}
        <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-6 mb-12">
          <div className="flex items-start gap-4">
            <AlertTriangle className="w-8 h-8 text-amber-600 flex-shrink-0" />
            <div>
              <h2 className="text-xl font-bold text-amber-900 mb-2">
                🚨 Critical: FindAm Does NOT Handle Payments
              </h2>
              <p className="text-amber-800 mb-3">
                FindAm is a <strong>listing platform only</strong>. We connect buyers and sellers, but we never collect, hold, or process any payments.
              </p>
              <p className="text-amber-800 font-medium">
                Any payment request claiming to be from "FindAm" is a SCAM.
              </p>
            </div>
          </div>
        </div>

        {/* How FindAm Works */}
        <section className="mb-12">
          <h2 className="text-2xl font-bold text-slate-800 mb-6 flex items-center gap-2">
            <CheckCircle className="w-6 h-6 text-emerald-600" />
            How FindAm Works
          </h2>
          <div className="space-y-4">
            <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
              <h3 className="font-semibold text-slate-800 mb-2">1. Free Listings Platform</h3>
              <p className="text-slate-600">
                FindAm allows anyone to post free or paid ads for products, services, jobs, and property across Cameroon.
              </p>
            </div>
            <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
              <h3 className="font-semibold text-slate-800 mb-2">2. Direct Contact Between Buyers & Sellers</h3>
              <p className="text-slate-600">
                We provide contact buttons (WhatsApp, phone) so buyers can reach sellers directly. All negotiations happen between you.
              </p>
            </div>
            <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
              <h3 className="font-semibold text-slate-800 mb-2">3. Independent Transactions</h3>
              <p className="text-slate-600">
                Buyers and sellers arrange their own meetings, inspections, and payments. FindAm is not involved in the transaction.
              </p>
            </div>
          </div>
        </section>

        {/* What We DON'T Do */}
        <section className="mb-12">
          <h2 className="text-2xl font-bold text-slate-800 mb-6 flex items-center gap-2">
            <XCircle className="w-6 h-6 text-red-600" />
            What FindAm Does NOT Do
          </h2>
          <div className="bg-red-50 border border-red-200 rounded-xl p-6">
            <ul className="space-y-3">
              <li className="flex items-start gap-3">
                <XCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                <span className="text-slate-700"><strong>Process Payments:</strong> We never collect money, hold escrow, or handle transactions.</span>
              </li>
              <li className="flex items-start gap-3">
                <XCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                <span className="text-slate-700"><strong>Guarantee Products:</strong> We don't verify every listing or guarantee product quality.</span>
              </li>
              <li className="flex items-start gap-3">
                <XCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                <span className="text-slate-700"><strong>Ship Products:</strong> Delivery and logistics are between buyer and seller.</span>
              </li>
              <li className="flex items-start gap-3">
                <XCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                <span className="text-slate-700"><strong>Provide Insurance:</strong> Transactions are not insured by FindAm.</span>
              </li>
              <li className="flex items-start gap-3">
                <XCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                <span className="text-slate-700"><strong>Act as Middleman:</strong> We don't mediate disputes or refund money.</span>
              </li>
            </ul>
          </div>
        </section>

        {/* Safety Tips */}
        <section className="mb-12">
          <h2 className="text-2xl font-bold text-slate-800 mb-6 flex items-center gap-2">
            <Lock className="w-6 h-6 text-emerald-600" />
            How to Stay Safe on FindAm
          </h2>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5">
              <Eye className="w-6 h-6 text-emerald-600 mb-3" />
              <h3 className="font-semibold text-slate-800 mb-2">Always Inspect First</h3>
              <p className="text-sm text-slate-600">
                Never pay for anything without seeing it in person. Check the product, property, or service before handing over money.
              </p>
            </div>
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5">
              <MapPin className="w-6 h-6 text-emerald-600 mb-3" />
              <h3 className="font-semibold text-slate-800 mb-2">Meet in Public Places</h3>
              <p className="text-sm text-slate-600">
                Arrange meetings in safe, public locations. For property, bring someone with you for viewings.
              </p>
            </div>
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5">
              <MessageCircle className="w-6 h-6 text-emerald-600 mb-3" />
              <h3 className="font-semibold text-slate-800 mb-2">Verify Seller Identity</h3>
              <p className="text-sm text-slate-600">
                Check seller's profile, reviews, and verification badge. Look for sellers with a history of positive transactions.
              </p>
            </div>
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5">
              <AlertTriangle className="w-6 h-6 text-emerald-600 mb-3" />
              <h3 className="font-semibold text-slate-800 mb-2">Watch for Red Flags</h3>
              <p className="text-sm text-slate-600">
                Be cautious of deals that seem too good to be true, pressure to pay quickly, or requests for upfront payment without inspection.
              </p>
            </div>
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5">
              <Phone className="w-6 h-6 text-emerald-600 mb-3" />
              <h3 className="font-semibold text-slate-800 mb-2">Use Verified Payment Methods</h3>
              <p className="text-sm text-slate-600">
                When paying, use traceable methods like Mobile Money. Never send money via untraceable means without verifying the item first.
              </p>
            </div>
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5">
              <FileText className="w-6 h-6 text-emerald-600 mb-3" />
              <h3 className="font-semibold text-slate-800 mb-2">Keep Records</h3>
              <p className="text-sm text-slate-600">
                Save chat logs, receipts, and seller contact info. This helps if you need to report fraud later.
              </p>
            </div>
          </div>
        </section>

        {/* Common Scams */}
        <section className="mb-12">
          <h2 className="text-2xl font-bold text-slate-800 mb-6 flex items-center gap-2">
            <AlertTriangle className="w-6 h-6 text-red-600" />
            Common Scams to Avoid
          </h2>
          <div className="space-y-4">
            <div className="bg-white rounded-xl p-5 border-l-4 border-red-500 shadow-sm">
              <h3 className="font-semibold text-slate-800 mb-2">🚫 Advance Payment Scam</h3>
              <p className="text-slate-600 text-sm">
                Scammer asks for full or partial payment before showing product. Once you pay, they disappear.
              </p>
            </div>
            <div className="bg-white rounded-xl p-5 border-l-4 border-red-500 shadow-sm">
              <h3 className="font-semibold text-slate-800 mb-2">🚫 Fake "FindAm Payment" Requests</h3>
              <p className="text-slate-600 text-sm">
                Someone claims you need to "pay FindAm first" or "deposit to FindAm account." This is 100% fake.
              </p>
            </div>
            <div className="bg-white rounded-xl p-5 border-l-4 border-red-500 shadow-sm">
              <h3 className="font-semibold text-slate-800 mb-2">🚫 Too Good to Be True Prices</h3>
              <p className="text-slate-600 text-sm">
                Extremely low prices on high-value items (cars, phones, property). Used to lure victims into sending deposits.
              </p>
            </div>
            <div className="bg-white rounded-xl p-5 border-l-4 border-red-500 shadow-sm">
              <h3 className="font-semibold text-slate-800 mb-2">🚫 Impersonation</h3>
              <p className="text-slate-600 text-sm">
                Scammer pretends to be a verified seller or admin. Always check the verified badge and profile details.
              </p>
            </div>
          </div>
        </section>

        {/* How to Report Scams */}
        <section className="mb-12">
          <h2 className="text-2xl font-bold text-slate-800 mb-6 flex items-center gap-2">
            <Flag className="w-6 h-6 text-red-600" />
            How to Report Scams
          </h2>
          <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
            <p className="text-slate-600 mb-6">
              If you encounter a scam, fake listing, or fraudulent seller, report it immediately:
            </p>
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
                  <span className="font-bold text-emerald-600">1</span>
                </div>
                <div>
                  <h4 className="font-semibold text-slate-800 mb-1">Report the Listing</h4>
                  <p className="text-sm text-slate-600">
                    Use the "Report Ad" button on any suspicious listing. Select "Scam/Fraud" and provide details.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
                  <span className="font-bold text-emerald-600">2</span>
                </div>
                <div>
                  <h4 className="font-semibold text-slate-800 mb-1">Report the User</h4>
                  <p className="text-sm text-slate-600">
                    Visit the seller's profile and use "Report User" to flag their account.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
                  <span className="font-bold text-emerald-600">3</span>
                </div>
                <div>
                  <h4 className="font-semibold text-slate-800 mb-1">Contact Support</h4>
                  <p className="text-sm text-slate-600 mb-2">
                    For serious fraud cases, contact our support team with evidence (screenshots, chat logs, phone numbers).
                  </p>
                  <Link to={createPageUrl('CustomerSupport')}>
                    <Button size="sm" variant="outline">
                      <MessageCircle className="w-4 h-4 mr-2" />
                      Contact Support
                    </Button>
                  </Link>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
                  <span className="font-bold text-emerald-600">4</span>
                </div>
                <div>
                  <h4 className="font-semibold text-slate-800 mb-1">Report to Police</h4>
                  <p className="text-sm text-slate-600">
                    If you've lost money or been defrauded, file a police report. Provide all evidence including seller contact info.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Trust Score System */}
        <section className="mb-12">
          <h2 className="text-2xl font-bold text-slate-800 mb-6 flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-emerald-600" />
            FindAm Trust & Verification System
          </h2>
          <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
            <p className="text-slate-600 mb-4">
              We use multiple signals to help you identify trustworthy sellers:
            </p>
            <ul className="space-y-3">
              <li className="flex items-start gap-3">
                <CheckCircle className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-800">Verification Badge:</strong>
                  <span className="text-slate-600"> Sellers who verify their ID get a green shield badge.</span>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <CheckCircle className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-800">Trust Score:</strong>
                  <span className="text-slate-600"> Based on reviews, active listings, and account age.</span>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <CheckCircle className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-800">Reviews & Ratings:</strong>
                  <span className="text-slate-600"> Real buyer feedback helps you make informed decisions.</span>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <CheckCircle className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-800">Fraud Detection:</strong>
                  <span className="text-slate-600"> We monitor suspicious patterns and remove fraudulent accounts.</span>
                </div>
              </li>
            </ul>
          </div>
        </section>

        {/* CTA */}
        <div className="bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-2xl p-8 text-center text-white">
          <h2 className="text-2xl font-bold mb-3">Questions About Safety?</h2>
          <p className="text-emerald-50 mb-6">
            Our support team is here to help. Report suspicious activity or get safety advice.
          </p>
          <Link to={createPageUrl('CustomerSupport')}>
            <Button size="lg" className="bg-white text-emerald-600 hover:bg-emerald-50">
              <MessageCircle className="w-5 h-5 mr-2" />
              Contact Support Team
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
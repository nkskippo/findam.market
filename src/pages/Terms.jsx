import React from 'react';
import { FileText } from 'lucide-react';

export default function Terms() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <div className="flex items-center gap-3 mb-8">
        <div className="p-3 bg-emerald-100 rounded-xl">
          <FileText className="w-6 h-6 text-emerald-600" />
        </div>
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Terms of Service</h1>
          <p className="text-slate-500">Last updated: January 2024</p>
        </div>
      </div>

      <div className="prose prose-slate max-w-none">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 md:p-8 space-y-6">
          <section>
            <h2 className="text-xl font-semibold text-slate-800 mb-4">1. Acceptance of Terms</h2>
            <p className="text-slate-600">
              By accessing and using FindAm, you accept and agree to be bound by the terms and 
              provisions of this agreement. If you do not agree to abide by these terms, please 
              do not use this service.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-slate-800 mb-4">2. Use of Service</h2>
            <p className="text-slate-600 mb-4">
              FindAm provides a platform for users to post and browse classified advertisements. 
              You agree to use the service only for lawful purposes and in accordance with these terms.
            </p>
            <p className="text-slate-600">You agree NOT to:</p>
            <ul className="list-disc pl-6 mt-2 space-y-2 text-slate-600">
              <li>Post false, misleading, or fraudulent content</li>
              <li>Post illegal items or services</li>
              <li>Spam or harass other users</li>
              <li>Violate any applicable laws or regulations</li>
              <li>Attempt to gain unauthorized access to the platform</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-slate-800 mb-4">3. User Accounts</h2>
            <p className="text-slate-600">
              To post ads, you must create an account. You are responsible for maintaining the 
              confidentiality of your account information and for all activities under your account.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-slate-800 mb-4">4. Content Guidelines</h2>
            <p className="text-slate-600 mb-4">
              All ads must comply with our content guidelines:
            </p>
            <ul className="list-disc pl-6 space-y-2 text-slate-600">
              <li>Ads must be accurate and truthful</li>
              <li>Images must be relevant and appropriate</li>
              <li>Contact information must be valid</li>
              <li>Prices must be clearly stated</li>
              <li>No duplicate listings allowed</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-slate-800 mb-4">5. Payments</h2>
            <p className="text-slate-600">
              Paid ad plans are non-refundable once the ad has been activated. We accept MTN 
              Mobile Money and Orange Money payments. All prices are in CFA Francs.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-slate-800 mb-4">6. Liability and Fraud Protection</h2>
            <p className="text-slate-600 mb-4">
              FindAm acts as a platform connecting buyers and sellers. We are not responsible for:
            </p>
            <ul className="list-disc pl-6 space-y-2 text-slate-600 mb-4">
              <li>The quality or safety of items listed</li>
              <li>Transactions between users</li>
              <li>Disputes between buyers and sellers</li>
              <li>Any losses resulting from using the platform</li>
            </ul>
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 mt-4">
              <p className="text-red-800 font-semibold mb-2">⚠️ Fraud & Scam Disclaimer</p>
              <ul className="list-disc pl-6 space-y-2 text-red-700 text-sm">
                <li><strong>FindAm is NOT responsible for any scam or fraudulent activity carried out by vendors or users on the platform.</strong></li>
                <li><strong>Buyers are strongly advised to verify vendors before making any transaction.</strong> Meet in person when possible, inspect items before payment, and use secure payment methods.</li>
                <li><strong>If you suspect or experience a scam, report it immediately.</strong> Use the "Report User" or "Report Listing" buttons on posts and profiles so we can review and block the vendor account.</li>
                <li>Always be cautious of deals that seem too good to be true, requests for payment before viewing items, or sellers who refuse to meet in person.</li>
              </ul>
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-slate-800 mb-4">7. Termination</h2>
            <p className="text-slate-600">
              We reserve the right to terminate or suspend your account at any time for violations 
              of these terms or for any other reason at our discretion.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-slate-800 mb-4">8. Changes to Terms</h2>
            <p className="text-slate-600">
              We may update these terms from time to time. Continued use of the platform after 
              changes constitutes acceptance of the new terms.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-slate-800 mb-4">9. Contact</h2>
            <p className="text-slate-600">
              For questions about these terms, contact us at: <br />
              <a href="mailto:legal@findam.cm" className="text-emerald-600 hover:underline">
                legal@findam.cm
              </a>
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
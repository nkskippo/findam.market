import React from 'react';
import { Shield } from 'lucide-react';

export default function Privacy() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <div className="flex items-center gap-3 mb-8">
        <div className="p-3 bg-emerald-100 rounded-xl">
          <Shield className="w-6 h-6 text-emerald-600" />
        </div>
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Privacy Policy</h1>
          <p className="text-slate-500">Last updated: January 2024</p>
        </div>
      </div>

      <div className="prose prose-slate max-w-none">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 md:p-8 space-y-6">
          <section>
            <h2 className="text-xl font-semibold text-slate-800 mb-4">1. Information We Collect</h2>
            <p className="text-slate-600 mb-4">
              We collect information you provide directly to us, including:
            </p>
            <ul className="list-disc pl-6 space-y-2 text-slate-600">
              <li>Account information (name, email, phone number)</li>
              <li>Ad content (titles, descriptions, images, location)</li>
              <li>Payment information (phone numbers for mobile money)</li>
              <li>Communications with us</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-slate-800 mb-4">2. How We Use Your Information</h2>
            <p className="text-slate-600 mb-4">
              We use your information to:
            </p>
            <ul className="list-disc pl-6 space-y-2 text-slate-600">
              <li>Provide and improve our services</li>
              <li>Process transactions and payments</li>
              <li>Send service-related communications</li>
              <li>Prevent fraud and abuse</li>
              <li>Respond to your requests and inquiries</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-slate-800 mb-4">3. Information Sharing</h2>
            <p className="text-slate-600 mb-4">
              We do NOT sell your personal information. We may share your information:
            </p>
            <ul className="list-disc pl-6 space-y-2 text-slate-600">
              <li>With other users (ad contact information is visible to viewers)</li>
              <li>With service providers who assist our operations</li>
              <li>When required by law or to protect our rights</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-slate-800 mb-4">4. Data Security</h2>
            <p className="text-slate-600">
              We implement appropriate security measures to protect your personal information. 
              However, no method of transmission over the internet is 100% secure. We cannot 
              guarantee absolute security.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-slate-800 mb-4">5. Your Rights</h2>
            <p className="text-slate-600 mb-4">
              You have the right to:
            </p>
            <ul className="list-disc pl-6 space-y-2 text-slate-600">
              <li>Access your personal information</li>
              <li>Correct inaccurate information</li>
              <li>Delete your account and data</li>
              <li>Opt-out of marketing communications</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-slate-800 mb-4">6. Cookies</h2>
            <p className="text-slate-600">
              We use cookies and similar technologies to improve your experience, understand 
              usage patterns, and deliver relevant content. You can control cookies through 
              your browser settings.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-slate-800 mb-4">7. Children's Privacy</h2>
            <p className="text-slate-600">
              Our service is not intended for users under 18 years old. We do not knowingly 
              collect information from children.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-slate-800 mb-4">8. Changes to This Policy</h2>
            <p className="text-slate-600">
              We may update this privacy policy from time to time. We will notify you of any 
              changes by posting the new policy on this page.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-slate-800 mb-4">9. Contact Us</h2>
            <p className="text-slate-600">
              For privacy-related questions, contact us at: <br />
              <a href="mailto:privacy@findam.cm" className="text-emerald-600 hover:underline">
                privacy@findam.cm
              </a>
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { createPageUrl } from '@/utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { FileText, AlertCircle, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';

export default function TermsAcceptance() {
  const [user, setUser] = useState(null);
  const [showDialog, setShowDialog] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    checkTermsAcceptance();
  }, []);

  const checkTermsAcceptance = async () => {
    try {
      const u = await base44.auth.me();
      setUser(u);
      
      // Show dialog if terms not accepted
      if (!u.terms_accepted) {
        setShowDialog(true);
      }
    } catch (e) {
      // User not logged in, ignore
    }
  };

  const handleAccept = async () => {
    if (!accepted) return;
    
    setLoading(true);
    try {
      await base44.auth.updateMe({
        terms_accepted: true,
        terms_accepted_at: new Date().toISOString(),
        terms_version: 'v1.0'
      });
      
      toast.success('Terms accepted successfully! Welcome to FindAm.', {
        icon: <CheckCircle className="w-4 h-4" />,
        duration: 3000
      });
      
      setShowDialog(false);
    } catch (error) {
      console.error('Failed to accept terms:', error);
      toast.error('Failed to save acceptance. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDecline = () => {
    // Logout user if they decline
    base44.auth.logout();
  };

  if (!user || user.terms_accepted) return null;

  return (
    <Dialog open={showDialog} onOpenChange={() => {}}>
      <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col" hideClose>
        <DialogHeader className="flex-shrink-0">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center">
              <FileText className="w-6 h-6 text-emerald-600" />
            </div>
            <div>
              <DialogTitle className="text-xl">Terms and Conditions</DialogTitle>
              <p className="text-sm text-slate-500">Please read and accept to continue</p>
            </div>
          </div>
        </DialogHeader>

        <ScrollArea className="flex-1 min-h-0 rounded-lg border border-slate-200 p-6">
          <div className="space-y-4 text-sm text-slate-700">
            <h3 className="font-bold text-lg text-slate-800">Welcome to FindAm</h3>
            
            <p>
              By using FindAm, you agree to these terms and conditions. Please read them carefully.
            </p>

            <h4 className="font-semibold text-slate-800 mt-6">1. User Responsibilities</h4>
            <p>
              • You must provide accurate information when creating listings<br />
              • You are responsible for the content you post<br />
              • You must comply with all local laws and regulations<br />
              • You agree not to post fraudulent, misleading, or illegal content
            </p>

            <h4 className="font-semibold text-slate-800 mt-6">2. ID Verification</h4>
            <p>
              • All sellers must verify their identity with a government-issued ID<br />
              • Your ID information is stored securely and encrypted<br />
              • In cases of confirmed fraud, your ID may be shared with law enforcement<br />
              • Failure to verify ID may result in limited platform access
            </p>

            <h4 className="font-semibold text-slate-800 mt-6">3. Prohibited Activities</h4>
            <p>
              • Posting fake, counterfeit, or stolen goods<br />
              • Fraud, scams, or deceptive practices<br />
              • Harassment or abusive behavior<br />
              • Spamming or duplicate listings<br />
              • Impersonation or fake profiles
            </p>

            <h4 className="font-semibold text-slate-800 mt-6">4. Trust & Safety</h4>
            <p>
              • We use automated systems to detect suspicious activity<br />
              • Your trust score is calculated based on reviews, transactions, and reports<br />
              • Multiple fraud reports may result in account suspension<br />
              • We cooperate with authorities in investigating fraud cases
            </p>

            <h4 className="font-semibold text-slate-800 mt-6">5. Data & Privacy</h4>
            <p>
              • We collect and store information to improve your experience<br />
              • Your personal data is protected according to our Privacy Policy<br />
              • We may use analytics to track platform usage<br />
              • You can request data deletion by contacting support
            </p>

            <h4 className="font-semibold text-slate-800 mt-6">6. Legal Actions</h4>
            <p>
              • In cases of fraud, we will report to police with all evidence<br />
              • We maintain records of user activity for legal purposes<br />
              • You agree to cooperate in fraud investigations<br />
              • False reports may result in account suspension
            </p>

            <h4 className="font-semibold text-slate-800 mt-6">7. Account Termination</h4>
            <p>
              • We reserve the right to suspend or ban accounts for violations<br />
              • Banned users forfeit access to all platform features<br />
              • You may appeal account actions by contacting support
            </p>

            <h4 className="font-semibold text-slate-800 mt-6">8. Changes to Terms</h4>
            <p>
              • We may update these terms at any time<br />
              • Continued use of the platform constitutes acceptance of new terms<br />
              • Major changes will be communicated via email or notification
            </p>

            <div className="mt-6 p-4 bg-amber-50 border border-amber-200 rounded-lg">
              <div className="flex gap-2">
                <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-amber-800">
                  <strong>Important:</strong> By accepting these terms, you acknowledge that FindAm 
                  maintains a zero-tolerance policy for fraud and will cooperate with law enforcement 
                  to prosecute scammers to the fullest extent of the law.
                </p>
              </div>
            </div>
          </div>
        </ScrollArea>

        <DialogFooter className="flex-shrink-0 flex-col gap-3 sm:flex-col mt-4">
          <div className="flex items-start gap-3 p-4 bg-slate-50 rounded-lg w-full">
            <Checkbox 
              id="terms-accept" 
              checked={accepted} 
              onCheckedChange={setAccepted}
              className="mt-1"
            />
            <label 
              htmlFor="terms-accept" 
              className="text-sm text-slate-700 cursor-pointer leading-relaxed"
            >
              I have read and agree to the Terms and Conditions. I understand that FindAm 
              requires ID verification and will report fraud cases to authorities.
            </label>
          </div>

          <div className="flex gap-2 w-full">
            <Button 
              variant="outline" 
              onClick={handleDecline}
              className="flex-1"
            >
              Decline & Logout
            </Button>
            <Button 
              onClick={handleAccept}
              disabled={!accepted || loading}
              className="flex-1 bg-emerald-600 hover:bg-emerald-700"
            >
              {loading ? 'Accepting...' : 'Accept & Continue'}
            </Button>
          </div>

          <p className="text-xs text-center text-slate-500 w-full">
            Need help? Contact us at{' '}
            <a href={createPageUrl('Contact')} className="text-emerald-600 hover:underline">
              support
            </a>
          </p>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
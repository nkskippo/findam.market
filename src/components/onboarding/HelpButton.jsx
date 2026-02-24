import React, { useState } from 'react';
import { HelpCircle, X, Phone, MessageCircle, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';

export default function HelpButton() {
  const [open, setOpen] = useState(false);

  return (
    <div className="fixed bottom-40 right-6 md:bottom-22 z-40">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            size="sm"
            className="rounded-full w-11 h-11 shadow-lg bg-emerald-600 hover:bg-emerald-700"
          >
            {open ? (
              <X className="w-5 h-5" />
            ) : (
              <HelpCircle className="w-5 h-5" />
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-80">
          <div className="space-y-4">
            <div>
              <h3 className="font-semibold text-slate-800 mb-1">Need Help?</h3>
              <p className="text-sm text-slate-600">We're here to assist you!</p>
            </div>

            <div className="space-y-2">
              <Link to={createPageUrl('CustomerSupport')} onClick={() => setOpen(false)}>
                <Button variant="outline" className="w-full justify-start" size="sm">
                  <MessageCircle className="w-4 h-4 mr-2" />
                  Open Support Chat
                </Button>
              </Link>

              <a
                href="https://wa.me/14075755460"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setOpen(false)}
              >
                <Button variant="outline" className="w-full justify-start" size="sm">
                  <Phone className="w-4 h-4 mr-2 text-green-600" />
                  WhatsApp Support
                </Button>
              </a>

              <a
                href="mailto:support@findam.market"
                onClick={() => setOpen(false)}
              >
                <Button variant="outline" className="w-full justify-start" size="sm">
                  <Mail className="w-4 h-4 mr-2" />
                  Email Us
                </Button>
              </a>
            </div>

            <div className="pt-3 border-t">
              <p className="text-xs text-slate-500 mb-2">Quick Start:</p>
              <Button
                onClick={() => {
                  base44.auth.redirectToLogin(createPageUrl('PostAd'));
                  setOpen(false);
                }}
                className="w-full bg-emerald-600 hover:bg-emerald-700"
                size="sm"
              >
                Create Free Account
              </Button>
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
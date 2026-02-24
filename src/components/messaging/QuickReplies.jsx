import React from 'react';
import { Button } from '@/components/ui/button';
import { MessageSquare } from 'lucide-react';

const quickReplies = [
  "Hello! Thanks for your interest. How can I help?",
  "The item is still available!",
  "Yes, the price is negotiable. What's your offer?",
  "The price is firm, sorry.",
  "Can we meet at [location]?",
  "When would be a good time for you to view it?",
  "I can send more photos if needed.",
  "Payment via MTN MoMo or Orange Money is fine.",
  "Thank you! Looking forward to hearing from you."
];

export default function QuickReplies({ onSelect, visible }) {
  if (!visible) return null;

  return (
    <div className="border-t border-slate-200 p-3 bg-slate-50">
      <div className="flex items-center gap-2 mb-2">
        <MessageSquare className="w-4 h-4 text-slate-500" />
        <span className="text-xs font-medium text-slate-600">Quick Replies</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {quickReplies.map((reply, index) => (
          <Button
            key={index}
            variant="outline"
            size="sm"
            onClick={() => onSelect(reply)}
            className="text-xs h-7 bg-white hover:bg-emerald-50 hover:text-emerald-600 hover:border-emerald-300"
          >
            {reply}
          </Button>
        ))}
      </div>
    </div>
  );
}
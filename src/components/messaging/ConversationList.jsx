import React from 'react';
import { formatDistanceToNow } from 'date-fns';
import { MessageCircle, User } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export default function ConversationList({ conversations, currentUserId, onSelect, selectedId }) {
  if (conversations.length === 0) {
    return (
      <div className="text-center py-12">
        <MessageCircle className="w-12 h-12 text-slate-300 mx-auto mb-3" />
        <p className="text-slate-500">No conversations yet</p>
      </div>
    );
  }

  return (
    <div className="divide-y divide-slate-100">
      {conversations.map((conv) => {
        const isBuyer = conv.buyer_id === currentUserId;
        const otherUserName = isBuyer ? conv.seller_name : conv.buyer_name;
        const unreadCount = isBuyer ? conv.unread_count_buyer : conv.unread_count_seller;
        const isSelected = selectedId === conv.id;

        return (
          <button
            key={conv.id}
            onClick={() => onSelect(conv)}
            className={`w-full text-left p-4 hover:bg-slate-50 transition-colors ${
              isSelected ? 'bg-emerald-50 border-l-4 border-emerald-600' : ''
            }`}
          >
            <div className="flex items-start gap-3">
              {isBuyer && conv.seller_profile_picture ? (
                <img
                  src={conv.seller_profile_picture}
                  alt={otherUserName}
                  className="w-10 h-10 rounded-full object-cover flex-shrink-0"
                />
              ) : !isBuyer && conv.buyer_profile_picture ? (
                <img
                  src={conv.buyer_profile_picture}
                  alt={otherUserName}
                  className="w-10 h-10 rounded-full object-cover flex-shrink-0"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
                  <User className="w-5 h-5 text-emerald-600" />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <p className={`font-medium truncate ${unreadCount > 0 ? 'text-slate-900' : 'text-slate-800'}`}>
                    {otherUserName}
                  </p>
                  {unreadCount > 0 && (
                    <Badge className="bg-red-500 text-white px-2 py-0.5 text-xs font-bold animate-pulse">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </Badge>
                  )}
                </div>
                <p className="text-sm text-emerald-600 truncate mb-1">{conv.ad_title}</p>
                <p className={`text-sm truncate ${unreadCount > 0 ? 'text-slate-900 font-medium' : 'text-slate-500'}`}>
                  {conv.last_message}
                </p>
                {conv.last_message_time && (
                  <p className="text-xs text-slate-400 mt-1">
                    {formatDistanceToNow(new Date(conv.last_message_time), { addSuffix: true })}
                  </p>
                )}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Loader2, MessageCircle } from 'lucide-react';
import ConversationList from '@/components/messaging/ConversationList';
import ChatWindow from '@/components/messaging/ChatWindow';
import { useLanguage } from '@/components/language/LanguageProvider';
import { useQueryClient } from '@tanstack/react-query';

export default function Messages() {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const urlParams = new URLSearchParams(window.location.search);
  const conversationIdFromUrl = urlParams.get('conversation');
  
  const [currentUser, setCurrentUser] = useState(null);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [showChat, setShowChat] = useState(false);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const u = await base44.auth.me();
      setCurrentUser(u);
    } catch (e) {
      base44.auth.redirectToLogin(window.location.href);
    }
  };

  const { data: conversations = [], isLoading: loadingConvs } = useQuery({
    queryKey: ['conversations', currentUser?.id],
    queryFn: async () => {
      const buyerConvs = await base44.entities.Conversation.filter(
        { buyer_id: currentUser.id },
        '-last_message_time'
      );
      const sellerConvs = await base44.entities.Conversation.filter(
        { seller_id: currentUser.id },
        '-last_message_time'
      );
      
      // Merge and sort
      const all = [...buyerConvs, ...sellerConvs];
      return all.sort((a, b) => {
        const timeA = a.last_message_time ? new Date(a.last_message_time) : new Date(a.created_date);
        const timeB = b.last_message_time ? new Date(b.last_message_time) : new Date(b.created_date);
        return timeB - timeA;
      });
    },
    enabled: !!currentUser
  });

  const { data: messages = [] } = useQuery({
    queryKey: ['messages', selectedConversation?.id],
    queryFn: () => base44.entities.Message.filter(
      { conversation_id: selectedConversation.id },
      'created_date'
    ),
    enabled: !!selectedConversation
  });

  // Real-time subscription for new messages
  useEffect(() => {
    if (!selectedConversation) return;

    const unsubscribe = base44.entities.Message.subscribe((event) => {
      if (event.type === 'create' && event.data.conversation_id === selectedConversation.id) {
        queryClient.invalidateQueries({ queryKey: ['messages', selectedConversation.id] });
        queryClient.invalidateQueries({ queryKey: ['conversations'] });
        
        // Play notification sound for incoming messages
        if (event.data.sender_id !== currentUser?.id) {
          const audio = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBTGH0fPTgjMGHm7A7+OZSA0PVKzn77BfGgdBmer0u24fBi6Cy/LYiDcKGWi77eeaTRAMUKfj8LZjHAY4kdfy');
          audio.volume = 0.3;
          audio.play().catch(() => {});
        }
      }
    });

    return unsubscribe;
  }, [selectedConversation, currentUser]);

  // Select conversation from URL
  useEffect(() => {
    if (conversationIdFromUrl && conversations.length > 0) {
      const conv = conversations.find(c => c.id === conversationIdFromUrl);
      if (conv) {
        setSelectedConversation(conv);
        setShowChat(true);
      }
    }
  }, [conversationIdFromUrl, conversations]);

  const handleSelectConversation = (conv) => {
    setSelectedConversation(conv);
    setShowChat(true);
  };

  const handleBack = () => {
    setShowChat(false);
    setSelectedConversation(null);
  };

  if (!currentUser || loadingConvs) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <h1 className="text-2xl md:text-3xl font-bold text-slate-800 mb-6">{t('messages')}</h1>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden" style={{ height: '600px' }}>
        <div className="grid md:grid-cols-[350px_1fr] h-full">
          {/* Conversations list */}
          <div className={`border-r border-slate-200 overflow-y-auto ${showChat ? 'hidden md:block' : ''}`}>
            <ConversationList
              conversations={conversations}
              currentUserId={currentUser.id}
              onSelect={handleSelectConversation}
              selectedId={selectedConversation?.id}
            />
          </div>

          {/* Chat window */}
          <div className={`${!showChat ? 'hidden md:flex' : 'flex'} flex-col`}>
            {selectedConversation ? (
              <ChatWindow
                conversation={selectedConversation}
                messages={messages}
                currentUserId={currentUser.id}
                onBack={handleBack}
              />
            ) : (
              <div className="flex items-center justify-center h-full text-center">
                <div>
                  <MessageCircle className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                  <p className="text-slate-500">Select a conversation to start chatting</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
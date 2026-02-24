import React, { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Send, Loader2, ArrowLeft, Paperclip, X, FileText, Image as ImageIcon, Check, CheckCheck, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { formatDistanceToNow } from 'date-fns';
import { toast } from 'sonner';
import QuickReplies from './QuickReplies';

export default function ChatWindow({ conversation, messages, currentUserId, onBack }) {
  const [newMessage, setNewMessage] = useState('');
  const [attachments, setAttachments] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [showQuickReplies, setShowQuickReplies] = useState(false);
  const messagesEndRef = useRef(null);
  const queryClient = useQueryClient();
  const fileInputRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  
  const isSeller = conversation.seller_id === currentUserId;

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    // Mark messages as read
    const markAsRead = async () => {
      const unreadMessages = messages.filter(
        m => m.receiver_id === currentUserId && !m.read
      );
      
      for (const msg of unreadMessages) {
        await base44.entities.Message.update(msg.id, { 
          read: true,
          read_at: new Date().toISOString()
        });
      }

      if (unreadMessages.length > 0) {
        // Update conversation unread count
        const isBuyer = conversation.buyer_id === currentUserId;
        await base44.entities.Conversation.update(conversation.id, {
          [isBuyer ? 'unread_count_buyer' : 'unread_count_seller']: 0
        });
        queryClient.invalidateQueries({ queryKey: ['conversations'] });
      }
    };

    if (messages.length > 0) {
      markAsRead();
    }
  }, [messages, currentUserId, conversation]);

  // Real-time typing indicator subscription
  useEffect(() => {
    const unsubscribe = base44.entities.Conversation.subscribe((event) => {
      if (event.type === 'update' && event.data.id === conversation.id) {
        const isBuyer = conversation.buyer_id === currentUserId;
        const otherUserTyping = isBuyer ? event.data.seller_typing : event.data.buyer_typing;
        setIsTyping(otherUserTyping);
      }
    });

    return unsubscribe;
  }, [conversation, currentUserId]);

  // Handle typing indicator
  const handleTyping = async () => {
    const isBuyer = conversation.buyer_id === currentUserId;
    
    // Set typing to true
    await base44.entities.Conversation.update(conversation.id, {
      [isBuyer ? 'buyer_typing' : 'seller_typing']: true,
      typing_updated_at: new Date().toISOString()
    });

    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Set typing to false after 3 seconds of no activity
    typingTimeoutRef.current = setTimeout(async () => {
      await base44.entities.Conversation.update(conversation.id, {
        [isBuyer ? 'buyer_typing' : 'seller_typing']: false
      });
    }, 3000);
  };

  const handleFileSelect = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    setUploading(true);
    try {
      const uploadedUrls = [];
      for (const file of files) {
        const { file_url } = await base44.integrations.Core.UploadFile({ file });
        uploadedUrls.push(file_url);
      }
      setAttachments([...attachments, ...uploadedUrls]);
      toast.success('Files attached');
    } catch (error) {
      toast.error('Failed to upload files');
    } finally {
      setUploading(false);
    }
  };

  const removeAttachment = (index) => {
    setAttachments(attachments.filter((_, i) => i !== index));
  };

  const sendMessageMutation = useMutation({
    mutationFn: async ({ messageData, conversationData, notificationData }) => {
      // Create message
      const newMsg = await base44.entities.Message.create(messageData);

      // Update conversation
      await base44.entities.Conversation.update(conversation.id, conversationData);

      // Create notification for receiver
      await base44.entities.Notification.create(notificationData);

      // Send push notification
      try {
        await base44.functions.invoke('notifyNewMessage', {
          receiverId: messageData.receiver_id,
          senderName: messageData.sender_name,
          message: messageData.message,
          adTitle: conversation.ad_title,
          conversationId: conversation.id
        });
      } catch (e) {
        console.error('Push notification failed:', e);
      }

      return newMsg;
    },
    onMutate: async () => {
      if (!newMessage.trim() && attachments.length === 0) return;

      // Cancel outgoing queries
      await queryClient.cancelQueries({ queryKey: ['messages', conversation.id] });
      
      const previousMessages = queryClient.getQueryData(['messages', conversation.id]);
      
      const isBuyer = conversation.buyer_id === currentUserId;
      const receiverId = isBuyer ? conversation.seller_id : conversation.buyer_id;

      // Determine attachment type
      let attachmentType = null;
      if (attachments.length > 0) {
        const firstUrl = attachments[0].toLowerCase();
        if (firstUrl.match(/\.(jpg|jpeg|png|gif|webp)$/)) {
          attachmentType = 'image';
        } else {
          attachmentType = 'document';
        }
      }

      const optimisticMessage = {
        id: `temp-${Date.now()}`,
        conversation_id: conversation.id,
        sender_id: currentUserId,
        sender_name: isBuyer ? conversation.buyer_name : conversation.seller_name,
        receiver_id: receiverId,
        message: newMessage.trim() || (attachments.length > 0 ? '📎 Attachment' : ''),
        attachments: attachments.length > 0 ? attachments : undefined,
        attachment_type: attachmentType,
        read: false,
        created_date: new Date().toISOString(),
        _optimistic: true
      };

      // Optimistically update cache
      queryClient.setQueryData(['messages', conversation.id], (old = []) => 
        [...old, optimisticMessage]
      );

      const lastMsg = newMessage.trim() || (attachments.length > 0 ? '📎 Attachment' : '');
      
      // Prepare data for mutation
      const messageData = {
        conversation_id: conversation.id,
        sender_id: currentUserId,
        sender_name: isBuyer ? conversation.buyer_name : conversation.seller_name,
        receiver_id: receiverId,
        message: optimisticMessage.message,
        attachments: optimisticMessage.attachments,
        attachment_type: attachmentType
      };

      const conversationData = {
        last_message: lastMsg,
        last_message_time: new Date().toISOString(),
        [isBuyer ? 'unread_count_seller' : 'unread_count_buyer']: 
          (isBuyer ? conversation.unread_count_seller : conversation.unread_count_buyer) + 1,
        [isBuyer ? 'buyer_typing' : 'seller_typing']: false
      };

      const notificationData = {
        user_id: receiverId,
        type: 'message',
        title: '💬 New Message',
        message: `${isBuyer ? conversation.buyer_name : conversation.seller_name} sent you a message about "${conversation.ad_title}"`,
        link: `/Messages?conversation=${conversation.id}`,
        related_id: conversation.id
      };

      return { previousMessages, messageData, conversationData, notificationData };
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['messages'] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      setNewMessage('');
      setAttachments([]);
    },
    onError: (error, variables, context) => {
      // Rollback optimistic update
      if (context?.previousMessages) {
        queryClient.setQueryData(['messages', conversation.id], context.previousMessages);
      }
      toast.error('Failed to send message');
    }
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!newMessage.trim() && attachments.length === 0) return;
    
    const context = sendMessageMutation.mutate();
    if (context) {
      sendMessageMutation.mutate({
        messageData: context.messageData,
        conversationData: context.conversationData,
        notificationData: context.notificationData
      });
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-3 p-4 border-b border-slate-200 bg-white">
        <Button variant="ghost" size="icon" onClick={onBack} className="md:hidden">
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div className="flex-1">
          <h3 className="font-semibold text-slate-800">
            {conversation.buyer_id === currentUserId ? conversation.seller_name : conversation.buyer_name}
          </h3>
          <p className="text-sm text-emerald-600">{conversation.ad_title}</p>
          {isTyping && (
            <p className="text-xs text-slate-500 italic">typing...</p>
          )}
        </div>
        {isSeller && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowQuickReplies(!showQuickReplies)}
            className="gap-2"
          >
            <Zap className="w-4 h-4" />
            Quick Reply
          </Button>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50">
        {messages.map((msg) => {
          const isOwn = msg.sender_id === currentUserId;
          return (
            <div key={msg.id} className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[70%] ${isOwn ? 'order-2' : 'order-1'}`}>
                <div
                  className={`rounded-2xl px-4 py-2 ${
                    isOwn
                      ? 'bg-emerald-600 text-white'
                      : 'bg-white border border-slate-200 text-slate-800'
                  }`}
                >
                  {msg.attachments && msg.attachments.length > 0 && (
                    <div className="mb-2 space-y-2">
                      {msg.attachment_type === 'image' ? (
                        msg.attachments.map((url, idx) => (
                          <a key={idx} href={url} target="_blank" rel="noopener noreferrer">
                            <img 
                              src={url} 
                              alt="Attachment" 
                              className="rounded-lg max-w-full max-h-64 object-cover cursor-pointer hover:opacity-90"
                            />
                          </a>
                        ))
                      ) : (
                        msg.attachments.map((url, idx) => (
                          <a 
                            key={idx}
                            href={url} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className={`flex items-center gap-2 p-2 rounded ${
                              isOwn ? 'bg-emerald-700' : 'bg-slate-100'
                            }`}
                          >
                            <FileText className="w-4 h-4" />
                            <span className="text-xs truncate">Document {idx + 1}</span>
                          </a>
                        ))
                      )}
                    </div>
                  )}
                  {msg.message && msg.message !== '📎 Attachment' && (
                    <p className="text-sm whitespace-pre-wrap break-words">{msg.message}</p>
                  )}
                </div>
                <div className={`flex items-center gap-1 mt-1 ${isOwn ? 'justify-end' : 'justify-start'}`}>
                  <p className="text-xs text-slate-400">
                    {formatDistanceToNow(new Date(msg.created_date), { addSuffix: true })}
                  </p>
                  {isOwn && (
                    msg.read ? (
                      <CheckCheck className="w-3 h-3 text-emerald-600" title="Read" />
                    ) : (
                      <Check className="w-3 h-3 text-slate-400" title="Sent" />
                    )
                  )}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick Replies */}
      <QuickReplies 
        visible={showQuickReplies && isSeller}
        onSelect={(reply) => {
          setNewMessage(reply);
          setShowQuickReplies(false);
        }}
      />

      {/* Input */}
      <form onSubmit={handleSubmit} className="p-4 border-t border-slate-200 bg-white">
        {attachments.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-2">
            {attachments.map((url, idx) => (
              <div key={idx} className="relative group">
                {url.match(/\.(jpg|jpeg|png|gif|webp)$/i) ? (
                  <div className="relative w-20 h-20">
                    <img 
                      src={url} 
                      alt="Preview" 
                      className="w-full h-full object-cover rounded-lg border border-slate-200"
                    />
                    <button
                      type="button"
                      onClick={() => removeAttachment(idx)}
                      className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 px-3 py-2 bg-slate-100 rounded-lg border border-slate-200">
                    <FileText className="w-4 h-4 text-slate-500" />
                    <span className="text-xs text-slate-600">Document</span>
                    <button
                      type="button"
                      onClick={() => removeAttachment(idx)}
                      className="ml-2"
                    >
                      <X className="w-4 h-4 text-slate-400 hover:text-red-500" />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
        <div className="flex gap-2">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*,.pdf,.doc,.docx"
            onChange={handleFileSelect}
            className="hidden"
          />
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
          >
            {uploading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Paperclip className="w-5 h-5" />
            )}
          </Button>
          <Textarea
            value={newMessage}
            onChange={(e) => {
              setNewMessage(e.target.value);
              handleTyping();
            }}
            onKeyPress={handleKeyPress}
            placeholder="Type your message..."
            className="flex-1 min-h-[44px] max-h-32 resize-none"
            rows={1}
          />
          <Button
            type="submit"
            disabled={(!newMessage.trim() && attachments.length === 0) || sendMessageMutation.isPending}
            className="bg-emerald-600 hover:bg-emerald-700 px-4"
          >
            {sendMessageMutation.isPending ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Send className="w-5 h-5" />
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
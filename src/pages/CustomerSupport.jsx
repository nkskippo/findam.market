import React, { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Send, Paperclip, MessageCircle, CheckCircle, Clock, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import moment from 'moment';
import { useLanguage } from '@/components/language/LanguageProvider';
import { checkRateLimit, checkSpamContent } from '@/components/utils/SpamProtection';

const statusConfig = {
  open: { label: 'Open', color: 'bg-blue-100 text-blue-700', icon: Clock },
  in_progress: { label: 'In Progress', color: 'bg-yellow-100 text-yellow-700', icon: AlertCircle },
  resolved: { label: 'Resolved', color: 'bg-green-100 text-green-700', icon: CheckCircle },
  closed: { label: 'Closed', color: 'bg-slate-100 text-slate-700', icon: CheckCircle }
};

export default function CustomerSupport() {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const messagesEndRef = useRef(null);
  const [user, setUser] = useState(null);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [newMessage, setNewMessage] = useState('');
  const [showNewTicket, setShowNewTicket] = useState(false);
  const [newTicketData, setNewTicketData] = useState({
    subject: '',
    category: 'general',
    message: ''
  });

  useEffect(() => {
    checkAuth();
  }, []);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [selectedTicket]);

  const checkAuth = async () => {
    try {
      const u = await base44.auth.me();
      setUser(u);
    } catch (e) {
      base44.auth.redirectToLogin(window.location.href);
    }
  };

  const { data: tickets = [] } = useQuery({
    queryKey: ['support-tickets', user?.id],
    queryFn: () => base44.entities.SupportTicket.filter({ user_id: user.id }, '-last_message_time'),
    enabled: !!user,
    refetchInterval: 15000,
    refetchOnWindowFocus: false
  });

  const { data: messages = [] } = useQuery({
    queryKey: ['support-messages', selectedTicket?.id],
    queryFn: () => base44.entities.SupportMessage.filter({ ticket_id: selectedTicket.id }, 'created_date'),
    enabled: !!selectedTicket,
    refetchInterval: 10000,
    refetchOnWindowFocus: false
  });

  const createTicketMutation = useMutation({
    mutationFn: async (data) => {
      const ticket = await base44.entities.SupportTicket.create({
        user_id: user.id,
        user_name: user.full_name,
        user_email: user.email,
        subject: data.subject,
        category: data.category,
        status: 'open',
        last_message: data.message.substring(0, 100),
        last_message_time: new Date().toISOString(),
        unread_admin: 1
      });

      await base44.entities.SupportMessage.create({
        ticket_id: ticket.id,
        sender_id: user.id,
        sender_name: user.full_name,
        sender_role: 'user',
        message: data.message
      });

      return ticket;
    },
    onSuccess: (ticket) => {
      queryClient.invalidateQueries({ queryKey: ['support-tickets'] });
      setShowNewTicket(false);
      setNewTicketData({ subject: '', category: 'general', message: '' });
      setSelectedTicket(ticket);
      toast.success('Support ticket created');
    }
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (message) => {
      await base44.entities.SupportMessage.create({
        ticket_id: selectedTicket.id,
        sender_id: user.id,
        sender_name: user.full_name,
        sender_role: 'user',
        message
      });

      await base44.entities.SupportTicket.update(selectedTicket.id, {
        last_message: message.substring(0, 100),
        last_message_time: new Date().toISOString(),
        unread_admin: (selectedTicket.unread_admin || 0) + 1,
        unread_user: 0
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['support-messages'] });
      queryClient.invalidateQueries({ queryKey: ['support-tickets'] });
      setNewMessage('');
    }
  });

  const handleCreateTicket = () => {
    if (!newTicketData.subject || !newTicketData.message) {
      toast.error(t('formError') || 'Please fill in all fields');
      return;
    }
    
    // Spam check
    if (!checkSpamContent(newTicketData.subject + ' ' + newTicketData.message)) {
      toast.error('Message contains spam patterns. Please revise your content.');
      return;
    }
    
    // Rate limiting
    if (!checkRateLimit('create_ticket', user.id, 3, 600000)) { // Max 3 tickets per 10 minutes
      toast.error('Too many ticket submissions. Please wait before creating another.');
      return;
    }
    
    createTicketMutation.mutate(newTicketData);
  };

  const handleSendMessage = () => {
    if (!newMessage.trim()) return;
    
    // Spam check
    if (!checkSpamContent(newMessage)) {
      toast.error('Message contains spam patterns.');
      return;
    }
    
    sendMessageMutation.mutate(newMessage);
  };

  if (!user) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <div className="animate-spin w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full mx-auto" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl md:text-3xl font-bold text-slate-800 mb-2">Customer Support</h1>
        <p className="text-slate-600">Get help from our support team</p>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {/* Tickets List */}
        <div className="md:col-span-1 bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="p-4 border-b border-slate-200">
            <Button
              onClick={() => setShowNewTicket(true)}
              className="w-full bg-emerald-600 hover:bg-emerald-700"
            >
              <MessageCircle className="w-4 h-4 mr-2" />
              New Support Ticket
            </Button>
          </div>

          <div className="overflow-y-auto max-h-[600px]">
            {tickets.length === 0 ? (
              <div className="p-8 text-center text-slate-500">
                <MessageCircle className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                <p className="text-sm">No tickets yet</p>
              </div>
            ) : (
              tickets.map((ticket) => {
                const config = statusConfig[ticket.status];
                return (
                  <div
                    key={ticket.id}
                    onClick={() => setSelectedTicket(ticket)}
                    className={`p-4 border-b border-slate-100 cursor-pointer transition-colors ${
                      selectedTicket?.id === ticket.id ? 'bg-emerald-50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="font-medium text-slate-800 line-clamp-1">{ticket.subject}</h3>
                      {ticket.unread_user > 0 && (
                        <Badge className="bg-red-500 text-white text-xs">
                          {ticket.unread_user}
                        </Badge>
                      )}
                    </div>
                    <Badge className={`${config.color} text-xs mb-2`}>
                      {config.label}
                    </Badge>
                    <p className="text-xs text-slate-500 line-clamp-2 mb-1">{ticket.last_message}</p>
                    <p className="text-xs text-slate-400">
                      {moment(ticket.last_message_time || ticket.created_date).fromNow()}
                    </p>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Chat Area */}
        <div className="md:col-span-2 bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col h-[600px]">
          {showNewTicket ? (
            <div className="flex-1 flex flex-col">
              <div className="p-4 border-b border-slate-200 flex items-center justify-between">
                <h2 className="font-semibold text-slate-800">New Support Ticket</h2>
                <Button variant="ghost" size="sm" onClick={() => setShowNewTicket(false)}>
                  <ArrowLeft className="w-4 h-4" />
                </Button>
              </div>
              <div className="flex-1 p-6 space-y-4 overflow-y-auto">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Subject *</label>
                  <Input
                    value={newTicketData.subject}
                    onChange={(e) => setNewTicketData({ ...newTicketData, subject: e.target.value })}
                    placeholder="Brief description of your issue"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Category *</label>
                  <Select value={newTicketData.category} onValueChange={(value) => setNewTicketData({ ...newTicketData, category: value })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="general">General Inquiry</SelectItem>
                      <SelectItem value="technical">Technical Issue</SelectItem>
                      <SelectItem value="billing">Billing & Payments</SelectItem>
                      <SelectItem value="account">Account Issue</SelectItem>
                      <SelectItem value="ads">Ad Related</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Message *</label>
                  <Textarea
                    value={newTicketData.message}
                    onChange={(e) => setNewTicketData({ ...newTicketData, message: e.target.value })}
                    placeholder="Describe your issue in detail..."
                    rows={8}
                  />
                </div>
                <Button
                  onClick={handleCreateTicket}
                  disabled={createTicketMutation.isPending}
                  className="w-full bg-emerald-600 hover:bg-emerald-700"
                >
                  {createTicketMutation.isPending ? 'Creating...' : 'Create Ticket'}
                </Button>
              </div>
            </div>
          ) : selectedTicket ? (
            <>
              <div className="p-4 border-b border-slate-200">
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="font-semibold text-slate-800">{selectedTicket.subject}</h2>
                    <p className="text-xs text-slate-500 mt-1">Ticket #{selectedTicket.id.slice(0, 8)}</p>
                  </div>
                  <Badge className={statusConfig[selectedTicket.status].color}>
                    {statusConfig[selectedTicket.status].label}
                  </Badge>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.map((msg) => {
                  const isUser = msg.sender_role === 'user';
                  return (
                    <div key={msg.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[70%] ${isUser ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-800'} rounded-2xl px-4 py-3`}>
                        <p className="text-sm font-medium mb-1">{msg.sender_name}</p>
                        <p className="text-sm whitespace-pre-wrap">{msg.message}</p>
                        <p className={`text-xs mt-2 ${isUser ? 'text-emerald-100' : 'text-slate-500'}`}>
                          {moment(msg.created_date).format('MMM D, h:mm A')}
                        </p>
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              {selectedTicket.status !== 'closed' && (
                <div className="p-4 border-t border-slate-200">
                  <div className="flex gap-2">
                    <Input
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && !e.shiftKey && handleSendMessage()}
                      placeholder="Type your message..."
                      className="flex-1"
                    />
                    <Button
                      onClick={handleSendMessage}
                      disabled={!newMessage.trim() || sendMessageMutation.isPending}
                      className="bg-emerald-600 hover:bg-emerald-700"
                    >
                      <Send className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-slate-400">
              <div className="text-center">
                <MessageCircle className="w-16 h-16 mx-auto mb-4 text-slate-300" />
                <p>Select a ticket or create a new one</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
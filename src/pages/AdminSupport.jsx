import React, { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Send, MessageCircle, CheckCircle, Clock, AlertCircle, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import moment from 'moment';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';

const statusConfig = {
  open: { label: 'Open', color: 'bg-blue-100 text-blue-700', icon: Clock },
  in_progress: { label: 'In Progress', color: 'bg-yellow-100 text-yellow-700', icon: AlertCircle },
  resolved: { label: 'Resolved', color: 'bg-green-100 text-green-700', icon: CheckCircle },
  closed: { label: 'Closed', color: 'bg-slate-100 text-slate-700', icon: CheckCircle }
};

export default function AdminSupport() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const messagesEndRef = useRef(null);
  const [user, setUser] = useState(null);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [newMessage, setNewMessage] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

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
      if (u.role !== 'admin') {
        navigate(createPageUrl('Home'));
        return;
      }
      setUser(u);
    } catch (e) {
      base44.auth.redirectToLogin(window.location.href);
    }
  };

  const { data: allTickets = [] } = useQuery({
    queryKey: ['admin-support-tickets'],
    queryFn: () => base44.entities.SupportTicket.list('-last_message_time'),
    enabled: !!user,
    refetchInterval: 15000,
    refetchOnWindowFocus: false
  });

  const tickets = statusFilter === 'all' 
    ? allTickets 
    : allTickets.filter(t => t.status === statusFilter);

  const { data: messages = [] } = useQuery({
    queryKey: ['admin-support-messages', selectedTicket?.id],
    queryFn: () => base44.entities.SupportMessage.filter({ ticket_id: selectedTicket.id }, 'created_date'),
    enabled: !!selectedTicket,
    refetchInterval: 10000,
    refetchOnWindowFocus: false
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (message) => {
      await base44.entities.SupportMessage.create({
        ticket_id: selectedTicket.id,
        sender_id: user.id,
        sender_name: user.full_name,
        sender_role: 'admin',
        message
      });

      await base44.entities.SupportTicket.update(selectedTicket.id, {
        last_message: message.substring(0, 100),
        last_message_time: new Date().toISOString(),
        unread_user: (selectedTicket.unread_user || 0) + 1,
        unread_admin: 0
      });

      await base44.entities.Notification.create({
        user_id: selectedTicket.user_id,
        type: 'message',
        title: '💬 Support Reply',
        message: `Support team replied to your ticket: ${selectedTicket.subject}`,
        link: '/CustomerSupport'
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-support-messages'] });
      queryClient.invalidateQueries({ queryKey: ['admin-support-tickets'] });
      setNewMessage('');
    }
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ ticketId, status }) => base44.entities.SupportTicket.update(ticketId, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-support-tickets'] });
      toast.success('Ticket status updated');
    }
  });

  const handleSendMessage = () => {
    if (!newMessage.trim()) return;
    sendMessageMutation.mutate(newMessage);
  };

  if (!user) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <div className="animate-spin w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full mx-auto" />
      </div>
    );
  }

  const openCount = allTickets.filter(t => t.status === 'open').length;
  const inProgressCount = allTickets.filter(t => t.status === 'in_progress').length;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl md:text-3xl font-bold text-slate-800 mb-2">Support Tickets</h1>
        <div className="flex gap-2">
          <Badge className="bg-blue-500 text-white">{openCount} Open</Badge>
          <Badge className="bg-yellow-500 text-white">{inProgressCount} In Progress</Badge>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {/* Tickets List */}
        <div className="md:col-span-1 bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="p-4 border-b border-slate-200">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Tickets</SelectItem>
                <SelectItem value="open">Open</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="resolved">Resolved</SelectItem>
                <SelectItem value="closed">Closed</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="overflow-y-auto max-h-[600px]">
            {tickets.length === 0 ? (
              <div className="p-8 text-center text-slate-500">
                <MessageCircle className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                <p className="text-sm">No tickets</p>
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
                      {ticket.unread_admin > 0 && (
                        <Badge className="bg-red-500 text-white text-xs">
                          {ticket.unread_admin}
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-2 mb-2">
                      <User className="w-3 h-3 text-slate-400" />
                      <span className="text-xs text-slate-600">{ticket.user_name}</span>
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
          {selectedTicket ? (
            <>
              <div className="p-4 border-b border-slate-200">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h2 className="font-semibold text-slate-800">{selectedTicket.subject}</h2>
                    <p className="text-xs text-slate-500 mt-1">
                      {selectedTicket.user_name} ({selectedTicket.user_email})
                    </p>
                  </div>
                  <Badge className={statusConfig[selectedTicket.status].color}>
                    {statusConfig[selectedTicket.status].label}
                  </Badge>
                </div>
                <Select 
                  value={selectedTicket.status} 
                  onValueChange={(status) => updateStatusMutation.mutate({ ticketId: selectedTicket.id, status })}
                >
                  <SelectTrigger className="w-48">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="open">Open</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="resolved">Resolved</SelectItem>
                    <SelectItem value="closed">Closed</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.map((msg) => {
                  const isAdmin = msg.sender_role === 'admin';
                  return (
                    <div key={msg.id} className={`flex ${isAdmin ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[70%] ${isAdmin ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-800'} rounded-2xl px-4 py-3`}>
                        <p className="text-sm font-medium mb-1">{msg.sender_name}</p>
                        <p className="text-sm whitespace-pre-wrap">{msg.message}</p>
                        <p className={`text-xs mt-2 ${isAdmin ? 'text-blue-100' : 'text-slate-500'}`}>
                          {moment(msg.created_date).format('MMM D, h:mm A')}
                        </p>
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              <div className="p-4 border-t border-slate-200">
                <div className="flex gap-2">
                  <Input
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && !e.shiftKey && handleSendMessage()}
                    placeholder="Type your reply..."
                    className="flex-1"
                  />
                  <Button
                    onClick={handleSendMessage}
                    disabled={!newMessage.trim() || sendMessageMutation.isPending}
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-slate-400">
              <div className="text-center">
                <MessageCircle className="w-16 h-16 mx-auto mb-4 text-slate-300" />
                <p>Select a ticket to view conversation</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
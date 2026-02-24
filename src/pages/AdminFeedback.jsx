import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Star, Filter, MessageSquare, CheckCircle, Clock, AlertCircle } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { motion } from 'framer-motion';
import moment from 'moment';

export default function AdminFeedback() {
  const [filterRating, setFilterRating] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [expandedId, setExpandedId] = useState(null);
  const queryClient = useQueryClient();

  // Fetch feedback
  const { data: feedback = [], isLoading } = useQuery({
    queryKey: ['admin-feedback', filterRating, filterStatus],
    queryFn: async () => {
      let query = {};
      
      if (filterRating !== 'all') {
        query.rating = parseInt(filterRating);
      }
      if (filterStatus !== 'all') {
        query.status = filterStatus;
      }

      const items = await base44.entities.Feedback.filter(query, '-created_date');
      return items;
    }
  });

  // Update status mutation
  const updateMutation = useMutation({
    mutationFn: async ({ id, status, admin_notes }) => {
      const user = await base44.auth.me();
      return base44.entities.Feedback.update(id, {
        status,
        admin_notes,
        reviewed_by: user.full_name,
        reviewed_at: new Date().toISOString()
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-feedback'] });
    }
  });

  const handleStatusChange = (item, newStatus) => {
    updateMutation.mutate({
      id: item.id,
      status: newStatus,
      admin_notes: item.admin_notes
    });
  };

  const statusIcons = {
    new: <Clock className="w-4 h-4 text-blue-500" />,
    reviewed: <MessageSquare className="w-4 h-4 text-yellow-500" />,
    resolved: <CheckCircle className="w-4 h-4 text-green-500" />
  };

  const statusColors = {
    new: 'bg-blue-50 text-blue-700 border-blue-200',
    reviewed: 'bg-yellow-50 text-yellow-700 border-yellow-200',
    resolved: 'bg-green-50 text-green-700 border-green-200'
  };

  // Stats
  const stats = {
    total: feedback.length,
    avgRating: feedback.length > 0 
      ? (feedback.reduce((sum, f) => sum + f.rating, 0) / feedback.length).toFixed(1)
      : 0,
    new: feedback.filter(f => f.status === 'new').length,
    fiveStars: feedback.filter(f => f.rating === 5).length
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8">
      <div className="max-w-6xl mx-auto px-4">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-800 mb-2">User Feedback</h1>
          <p className="text-slate-600">Monitor and respond to user feedback</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white rounded-xl p-4 border border-slate-200">
            <p className="text-sm text-slate-600 mb-1">Total Feedback</p>
            <p className="text-2xl font-bold text-slate-800">{stats.total}</p>
          </div>
          <div className="bg-white rounded-xl p-4 border border-slate-200">
            <p className="text-sm text-slate-600 mb-1">Avg Rating</p>
            <div className="flex items-center gap-2">
              <p className="text-2xl font-bold text-slate-800">{stats.avgRating}</p>
              <Star className="w-5 h-5 fill-yellow-400 text-yellow-400" />
            </div>
          </div>
          <div className="bg-white rounded-xl p-4 border border-slate-200">
            <p className="text-sm text-slate-600 mb-1">New</p>
            <p className="text-2xl font-bold text-blue-600">{stats.new}</p>
          </div>
          <div className="bg-white rounded-xl p-4 border border-slate-200">
            <p className="text-sm text-slate-600 mb-1">5-Star Reviews</p>
            <p className="text-2xl font-bold text-emerald-600">{stats.fiveStars}</p>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 mb-6">
          <div className="flex items-center gap-2 mb-3">
            <Filter className="w-5 h-5 text-slate-600" />
            <h3 className="font-semibold text-slate-800">Filters</h3>
          </div>
          <div className="flex flex-wrap gap-4">
            <div>
              <label className="text-sm text-slate-600 mb-1 block">Rating</label>
              <Select value={filterRating} onValueChange={setFilterRating}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Ratings</SelectItem>
                  <SelectItem value="5">⭐⭐⭐⭐⭐</SelectItem>
                  <SelectItem value="4">⭐⭐⭐⭐</SelectItem>
                  <SelectItem value="3">⭐⭐⭐</SelectItem>
                  <SelectItem value="2">⭐⭐</SelectItem>
                  <SelectItem value="1">⭐</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm text-slate-600 mb-1 block">Status</label>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="new">New</SelectItem>
                  <SelectItem value="reviewed">Reviewed</SelectItem>
                  <SelectItem value="resolved">Resolved</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Feedback List */}
        {isLoading ? (
          <div className="text-center py-12">
            <p className="text-slate-600">Loading feedback...</p>
          </div>
        ) : feedback.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-xl border border-slate-200">
            <MessageSquare className="w-12 h-12 text-slate-400 mx-auto mb-4" />
            <p className="text-slate-600">No feedback found</p>
          </div>
        ) : (
          <div className="space-y-4">
            {feedback.map((item) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-xl border border-slate-200 overflow-hidden"
              >
                {/* Header */}
                <div className="p-4 border-b border-slate-100">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold text-slate-800">{item.user_name}</h3>
                        <div className="flex items-center gap-1">
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              className={`w-4 h-4 ${
                                i < item.rating
                                  ? 'fill-yellow-400 text-yellow-400'
                                  : 'text-slate-300'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                      <div className="flex items-center gap-3 text-sm text-slate-500">
                        <span>{moment(item.created_date).fromNow()}</span>
                        {item.city && <span>• {item.city}</span>}
                      </div>
                    </div>
                    <div className={`px-3 py-1 rounded-full border flex items-center gap-2 ${statusColors[item.status]}`}>
                      {statusIcons[item.status]}
                      <span className="text-sm font-medium capitalize">{item.status}</span>
                    </div>
                  </div>
                </div>

                {/* Content */}
                <div className="p-4 space-y-3">
                  {item.message && (
                    <div>
                      <p className="text-xs font-semibold text-slate-500 mb-1">What they like:</p>
                      <p className="text-slate-700">{item.message}</p>
                    </div>
                  )}
                  {item.improvement_suggestion && (
                    <div>
                      <p className="text-xs font-semibold text-slate-500 mb-1">Suggestions:</p>
                      <p className="text-slate-700">{item.improvement_suggestion}</p>
                    </div>
                  )}

                  {item.admin_notes && (
                    <div className="bg-slate-50 rounded-lg p-3">
                      <p className="text-xs font-semibold text-slate-500 mb-1">Admin Notes:</p>
                      <p className="text-sm text-slate-700">{item.admin_notes}</p>
                      <p className="text-xs text-slate-500 mt-1">
                        by {item.reviewed_by} • {moment(item.reviewed_at).format('MMM D, YYYY')}
                      </p>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex items-center gap-2 pt-2">
                    <Button
                      size="sm"
                      variant={item.status === 'new' ? 'default' : 'outline'}
                      onClick={() => handleStatusChange(item, 'reviewed')}
                      disabled={updateMutation.isPending || item.status === 'resolved'}
                    >
                      Mark Reviewed
                    </Button>
                    <Button
                      size="sm"
                      variant={item.status === 'resolved' ? 'default' : 'outline'}
                      onClick={() => handleStatusChange(item, 'resolved')}
                      disabled={updateMutation.isPending}
                      className="bg-green-600 hover:bg-green-700 text-white"
                    >
                      Mark Resolved
                    </Button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
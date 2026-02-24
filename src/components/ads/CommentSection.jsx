import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { MessageSquare, Send, User } from 'lucide-react';
import { toast } from 'sonner';
import moment from 'moment';

export default function CommentSection({ adId, currentUser }) {
  const [comment, setComment] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const queryClient = useQueryClient();

  const { data: comments = [], isLoading } = useQuery({
    queryKey: ['comments', adId],
    queryFn: () => base44.entities.Comment.filter({ ad_id: adId }, '-created_date')
  });

  const postMutation = useMutation({
    mutationFn: async (data) => {
      const newComment = await base44.entities.Comment.create(data);
      // Trigger notification function
      try {
        await base44.functions.invoke('notifyAdComment', { comment_id: newComment.id });
      } catch (e) {
        console.error('Failed to send notification:', e);
      }
      return newComment;
    },
    onMutate: async (data) => {
      await queryClient.cancelQueries({ queryKey: ['comments', adId] });
      const previousComments = queryClient.getQueryData(['comments', adId]);

      const optimisticComment = {
        id: `temp-${Date.now()}`,
        ad_id: adId,
        user_id: data.user_id,
        user_name: data.user_name,
        comment: data.comment,
        parent_id: data.parent_id || null,
        created_date: new Date().toISOString(),
        _optimistic: true
      };

      queryClient.setQueryData(['comments', adId], (old = []) => 
        [optimisticComment, ...old]
      );

      return { previousComments };
    },
    onError: (error, variables, context) => {
      if (context?.previousComments) {
        queryClient.setQueryData(['comments', adId], context.previousComments);
      }
      toast.error('Failed to post comment');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['comments', adId] });
      setComment('');
      setReplyTo(null);
      toast.success('Comment posted');
    }
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!currentUser) {
      base44.auth.redirectToLogin(window.location.href);
      return;
    }
    if (!comment.trim()) return;

    postMutation.mutate({
      ad_id: adId,
      user_id: currentUser.id,
      user_name: currentUser.full_name,
      comment: comment.trim(),
      parent_id: replyTo?.id || null
    });
  };

  const topLevelComments = comments.filter(c => !c.parent_id);
  const getReplies = (commentId) => comments.filter(c => c.parent_id === commentId);

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-6">
      <div className="flex items-center gap-3 mb-6">
        <MessageSquare className="w-6 h-6 text-emerald-600" />
        <h2 className="text-xl font-bold text-slate-800">
          Questions & Comments ({comments.length})
        </h2>
      </div>

      {/* Comment Form */}
      <form onSubmit={handleSubmit} className="mb-6">
        {replyTo && (
          <div className="mb-2 text-sm text-slate-600 bg-slate-50 p-2 rounded-lg flex items-center justify-between">
            <span>Replying to <strong>{replyTo.user_name}</strong></span>
            <button type="button" onClick={() => setReplyTo(null)} className="text-emerald-600 hover:underline">
              Cancel
            </button>
          </div>
        )}
        <Textarea
          placeholder={currentUser ? "Ask a question or leave a comment..." : "Login to comment"}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          disabled={!currentUser}
          rows={3}
          className="mb-3"
        />
        <Button
          type="submit"
          disabled={!comment.trim() || postMutation.isPending}
          className="bg-emerald-600 hover:bg-emerald-700"
        >
          <Send className="w-4 h-4 mr-2" />
          {postMutation.isPending ? 'Posting...' : 'Post Comment'}
        </Button>
      </form>

      {/* Comments List */}
      {isLoading ? (
        <div className="space-y-4">
          {Array(3).fill(0).map((_, i) => (
            <div key={i} className="bg-slate-50 rounded-lg p-4 h-24 animate-pulse" />
          ))}
        </div>
      ) : comments.length === 0 ? (
        <div className="text-center py-8 text-slate-500">
          <MessageSquare className="w-12 h-12 mx-auto mb-2 text-slate-300" />
          <p>No comments yet. Be the first to ask a question!</p>
        </div>
      ) : (
        <div className="space-y-4">
          {topLevelComments.map((c) => (
            <div key={c.id}>
              <div className="bg-slate-50 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  {c.user_profile_picture ? (
                    <img
                      src={c.user_profile_picture}
                      alt={c.user_name}
                      className="w-10 h-10 rounded-full object-cover flex-shrink-0"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
                      <User className="w-5 h-5 text-emerald-600" />
                    </div>
                  )}
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-semibold text-slate-800">{c.user_name}</span>
                      <span className="text-xs text-slate-500">{moment(c.created_date).fromNow()}</span>
                    </div>
                    <p className="text-slate-700">{c.comment}</p>
                    {currentUser && (
                      <button
                        onClick={() => setReplyTo(c)}
                        className="text-sm text-emerald-600 hover:underline mt-2"
                      >
                        Reply
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Replies */}
              {getReplies(c.id).map((reply) => (
                <div key={reply.id} className="ml-12 mt-2">
                  <div className="bg-white border border-slate-200 rounded-lg p-4">
                    <div className="flex items-start gap-3">
                      {reply.user_profile_picture ? (
                        <img
                          src={reply.user_profile_picture}
                          alt={reply.user_name}
                          className="w-8 h-8 rounded-full object-cover flex-shrink-0"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
                          <User className="w-4 h-4 text-emerald-600" />
                        </div>
                      )}
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-semibold text-slate-800 text-sm">{reply.user_name}</span>
                          <span className="text-xs text-slate-500">{moment(reply.created_date).fromNow()}</span>
                        </div>
                        <p className="text-slate-700 text-sm">{reply.comment}</p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
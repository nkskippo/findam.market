import React from 'react';
import { base44 } from '@/api/base44Client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { UserPlus, UserCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

export default function FollowButton({ sellerId, sellerName, currentUser }) {
  const queryClient = useQueryClient();

  const { data: follows = [] } = useQuery({
    queryKey: ['follows', currentUser?.id],
    queryFn: () => base44.entities.UserFollow.filter({ follower_id: currentUser.id }),
    enabled: !!currentUser
  });

  const isFollowing = follows.some(f => f.following_id === sellerId);

  const toggleFollowMutation = useMutation({
    mutationFn: async () => {
      if (isFollowing) {
        const follow = follows.find(f => f.following_id === sellerId);
        await base44.entities.UserFollow.delete(follow.id);
      } else {
        await base44.entities.UserFollow.create({
          follower_id: currentUser.id,
          following_id: sellerId,
          following_name: sellerName
        });

        // Notify seller
        await base44.entities.Notification.create({
          user_id: sellerId,
          type: 'ad_status',
          title: '👤 New Follower',
          message: `${currentUser.full_name} started following you`,
          link: `/UserProfile?id=${currentUser.id}`
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['follows'] });
      toast.success(isFollowing ? 'Unfollowed' : 'Following! You\'ll get notified of new listings');
    }
  });

  if (!currentUser || currentUser.id === sellerId) return null;

  return (
    <Button
      variant={isFollowing ? "outline" : "default"}
      onClick={() => toggleFollowMutation.mutate()}
      disabled={toggleFollowMutation.isPending}
      className={isFollowing ? 'border-emerald-500 text-emerald-600 hover:bg-emerald-50' : 'bg-emerald-600 hover:bg-emerald-700'}
    >
      {isFollowing ? (
        <>
          <UserCheck className="w-4 h-4 mr-2" />
          Following
        </>
      ) : (
        <>
          <UserPlus className="w-4 h-4 mr-2" />
          Follow
        </>
      )}
    </Button>
  );
}
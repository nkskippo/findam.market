import React from 'react';
import { base44 } from '@/api/base44Client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Heart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import offlineStorage from '@/components/pwa/OfflineStorage';

export default function SaveAdButton({ ad, currentUser }) {
  const queryClient = useQueryClient();

  const { data: savedAds = [] } = useQuery({
    queryKey: ['saved-ads', currentUser?.id],
    queryFn: () => base44.entities.SavedAd.filter({ user_id: currentUser.id }),
    enabled: !!currentUser
  });

  const isSaved = savedAds.some(s => s.ad_id === ad.id);

  const toggleSaveMutation = useMutation({
    mutationFn: async () => {
      const actionData = {
        user_id: currentUser.id,
        ad_id: ad.id,
        ad_title: ad.title,
        ad_image: ad.images?.[0] || '',
        ad_price: ad.price
      };

      if (!navigator.onLine) {
        // Queue action for offline sync
        if (isSaved) {
          const saved = savedAds.find(s => s.ad_id === ad.id);
          await offlineStorage.queueAction({
            type: 'unsave_ad',
            data: { id: saved.id }
          });
        } else {
          await offlineStorage.queueAction({
            type: 'save_ad',
            data: actionData
          });
        }
        return;
      }

      if (isSaved) {
        const saved = savedAds.find(s => s.ad_id === ad.id);
        await base44.entities.SavedAd.delete(saved.id);
      } else {
        await base44.entities.SavedAd.create(actionData);
      }
    },
    onMutate: async () => {
      // Optimistic update
      await queryClient.cancelQueries({ queryKey: ['saved-ads', currentUser.id] });
      const previousSaved = queryClient.getQueryData(['saved-ads', currentUser.id]);
      
      if (isSaved) {
        queryClient.setQueryData(['saved-ads', currentUser.id], (old = []) =>
          old.filter(s => s.ad_id !== ad.id)
        );
      } else {
        queryClient.setQueryData(['saved-ads', currentUser.id], (old = []) => [
          ...old,
          { user_id: currentUser.id, ad_id: ad.id }
        ]);
      }
      
      return { previousSaved };
    },
    onError: (err, variables, context) => {
      queryClient.setQueryData(['saved-ads', currentUser.id], context.previousSaved);
      toast.error('Failed to update');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['saved-ads'] });
      const message = isSaved ? 'Removed from saved' : 'Saved!';
      if (!navigator.onLine) {
        toast.success(message + ' (will sync when online)');
      } else {
        toast.success(message);
      }
    }
  });

  if (!currentUser) return null;

  return (
    <Button
      variant="outline"
      size="icon"
      onClick={() => toggleSaveMutation.mutate()}
      className={isSaved ? 'text-red-500 hover:text-red-600' : ''}
    >
      <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
    </Button>
  );
}
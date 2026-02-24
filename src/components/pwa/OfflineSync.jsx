import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import offlineStorage from './OfflineStorage';
import { toast } from 'sonner';

export default function OfflineSync() {
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    const syncPendingActions = async () => {
      if (!navigator.onLine || isSyncing) return;

      try {
        setIsSyncing(true);
        const actions = await offlineStorage.getPendingActions();
        
        if (actions.length === 0) return;

        let successCount = 0;
        let failCount = 0;

        for (const action of actions) {
          try {
            switch (action.type) {
              case 'save_ad':
                await base44.entities.SavedAd.create(action.data);
                successCount++;
                break;
              case 'unsave_ad':
                await base44.entities.SavedAd.delete(action.data.id);
                successCount++;
                break;
              case 'send_message':
                await base44.entities.Message.create(action.data);
                successCount++;
                break;
              default:
                console.warn('Unknown action type:', action.type);
            }
            await offlineStorage.removePendingAction(action.id);
          } catch (error) {
            console.error('Failed to sync action:', action, error);
            failCount++;
          }
        }

        if (successCount > 0) {
          toast.success(`Synced ${successCount} action${successCount > 1 ? 's' : ''}`);
        }
        if (failCount > 0) {
          toast.error(`Failed to sync ${failCount} action${failCount > 1 ? 's' : ''}`);
        }
      } catch (error) {
        console.error('Sync error:', error);
      } finally {
        setIsSyncing(false);
      }
    };

    // Sync when coming back online
    const handleOnline = () => {
      setTimeout(syncPendingActions, 1000);
    };

    // Sync on mount if online
    if (navigator.onLine) {
      syncPendingActions();
    }

    window.addEventListener('app-online', handleOnline);
    return () => window.removeEventListener('app-online', handleOnline);
  }, [isSyncing]);

  return null;
}
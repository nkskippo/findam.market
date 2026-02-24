import { useEffect } from 'react';
import { base44 } from '@/api/base44Client';

export default function VisitorTracker() {
  useEffect(() => {
    trackVisit();
  }, []);

  const trackVisit = async () => {
    try {
      // Get or create visitor ID
      let visitorId = localStorage.getItem('visitor_id');
      if (!visitorId) {
        visitorId = `visitor_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        localStorage.setItem('visitor_id', visitorId);
      }

      // Check if already tracked today
      const lastTrack = localStorage.getItem('last_track_date');
      const today = new Date().toISOString().split('T')[0];
      
      if (lastTrack === today) {
        return; // Already tracked today
      }

      // Get or create today's log
      const logs = await base44.entities.VisitorLog.filter({ date: today });
      
      if (logs.length === 0) {
        // Create new log for today
        await base44.entities.VisitorLog.create({
          date: today,
          unique_visitors: 1,
          total_visits: 1,
          visitor_ids: [visitorId]
        });
      } else {
        const log = logs[0];
        const visitorIds = log.visitor_ids || [];
        const isNewVisitor = !visitorIds.includes(visitorId);
        
        // Update log
        await base44.entities.VisitorLog.update(log.id, {
          unique_visitors: isNewVisitor ? log.unique_visitors + 1 : log.unique_visitors,
          total_visits: log.total_visits + 1,
          visitor_ids: isNewVisitor ? [...visitorIds, visitorId] : visitorIds
        });
      }

      localStorage.setItem('last_track_date', today);
    } catch (error) {
      console.error('Failed to track visit:', error);
    }
  };

  return null;
}
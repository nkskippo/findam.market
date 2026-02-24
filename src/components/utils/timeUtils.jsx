import { formatDistanceToNow } from 'date-fns';

/**
 * Format a timestamp to a user-friendly relative time string
 * Handles "just now" for very recent posts and provides accurate relative times
 */
export function formatRelativeTime(dateString) {
  try {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    
    // Just posted (< 1 minute)
    if (diffMins < 1) return 'Just now';
    
    // Minutes (1-59 minutes)
    if (diffMins < 60) return `${diffMins}m ago`;
    
    // Hours (1-23 hours)
    if (diffHours < 24) return `${diffHours}h ago`;
    
    // Days (1-6 days)
    if (diffDays < 7) return `${diffDays}d ago`;
    
    // Use date-fns for older dates
    return formatDistanceToNow(date, { addSuffix: true });
  } catch (error) {
    console.warn('Error formatting date:', error);
    return 'Recently';
  }
}

/**
 * Check if a date is within the last N minutes
 */
export function isRecent(dateString, minutes = 5) {
  try {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    return diffMins < minutes;
  } catch {
    return false;
  }
}

/**
 * Format absolute timestamp for display
 */
export function formatAbsoluteTime(dateString) {
  try {
    const date = new Date(dateString);
    return date.toLocaleString('en-GB', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return 'Unknown';
  }
}
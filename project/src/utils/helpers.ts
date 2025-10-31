/**
 * Generate a unique ID
 */
export const generateId = (): string => {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
};

/**
 * Format a date string to a more readable format
 */
export const formatDate = (dateString: string | null | undefined): string => {
  if (!dateString) return 'N/A';
  
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return 'N/A';
  
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  }).format(date);
};

/**
 * Convert a relative date string to a Date object
 */
export const parseDateString = (dateStr: string): Date => {
  const now = new Date();
  const matches = dateStr.toLowerCase().match(/(\d+)?\s*(day|week|month|year|hour|minute|second)s?\s+ago/);
  
  if (!matches) return now;

  const amount = matches[1] ? parseInt(matches[1]) : 1;
  const unit = matches[2];

  switch (unit) {
    case 'year':
      now.setFullYear(now.getFullYear() - amount);
      break;
    case 'month':
      now.setMonth(now.getMonth() - amount);
      break;
    case 'week':
      now.setDate(now.getDate() - (amount * 7));
      break;
    case 'day':
      now.setDate(now.getDate() - amount);
      break;
    case 'hour':
      now.setHours(now.getHours() - amount);
      break;
    case 'minute':
      now.setMinutes(now.getMinutes() - amount);
      break;
    case 'second':
      now.setSeconds(now.getSeconds() - amount);
      break;
  }

  return now;
};

/**
 * Convert a date string to a relative time (e.g., "2 days ago")
 */
export const timeAgo = (dateString: string): string => {
  const date = new Date(dateString);
  const now = new Date();
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);
  
  let interval = seconds / 31536000; // years
  if (interval > 1) {
    return Math.floor(interval) + ' years ago';
  }
  
  interval = seconds / 2592000; // months
  if (interval > 1) {
    return Math.floor(interval) + ' months ago';
  }
  
  interval = seconds / 86400; // days
  if (interval > 1) {
    return Math.floor(interval) + ' days ago';
  }
  
  interval = seconds / 3600; // hours
  if (interval > 1) {
    return Math.floor(interval) + ' hours ago';
  }
  
  interval = seconds / 60; // minutes
  if (interval > 1) {
    return Math.floor(interval) + ' minutes ago';
  }
  
  return Math.floor(seconds) + ' seconds ago';
};

/**
 * Truncate a string to a given length
 */
export const truncateString = (str: string | null | undefined, length: number): string => {
  if (!str) return '';
  if (str.length <= length) return str;
  return str.slice(0, length) + '...';
};
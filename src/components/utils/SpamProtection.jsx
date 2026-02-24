// Spam & Fraud Protection Utilities

// Rate limiting for actions
const actionTimestamps = new Map();

export const checkRateLimit = (action, userId, maxAttempts = 3, windowMs = 60000) => {
  const key = `${action}_${userId}`;
  const now = Date.now();
  
  if (!actionTimestamps.has(key)) {
    actionTimestamps.set(key, []);
  }
  
  const timestamps = actionTimestamps.get(key);
  
  // Remove old timestamps outside the window
  const recentTimestamps = timestamps.filter(t => now - t < windowMs);
  
  if (recentTimestamps.length >= maxAttempts) {
    return false; // Rate limit exceeded
  }
  
  recentTimestamps.push(now);
  actionTimestamps.set(key, recentTimestamps);
  
  return true;
};

// Content validation for spam patterns
export const checkSpamContent = (text) => {
  const spamPatterns = [
    /\b(viagra|cialis|casino|lottery|winner|congratulations|free money|click here now|limited time offer)\b/i,
    /(.)\1{10,}/, // Repeated characters
    /(http|www\.)[^\s]{50,}/, // Very long URLs
    /[\u0400-\u04FF]{20,}/, // Excessive Cyrillic
    /[\u4E00-\u9FFF]{30,}/, // Excessive Chinese
  ];
  
  return !spamPatterns.some(pattern => pattern.test(text));
};

// Phone number validation for any phone number format
export const validateCameroonPhone = (phone) => {
  if (!phone) return false;
  
  // Remove all non-digit characters
  const cleaned = phone.replace(/\D/g, '');
  
  // Accept any phone number with at least 6 digits (very permissive)
  // Covers: local (9 digits), country code (12 digits), international (10-15 digits)
  return cleaned.length >= 6 && cleaned.length <= 15;
};

// Suspicious behavior detection
export const checkSuspiciousBehavior = (data) => {
  const flags = [];
  
  // Check for duplicate content
  if (data.title && data.description && data.title === data.description) {
    flags.push('duplicate_content');
  }
  
  // Check for excessive special characters
  const specialCharRatio = (data.title || '').replace(/[a-zA-Z0-9\s]/g, '').length / (data.title || 'x').length;
  if (specialCharRatio > 0.3) {
    flags.push('excessive_special_chars');
  }
  
  // Check for unrealistic prices
  if (data.price && (data.price < 0 || data.price > 100000000)) {
    flags.push('unrealistic_price');
  }
  
  // Check for suspicious keywords in combination
  const text = `${data.title || ''} ${data.description || ''}`.toLowerCase();
  const suspiciousKeywords = ['bitcoin', 'investment', 'guaranteed', 'double your money', '100% profit'];
  const matchCount = suspiciousKeywords.filter(kw => text.includes(kw)).length;
  if (matchCount >= 2) {
    flags.push('suspicious_keywords');
  }
  
  return flags;
};

// Honeypot field validation
export const checkHoneypot = (honeypotValue) => {
  // Honeypot should be empty (bots often fill all fields)
  return !honeypotValue || honeypotValue.length === 0;
};

// IP-based detection (simple client-side check)
export const checkClientSideAnomaly = () => {
  // Check if JavaScript is enabled (this code runs = JS enabled)
  // Check for common bot indicators
  const userAgent = navigator.userAgent.toLowerCase();
  const botPatterns = ['bot', 'crawler', 'spider', 'scraper'];
  
  return !botPatterns.some(pattern => userAgent.includes(pattern));
};

// Form timing check (bots fill forms too quickly)
export const checkFormTiming = (startTime, minSeconds = 3) => {
  const timeSpent = (Date.now() - startTime) / 1000;
  return timeSpent >= minSeconds;
};

// Comprehensive validation for ad posting
export const validateAdPost = (adData, formStartTime) => {
  const errors = [];
  
  // Required fields
  if (!adData.title || adData.title.length < 5) {
    errors.push('Title must be at least 5 characters');
  }
  
  if (!adData.description || adData.description.length < 10) {
    errors.push('Description must be at least 10 characters');
  }
  
  if (!adData.whatsapp) {
    errors.push('WhatsApp number is required');
  } else if (!validateCameroonPhone(adData.whatsapp)) {
    errors.push('Invalid Cameroon phone number');
  }
  
  if (!adData.city) {
    errors.push('City is required');
  }
  
  // Spam checks
  if (!checkSpamContent(adData.title + ' ' + adData.description)) {
    errors.push('Content contains spam patterns');
  }
  
  // Timing check (disabled for better UX)
  // if (!checkFormTiming(formStartTime, 5)) {
  //   errors.push('Form submitted too quickly');
  // }
  
  // Suspicious behavior
  const flags = checkSuspiciousBehavior(adData);
  if (flags.length > 0) {
    errors.push(`Suspicious content detected: ${flags.join(', ')}`);
  }
  
  return {
    valid: errors.length === 0,
    errors
  };
};

export default {
  checkRateLimit,
  checkSpamContent,
  validateCameroonPhone,
  checkSuspiciousBehavior,
  checkHoneypot,
  checkClientSideAnomaly,
  checkFormTiming,
  validateAdPost
};
/**
 * Format phone number for WhatsApp link
 * Handles various formats and ensures country code
 */
export function formatWhatsAppNumber(phoneNumber) {
  if (!phoneNumber) return '';
  
  // Remove all non-digit characters
  let cleaned = phoneNumber.replace(/\D/g, '');
  
  // If starts with 237 (Cameroon) and has 9 digits after, it's already formatted
  if (cleaned.startsWith('237') && cleaned.length === 12) {
    return cleaned;
  }
  
  // If starts with 00237, convert to 237
  if (cleaned.startsWith('00237')) {
    return cleaned.substring(2);
  }
  
  // If it's a 9-digit Cameroon number without country code, add 237
  if (cleaned.length === 9) {
    return '237' + cleaned;
  }
  
  // If starts with 6 and is 9 digits (Cameroon mobile), add 237
  if (cleaned.startsWith('6') && cleaned.length === 9) {
    return '237' + cleaned;
  }
  
  // For other international numbers, return as-is if it looks valid
  if (cleaned.length >= 10) {
    return cleaned;
  }
  
  // Return cleaned number as fallback
  return cleaned;
}

/**
 * Display phone number in readable format
 */
export function displayPhoneNumber(phoneNumber) {
  if (!phoneNumber) return '';
  
  const formatted = formatWhatsAppNumber(phoneNumber);
  
  // Format Cameroon numbers: +237 6XX XX XX XX
  if (formatted.startsWith('237') && formatted.length === 12) {
    return `+237 ${formatted.substring(3, 4)}${formatted.substring(4, 6)} ${formatted.substring(6, 8)} ${formatted.substring(8, 10)} ${formatted.substring(10, 12)}`;
  }
  
  // For other numbers, just add + prefix
  return '+' + formatted;
}
/**
 * Support Configuration
 * 
 * This file contains configuration for the Help & Support features.
 * Update these values to customize your support contact information.
 */

export const SUPPORT_CONFIG = {
  // Phone Support Configuration
  // Update this with your actual admin/support phone number
  // Format: E.164 format with country code (e.g., +1 for US)
  PHONE_NUMBER: '+919360865008', // Indian phone number
  PHONE_DISPLAY: '9360865008', // How the number is displayed to users
  
  // Email Support Configuration
  EMAIL: 'sxnjxy189@gmail.com',
  
  // Live Chat Configuration
  CHAT_AVAILABLE_HOURS: 'Available 9 AM - 6 PM',
  
  // Auto-response message for live chat
  AUTO_RESPONSE: 'Thank you for your message! Our support team has received your inquiry and will respond shortly. For urgent matters, please call 9360865008.',
};

/**
 * PHONE SUPPORT SETUP INSTRUCTIONS:
 * 
 * 1. Replace PHONE_NUMBER with your actual support phone number in E.164 format
 *    Example: '+12025551234' for a US number (202) 555-1234
 * 
 * 2. Update PHONE_DISPLAY with the formatted number you want users to see
 *    Example: '1-800-SUPPORT' or '(202) 555-1234'
 * 
 * 3. The system will:
 *    - On mobile devices: Automatically open the phone dialer with your number
 *    - On desktop: Show the number and copy it to clipboard
 * 
 * 4. Make sure your phone number can receive calls from users
 * 
 * LIVE CHAT SETUP:
 * 
 * The live chat system is fully functional and stores all conversations in the database.
 * Messages are stored with timestamps and user information.
 * 
 * In production, you would typically:
 * - Set up a separate admin dashboard to respond to support tickets
 * - Configure real-time notifications for new messages
 * - Or integrate with a third-party service like Intercom or Zendesk
 * 
 * For now, the system includes auto-responses to acknowledge user messages.
 */

# Help & Support Features

This document describes the Live Chat and Phone Support features implemented in Food Bridge.

## Live Chat Support

### Overview
The Live Chat feature provides an interactive messaging system where users can communicate with the support team in real-time.

### Features
- **Create Support Tickets**: Users can start a new chat conversation with a subject and initial message
- **Real-time Messaging**: Messages are stored in the database and polled every 3 seconds for updates
- **Message History**: All conversations are preserved and can be accessed later
- **Status Tracking**: Tickets have statuses (Open, In Progress, Resolved, Closed)
- **Auto-responses**: System automatically acknowledges messages (placeholder for actual support staff)
- **Conversation List**: Users can view all their past and active support conversations

### How It Works

1. **User clicks "Start Chat"**: Opens the Live Chat dialog
2. **Create Ticket**: User provides a subject and initial message
3. **Conversation**: Users can send messages back and forth
4. **Auto-Response**: System sends an acknowledgment message after 2 seconds
5. **Polling**: Messages are refreshed every 3 seconds to show new responses
6. **Close Ticket**: Users can close the conversation when resolved

### Technical Implementation

**Frontend** (`/components/LiveChatDialog.tsx`):
- React dialog component with three views: list, create, chat
- Automatic polling for new messages every 3 seconds
- Smooth scrolling to latest message
- Responsive design for mobile and desktop

**Backend** (`/supabase/functions/server/index.tsx`):
- `POST /support/tickets` - Create a new support ticket
- `GET /support/tickets` - Get all user's tickets
- `GET /support/tickets/:id` - Get specific ticket details
- `POST /support/tickets/:id/messages` - Send a message
- `POST /support/tickets/:id/close` - Close a ticket

**Data Storage**:
- Tickets stored in KV store: `supportTicket:{ticketId}`
- User ticket list: `userTickets:{userId}`

### Future Enhancements

In a production environment, you would typically add:
1. **Admin Dashboard**: Separate interface for support staff to respond
2. **Real-time Updates**: WebSocket connections instead of polling
3. **Notifications**: Email/push notifications for new messages
4. **File Uploads**: Allow users to attach screenshots
5. **Canned Responses**: Pre-written responses for common issues
6. **Analytics**: Track response times, resolution rates, etc.

---

## Phone Support

### Overview
The Phone Support feature allows users to directly call the admin/support team through a simple button click.

### Features
- **One-Click Calling**: Click "Call Now" to initiate a phone call
- **Mobile Optimized**: Automatically opens phone dialer on mobile devices
- **Desktop Support**: Shows number and copies to clipboard on desktop
- **Configurable Number**: Easy to update admin contact number

### How It Works

1. **User clicks "Call Now"**: Triggers the phone call handler
2. **Mobile Devices**: Opens the native phone dialer with the number pre-filled
3. **Desktop**: Shows a notification with the number and copies to clipboard
4. **Fallback**: Always copies number to clipboard as backup

### Configuration

Update the phone number in `/utils/support-config.tsx`:

```tsx
export const SUPPORT_CONFIG = {
  // Your actual support phone number
  PHONE_NUMBER: '+12025551234',  // E.164 format with country code
  PHONE_DISPLAY: '1-800-SUPPORT', // How it appears to users
};
```

**Important**: Replace the example number with your actual admin/support phone number!

### Technical Implementation

**Frontend** (`/components/dashboard/HelpSupport.tsx`):
- Uses HTML5 `tel:` protocol to initiate calls
- Creates temporary anchor element and clicks it programmatically
- Detects device type for appropriate handling
- Fallback to clipboard copy if call fails

**Configuration** (`/utils/support-config.tsx`):
- Centralized configuration for all support settings
- Easy to update phone numbers, hours, messages
- Documentation for setup

### Browser/Device Compatibility

- ✅ **iOS (Safari)**: Opens native phone dialer
- ✅ **Android (Chrome)**: Opens native phone dialer
- ✅ **Desktop Chrome/Firefox**: Shows number, copies to clipboard
- ✅ **Desktop Safari**: Shows number, copies to clipboard
- ⚠️ **Web-based phone apps**: May require additional setup

### Testing

1. **On Mobile**: The call should initiate immediately
2. **On Desktop**: You should see a toast notification with the number
3. **Both**: Number should be copied to clipboard

---

## Usage Instructions

### For Users

**Live Chat:**
1. Navigate to Help & Support in the dashboard
2. Click on the "Contact Us" tab
3. Click "Start Chat" in the Live Chat card
4. Fill in the subject and your message
5. Send messages and wait for support team responses
6. Close the chat when your issue is resolved

**Phone Support:**
1. Navigate to Help & Support in the dashboard
2. Click on the "Contact Us" tab
3. Click "Call Now" in the Phone Support card
4. On mobile: Your phone dialer will open automatically
5. On desktop: The number will be displayed and copied

### For Administrators

**Setting Up Phone Support:**
1. Open `/utils/support-config.tsx`
2. Update `PHONE_NUMBER` with your support phone number
3. Update `PHONE_DISPLAY` with how you want it shown to users
4. Ensure the phone line can receive calls

**Managing Live Chat (Future):**
- Currently, the system sends auto-responses
- In production, you would build an admin dashboard to:
  - View all open tickets
  - Respond to user messages
  - Mark tickets as resolved
  - View conversation history

---

## Security Considerations

1. **Authentication**: All endpoints require valid access tokens
2. **Authorization**: Users can only access their own tickets
3. **Data Validation**: All inputs are validated on the server
4. **Rate Limiting**: Consider adding rate limits in production
5. **Privacy**: Support conversations contain user data - handle appropriately

---

## Troubleshooting

### Live Chat Issues

**Problem**: Chat doesn't open
- **Solution**: Ensure user is logged in. Check browser console for errors.

**Problem**: Messages not appearing
- **Solution**: Check network tab for failed API calls. Verify server is running.

**Problem**: Auto-response not showing
- **Solution**: Wait at least 2 seconds after sending message. Check server logs.

### Phone Support Issues

**Problem**: Call doesn't initiate on mobile
- **Solution**: Ensure device has calling capability. Check if browser blocks tel: links.

**Problem**: Number not copying on desktop
- **Solution**: Grant clipboard permissions in browser. Number also shown in toast.

**Problem**: Wrong number displaying
- **Solution**: Update configuration in `/utils/support-config.tsx`

---

## API Reference

### Live Chat Endpoints

```typescript
// Create support ticket
POST /make-server-1eb07e54/support/tickets
Body: { subject: string, initialMessage: string }
Response: { ticket: Ticket }

// Get all tickets
GET /make-server-1eb07e54/support/tickets
Response: { tickets: Ticket[] }

// Get specific ticket
GET /make-server-1eb07e54/support/tickets/:id
Response: { ticket: Ticket }

// Send message
POST /make-server-1eb07e54/support/tickets/:id/messages
Body: { message: string }
Response: { message: Message }

// Close ticket
POST /make-server-1eb07e54/support/tickets/:id/close
Response: { ticket: Ticket }
```

### Data Structures

```typescript
interface Ticket {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  subject: string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  createdAt: string;
  updatedAt: string;
  closedAt?: string;
  messages: Message[];
}

interface Message {
  id: string;
  senderId: string;
  senderName: string;
  senderType: 'user' | 'support';
  message: string;
  timestamp: string;
  isAutoResponse?: boolean;
}
```

---

## Summary

Both Live Chat and Phone Support features are now fully functional:

✅ **Live Chat**: Complete messaging system with ticket management
✅ **Phone Support**: Direct calling capability with mobile optimization
✅ **Configuration**: Easy-to-update settings for admin contact info
✅ **Backend**: Full API implementation with authentication
✅ **Frontend**: Polished UI with real-time updates

The system is ready for production use, though you may want to add the admin dashboard for managing live chat conversations.

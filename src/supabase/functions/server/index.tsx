import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import { createClient } from "npm:@supabase/supabase-js";
import * as kv from "./kv_store.tsx";

const app = new Hono();
const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
);

// Enable logger
app.use('*', logger(console.log));

// Global error handler
app.onError((err, c) => {
  console.error('Unhandled server error:', err);
  return c.json({ error: 'Internal server error', details: err.message }, 500);
});

// Enable CORS for all routes and methods
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

// Helper function to verify user auth
async function verifyAuth(request: Request) {
  const accessToken = request.headers.get('Authorization')?.split(' ')[1];
  if (!accessToken) {
    return { user: null, error: 'No access token provided' };
  }
  
  const { data: { user }, error } = await supabase.auth.getUser(accessToken);
  if (!user?.id) {
    return { user: null, error: 'Invalid access token' };
  }
  
  return { user, error: null };
}

// Health check endpoint
app.get("/make-server-1eb07e54/health", (c) => {
  return c.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Test endpoint for debugging
app.get("/make-server-1eb07e54/test", (c) => {
  return c.json({ 
    message: "Server is working", 
    timestamp: new Date().toISOString(),
    environment: {
      SUPABASE_URL: Deno.env.get('SUPABASE_URL') ? 'set' : 'missing',
      SUPABASE_SERVICE_ROLE_KEY: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ? 'set' : 'missing'
    }
  });
});

// User signup endpoint
app.post("/make-server-1eb07e54/signup", async (c) => {
  try {
    const { email, password, name } = await c.req.json();
    
    if (!email || !password || !name) {
      return c.json({ error: 'Email, password, and name are required' }, 400);
    }

    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      user_metadata: { name },
      // Automatically confirm the user's email since an email server hasn't been configured.
      email_confirm: true
    });

    if (error) {
      console.log('Error creating user during signup:', error);
      return c.json({ error: error.message }, 400);
    }

    return c.json({ user: data.user });
  } catch (error) {
    console.log('Server error during signup:', error);
    return c.json({ error: 'Internal server error during signup' }, 500);
  }
});

// Save user profile endpoint
app.post("/make-server-1eb07e54/profile", async (c) => {
  try {
    const { user, error: authError } = await verifyAuth(c.req.raw);
    if (authError) {
      return c.json({ error: authError }, 401);
    }

    const { name, phone, address, role } = await c.req.json();
    
    if (!name || !role || !['donor', 'consumer'].includes(role)) {
      return c.json({ error: 'Name and valid role (donor/consumer) are required' }, 400);
    }

    const profileData = {
      userId: user.id,
      name,
      phone: phone || '',
      address: address || '',
      role,
      profileCompleted: true,
      createdAt: new Date().toISOString()
    };

    await kv.set(`profile:${user.id}`, profileData);
    
    return c.json({ profile: profileData });
  } catch (error) {
    console.log('Error saving user profile:', error);
    return c.json({ error: 'Internal server error while saving profile' }, 500);
  }
});

// Get user profile endpoint
app.get("/make-server-1eb07e54/profile", async (c) => {
  try {
    const { user, error: authError } = await verifyAuth(c.req.raw);
    if (authError) {
      return c.json({ error: authError }, 401);
    }

    const profile = await kv.get(`profile:${user.id}`);
    
    if (!profile) {
      return c.json({ profile: null });
    }

    return c.json({ profile });
  } catch (error) {
    console.log('Error fetching user profile:', error);
    return c.json({ error: 'Internal server error while fetching profile' }, 500);
  }
});

// Update user profile endpoint
app.put("/make-server-1eb07e54/profile", async (c) => {
  try {
    const { user, error: authError } = await verifyAuth(c.req.raw);
    if (authError) {
      return c.json({ error: authError }, 401);
    }

    const existingProfile = await kv.get(`profile:${user.id}`);
    if (!existingProfile) {
      return c.json({ error: 'Profile not found' }, 404);
    }

    const { name, phone, address } = await c.req.json();
    
    if (!name) {
      return c.json({ error: 'Name is required' }, 400);
    }

    // Update only the provided fields
    const updatedProfile = {
      ...existingProfile,
      name,
      phone: phone || existingProfile.phone,
      address: address || existingProfile.address,
      updatedAt: new Date().toISOString()
    };

    await kv.set(`profile:${user.id}`, updatedProfile);
    
    return c.json({ profile: updatedProfile });
  } catch (error) {
    console.log('Error updating user profile:', error);
    return c.json({ error: 'Internal server error while updating profile' }, 500);
  }
});

// Create food donation endpoint
app.post("/make-server-1eb07e54/donations", async (c) => {
  try {
    const { user, error: authError } = await verifyAuth(c.req.raw);
    if (authError) {
      return c.json({ error: authError }, 401);
    }

    const profile = await kv.get(`profile:${user.id}`);
    if (!profile || profile.role !== 'donor') {
      return c.json({ error: 'Only donors can create food donations' }, 403);
    }

    const { title, description, category, quantity, expiryTime, location, contact } = await c.req.json();
    
    if (!title || !description || !category || !quantity || !expiryTime || !location) {
      return c.json({ error: 'All required fields must be provided' }, 400);
    }

    const donationId = crypto.randomUUID();
    const donation = {
      id: donationId,
      donorId: user.id,
      donorName: profile.name,
      title,
      description,
      category,
      quantity,
      expiryTime,
      location,
      contact: contact || profile.phone,
      status: 'available',
      createdAt: new Date().toISOString()
    };

    await kv.set(`donation:${donationId}`, donation);
    
    // Add to user's donations list
    const userDonations = await kv.get(`userDonations:${user.id}`) || [];
    userDonations.unshift(donationId);
    await kv.set(`userDonations:${user.id}`, userDonations);

    return c.json({ donation });
  } catch (error) {
    console.log('Error creating food donation:', error);
    return c.json({ error: 'Internal server error while creating donation' }, 500);
  }
});

// Get all available donations endpoint
app.get("/make-server-1eb07e54/donations", async (c) => {
  try {
    const { user, error: authError } = await verifyAuth(c.req.raw);
    if (authError) {
      return c.json({ error: authError }, 401);
    }

    const donations = await kv.getByPrefix('donation:');
    const now = new Date();
    const expiredDonations = [];
    
    // Check for expired donations and delete them
    for (const donation of donations) {
      const expiryTime = new Date(donation.expiryTime);
      
      // If donation is expired and still available (not claimed), delete it
      if (expiryTime < now && donation.status === 'available') {
        expiredDonations.push(donation.id);
        console.log(`Deleting expired donation: ${donation.id} (${donation.title})`);
        
        // Delete the donation
        await kv.del(`donation:${donation.id}`);
        
        // Remove from donor's donations list
        const userDonations = await kv.get(`userDonations:${donation.donorId}`) || [];
        const updatedDonations = userDonations.filter(id => id !== donation.id);
        await kv.set(`userDonations:${donation.donorId}`, updatedDonations);
      }
    }
    
    if (expiredDonations.length > 0) {
      console.log(`Cleaned up ${expiredDonations.length} expired donation(s)`);
    }
    
    // Return only non-expired, available donations
    const availableDonations = donations
      .filter(donation => {
        const expiryTime = new Date(donation.expiryTime);
        return donation.status === 'available' && expiryTime >= now;
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return c.json({ donations: availableDonations });
  } catch (error) {
    console.log('Error fetching donations:', error);
    return c.json({ error: 'Internal server error while fetching donations' }, 500);
  }
});

// Claim food donation endpoint - Creates a new transaction
app.post("/make-server-1eb07e54/donations/:id/claim", async (c) => {
  try {
    const { user, error: authError } = await verifyAuth(c.req.raw);
    if (authError) {
      return c.json({ error: authError }, 401);
    }

    const profile = await kv.get(`profile:${user.id}`);
    if (!profile || profile.role !== 'consumer') {
      return c.json({ error: 'Only consumers can claim food donations' }, 403);
    }

    const donationId = c.req.param('id');
    const donation = await kv.get(`donation:${donationId}`);
    
    if (!donation) {
      return c.json({ error: 'Donation not found' }, 404);
    }

    if (donation.status !== 'available') {
      return c.json({ error: 'Donation is no longer available' }, 400);
    }

    // Create transaction record
    const transactionId = crypto.randomUUID();
    const transaction = {
      id: transactionId,
      donationId: donationId,
      donorId: donation.donorId,
      donorName: donation.donorName,
      consumerId: user.id,
      consumerName: profile.name,
      foodTitle: donation.title,
      foodQuantity: donation.quantity,
      foodExpiry: donation.expiryTime,
      foodCategory: donation.category,
      location: donation.location,
      status: 'requested', // requested -> accepted -> in_progress -> completed -> cancelled
      qrCode: crypto.randomUUID(), // Simple QR code for handover verification
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      pickupOption: 'pickup', // Default to pickup
      messages: [],
      statusHistory: [{
        status: 'requested',
        timestamp: new Date().toISOString(),
        updatedBy: user.id,
        updatedByName: profile.name
      }]
    };

    // Update donation status to show it's been claimed
    donation.status = 'claimed';
    donation.claimedBy = user.id;
    donation.claimedByName = profile.name;
    donation.claimedAt = new Date().toISOString();
    donation.transactionId = transactionId;
    
    await kv.set(`donation:${donationId}`, donation);
    await kv.set(`transaction:${transactionId}`, transaction);

    // Add to both users' transaction lists
    const donorTransactions = await kv.get(`userTransactions:${donation.donorId}`) || [];
    const consumerTransactions = await kv.get(`userTransactions:${user.id}`) || [];
    
    donorTransactions.unshift(transactionId);
    consumerTransactions.unshift(transactionId);
    
    await kv.set(`userTransactions:${donation.donorId}`, donorTransactions);
    await kv.set(`userTransactions:${user.id}`, consumerTransactions);

    return c.json({ transaction });
  } catch (error) {
    console.log('Error claiming donation:', error);
    return c.json({ error: 'Internal server error while claiming donation' }, 500);
  }
});

// Get user's donations (for donors)
app.get("/make-server-1eb07e54/my-donations", async (c) => {
  try {
    const { user, error: authError } = await verifyAuth(c.req.raw);
    if (authError) {
      return c.json({ error: authError }, 401);
    }

    const donationIds = await kv.get(`userDonations:${user.id}`) || [];
    const donations = await kv.mget(donationIds.map(id => `donation:${id}`));

    return c.json({ donations: donations.filter(d => d !== null) });
  } catch (error) {
    console.log('Error fetching user donations:', error);
    return c.json({ error: 'Internal server error while fetching user donations' }, 500);
  }
});

// Get user's claimed donations (for consumers)
app.get("/make-server-1eb07e54/my-claims", async (c) => {
  try {
    const { user, error: authError } = await verifyAuth(c.req.raw);
    if (authError) {
      return c.json({ error: authError }, 401);
    }

    const claimedIds = await kv.get(`userClaimed:${user.id}`) || [];
    const donations = await kv.mget(claimedIds.map(id => `donation:${id}`));

    return c.json({ donations: donations.filter(d => d !== null) });
  } catch (error) {
    console.log('Error fetching user claims:', error);
    return c.json({ error: 'Internal server error while fetching user claims' }, 500);
  }
});

// Get leaderboard
app.get("/make-server-1eb07e54/leaderboard", async (c) => {
  try {
    const { user, error: authError } = await verifyAuth(c.req.raw);
    if (authError) {
      return c.json({ error: authError }, 401);
    }

    const donations = await kv.getByPrefix('donation:');
    const donorStats = {};

    donations.forEach(donation => {
      if (!donorStats[donation.donorId]) {
        donorStats[donation.donorId] = {
          donorId: donation.donorId,
          donorName: donation.donorName,
          totalDonations: 0,
          totalClaimed: 0
        };
      }
      donorStats[donation.donorId].totalDonations++;
      if (donation.status === 'claimed') {
        donorStats[donation.donorId].totalClaimed++;
      }
    });

    const leaderboard = Object.values(donorStats)
      .sort((a, b) => b.totalClaimed - a.totalClaimed)
      .slice(0, 10);

    return c.json({ leaderboard });
  } catch (error) {
    console.log('Error fetching leaderboard:', error);
    return c.json({ error: 'Internal server error while fetching leaderboard' }, 500);
  }
});

// Get user transactions endpoint
app.get("/make-server-1eb07e54/transactions", async (c) => {
  try {
    console.log('Fetching transactions for user...');
    const { user, error: authError } = await verifyAuth(c.req.raw);
    if (authError) {
      console.log('Auth error in transactions:', authError);
      return c.json({ error: authError }, 401);
    }

    console.log('User authenticated, fetching transaction IDs for user:', user.id);
    const transactionIds = await kv.get(`userTransactions:${user.id}`) || [];
    console.log('Found transaction IDs:', transactionIds);
    
    if (transactionIds.length === 0) {
      console.log('No transactions found for user');
      return c.json({ transactions: [] });
    }

    console.log('Fetching transaction details...');
    const transactions = await kv.mget(transactionIds.map(id => `transaction:${id}`));
    console.log('Raw transactions from KV:', transactions);
    
    const validTransactions = transactions.filter(t => t !== null);
    console.log('Valid transactions:', validTransactions.length);
    
    return c.json({ transactions: validTransactions });
  } catch (error) {
    console.log('Error fetching user transactions:', error);
    console.log('Error details:', error.message, error.stack);
    return c.json({ error: 'Internal server error while fetching transactions' }, 500);
  }
});

// Update transaction status endpoint
app.post("/make-server-1eb07e54/transactions/:id/status", async (c) => {
  try {
    const { user, error: authError } = await verifyAuth(c.req.raw);
    if (authError) {
      return c.json({ error: authError }, 401);
    }

    const profile = await kv.get(`profile:${user.id}`);
    const transactionId = c.req.param('id');
    const { status, reason } = await c.req.json();
    
    if (!['requested', 'accepted', 'declined', 'in_progress', 'completed', 'cancelled'].includes(status)) {
      return c.json({ error: 'Invalid status' }, 400);
    }

    const transaction = await kv.get(`transaction:${transactionId}`);
    if (!transaction) {
      return c.json({ error: 'Transaction not found' }, 404);
    }

    // Check if user is part of this transaction
    if (transaction.donorId !== user.id && transaction.consumerId !== user.id) {
      return c.json({ error: 'Unauthorized to update this transaction' }, 403);
    }

    // Update transaction
    transaction.status = status;
    transaction.updatedAt = new Date().toISOString();
    
    if (reason) {
      transaction.cancelReason = reason;
    }

    // Add to status history
    transaction.statusHistory.push({
      status,
      timestamp: new Date().toISOString(),
      updatedBy: user.id,
      updatedByName: profile.name,
      reason: reason || null
    });

    await kv.set(`transaction:${transactionId}`, transaction);

    return c.json({ transaction });
  } catch (error) {
    console.log('Error updating transaction status:', error);
    return c.json({ error: 'Internal server error while updating transaction' }, 500);
  }
});

// Send message in transaction endpoint
app.post("/make-server-1eb07e54/transactions/:id/messages", async (c) => {
  try {
    const { user, error: authError } = await verifyAuth(c.req.raw);
    if (authError) {
      return c.json({ error: authError }, 401);
    }

    const profile = await kv.get(`profile:${user.id}`);
    const transactionId = c.req.param('id');
    const { message } = await c.req.json();
    
    if (!message || message.trim().length === 0) {
      return c.json({ error: 'Message cannot be empty' }, 400);
    }

    const transaction = await kv.get(`transaction:${transactionId}`);
    if (!transaction) {
      return c.json({ error: 'Transaction not found' }, 404);
    }

    // Check if user is part of this transaction
    if (transaction.donorId !== user.id && transaction.consumerId !== user.id) {
      return c.json({ error: 'Unauthorized to message in this transaction' }, 403);
    }

    const newMessage = {
      id: crypto.randomUUID(),
      senderId: user.id,
      senderName: profile.name,
      senderRole: profile.role,
      message: message.trim(),
      timestamp: new Date().toISOString()
    };

    transaction.messages.push(newMessage);
    transaction.updatedAt = new Date().toISOString();

    await kv.set(`transaction:${transactionId}`, transaction);

    return c.json({ message: newMessage });
  } catch (error) {
    console.log('Error sending message:', error);
    return c.json({ error: 'Internal server error while sending message' }, 500);
  }
});

// Update pickup/delivery preference endpoint
app.post("/make-server-1eb07e54/transactions/:id/pickup-option", async (c) => {
  try {
    const { user, error: authError } = await verifyAuth(c.req.raw);
    if (authError) {
      return c.json({ error: authError }, 401);
    }

    const transactionId = c.req.param('id');
    const { pickupOption, details } = await c.req.json();
    
    if (!['pickup', 'delivery'].includes(pickupOption)) {
      return c.json({ error: 'Invalid pickup option' }, 400);
    }

    const transaction = await kv.get(`transaction:${transactionId}`);
    if (!transaction) {
      return c.json({ error: 'Transaction not found' }, 404);
    }

    // Check if user is part of this transaction
    if (transaction.donorId !== user.id && transaction.consumerId !== user.id) {
      return c.json({ error: 'Unauthorized to update this transaction' }, 403);
    }

    transaction.pickupOption = pickupOption;
    transaction.pickupDetails = details || '';
    transaction.updatedAt = new Date().toISOString();

    await kv.set(`transaction:${transactionId}`, transaction);

    return c.json({ transaction });
  } catch (error) {
    console.log('Error updating pickup option:', error);
    return c.json({ error: 'Internal server error while updating pickup option' }, 500);
  }
});

// Verify QR code for handover endpoint
app.post("/make-server-1eb07e54/transactions/:id/verify-qr", async (c) => {
  try {
    const { user, error: authError } = await verifyAuth(c.req.raw);
    if (authError) {
      return c.json({ error: authError }, 401);
    }

    const profile = await kv.get(`profile:${user.id}`);
    const transactionId = c.req.param('id');
    const { qrCode } = await c.req.json();

    const transaction = await kv.get(`transaction:${transactionId}`);
    if (!transaction) {
      return c.json({ error: 'Transaction not found' }, 404);
    }

    // Only consumer can verify QR code
    if (transaction.consumerId !== user.id) {
      return c.json({ error: 'Only the consumer can verify the handover' }, 403);
    }

    if (transaction.qrCode !== qrCode) {
      return c.json({ error: 'Invalid QR code' }, 400);
    }

    // Mark as completed
    transaction.status = 'completed';
    transaction.completedAt = new Date().toISOString();
    transaction.updatedAt = new Date().toISOString();

    // Add to status history
    transaction.statusHistory.push({
      status: 'completed',
      timestamp: new Date().toISOString(),
      updatedBy: user.id,
      updatedByName: profile.name,
      method: 'qr_verification'
    });

    await kv.set(`transaction:${transactionId}`, transaction);

    return c.json({ transaction });
  } catch (error) {
    console.log('Error verifying QR code:', error);
    return c.json({ error: 'Internal server error while verifying QR code' }, 500);
  }
});

// Submit feedback/rating endpoint
app.post("/make-server-1eb07e54/transactions/:id/feedback", async (c) => {
  try {
    const { user, error: authError } = await verifyAuth(c.req.raw);
    if (authError) {
      return c.json({ error: authError }, 401);
    }

    const profile = await kv.get(`profile:${user.id}`);
    const transactionId = c.req.param('id');
    const { rating, feedback } = await c.req.json();

    if (!rating || rating < 1 || rating > 5) {
      return c.json({ error: 'Rating must be between 1 and 5' }, 400);
    }

    const transaction = await kv.get(`transaction:${transactionId}`);
    if (!transaction) {
      return c.json({ error: 'Transaction not found' }, 404);
    }

    // Check if user is part of this transaction
    if (transaction.donorId !== user.id && transaction.consumerId !== user.id) {
      return c.json({ error: 'Unauthorized to provide feedback for this transaction' }, 403);
    }

    // Only allow feedback for completed transactions
    if (transaction.status !== 'completed') {
      return c.json({ error: 'Can only provide feedback for completed transactions' }, 400);
    }

    const feedbackData = {
      id: crypto.randomUUID(),
      fromUserId: user.id,
      fromUserName: profile.name,
      fromUserRole: profile.role,
      rating,
      feedback: feedback || '',
      timestamp: new Date().toISOString()
    };

    if (!transaction.feedbacks) {
      transaction.feedbacks = [];
    }

    // Check if user already provided feedback
    const existingFeedback = transaction.feedbacks.find(f => f.fromUserId === user.id);
    if (existingFeedback) {
      return c.json({ error: 'Feedback already provided for this transaction' }, 400);
    }

    transaction.feedbacks.push(feedbackData);
    transaction.updatedAt = new Date().toISOString();

    await kv.set(`transaction:${transactionId}`, transaction);

    return c.json({ feedback: feedbackData });
  } catch (error) {
    console.log('Error submitting feedback:', error);
    return c.json({ error: 'Internal server error while submitting feedback' }, 500);
  }
});

// Create support ticket (live chat) endpoint
app.post("/make-server-1eb07e54/support/tickets", async (c) => {
  try {
    const { user, error: authError } = await verifyAuth(c.req.raw);
    if (authError) {
      return c.json({ error: authError }, 401);
    }

    const profile = await kv.get(`profile:${user.id}`);
    const { subject, initialMessage } = await c.req.json();
    
    if (!subject || !initialMessage) {
      return c.json({ error: 'Subject and initial message are required' }, 400);
    }

    const ticketId = crypto.randomUUID();
    const ticket = {
      id: ticketId,
      userId: user.id,
      userName: profile.name,
      userEmail: user.email,
      subject,
      status: 'open', // open, in_progress, resolved, closed
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      messages: [
        {
          id: crypto.randomUUID(),
          senderId: user.id,
          senderName: profile.name,
          senderType: 'user',
          message: initialMessage,
          timestamp: new Date().toISOString()
        }
      ]
    };

    await kv.set(`supportTicket:${ticketId}`, ticket);
    
    // Add to user's tickets list
    const userTickets = await kv.get(`userTickets:${user.id}`) || [];
    userTickets.unshift(ticketId);
    await kv.set(`userTickets:${user.id}`, userTickets);

    return c.json({ ticket });
  } catch (error) {
    console.log('Error creating support ticket:', error);
    return c.json({ error: 'Internal server error while creating support ticket' }, 500);
  }
});

// Get user's support tickets endpoint
app.get("/make-server-1eb07e54/support/tickets", async (c) => {
  try {
    const { user, error: authError } = await verifyAuth(c.req.raw);
    if (authError) {
      return c.json({ error: authError }, 401);
    }

    const ticketIds = await kv.get(`userTickets:${user.id}`) || [];
    const tickets = await kv.mget(ticketIds.map(id => `supportTicket:${id}`));

    return c.json({ tickets: tickets.filter(t => t !== null) });
  } catch (error) {
    console.log('Error fetching support tickets:', error);
    return c.json({ error: 'Internal server error while fetching support tickets' }, 500);
  }
});

// Get specific support ticket endpoint
app.get("/make-server-1eb07e54/support/tickets/:id", async (c) => {
  try {
    const { user, error: authError } = await verifyAuth(c.req.raw);
    if (authError) {
      return c.json({ error: authError }, 401);
    }

    const ticketId = c.req.param('id');
    const ticket = await kv.get(`supportTicket:${ticketId}`);
    
    if (!ticket) {
      return c.json({ error: 'Ticket not found' }, 404);
    }

    // Verify user owns this ticket
    if (ticket.userId !== user.id) {
      return c.json({ error: 'Unauthorized to access this ticket' }, 403);
    }

    return c.json({ ticket });
  } catch (error) {
    console.log('Error fetching support ticket:', error);
    return c.json({ error: 'Internal server error while fetching support ticket' }, 500);
  }
});

// Send message in support ticket endpoint
app.post("/make-server-1eb07e54/support/tickets/:id/messages", async (c) => {
  try {
    const { user, error: authError } = await verifyAuth(c.req.raw);
    if (authError) {
      return c.json({ error: authError }, 401);
    }

    const profile = await kv.get(`profile:${user.id}`);
    const ticketId = c.req.param('id');
    const { message } = await c.req.json();
    
    if (!message || message.trim().length === 0) {
      return c.json({ error: 'Message cannot be empty' }, 400);
    }

    const ticket = await kv.get(`supportTicket:${ticketId}`);
    if (!ticket) {
      return c.json({ error: 'Ticket not found' }, 404);
    }

    // Verify user owns this ticket
    if (ticket.userId !== user.id) {
      return c.json({ error: 'Unauthorized to message in this ticket' }, 403);
    }

    const newMessage = {
      id: crypto.randomUUID(),
      senderId: user.id,
      senderName: profile.name,
      senderType: 'user',
      message: message.trim(),
      timestamp: new Date().toISOString()
    };

    ticket.messages.push(newMessage);
    ticket.updatedAt = new Date().toISOString();

    await kv.set(`supportTicket:${ticketId}`, ticket);

    // Auto-respond with a simulated support message
    // In production, this would be handled by actual support staff via an admin dashboard
    setTimeout(async () => {
      const autoResponse = {
        id: crypto.randomUUID(),
        senderId: 'support-bot',
        senderName: 'Food Bridge Support',
        senderType: 'support',
        message: 'Thank you for contacting Food Bridge Support! We have received your message and our team will respond as soon as possible. For urgent matters, please call our support line at 1-800-FOOD-BRIDGE.',
        timestamp: new Date().toISOString(),
        isAutoResponse: true
      };

      ticket.messages.push(autoResponse);
      ticket.status = 'in_progress';
      ticket.updatedAt = new Date().toISOString();

      await kv.set(`supportTicket:${ticketId}`, ticket);
    }, 2000);

    return c.json({ message: newMessage });
  } catch (error) {
    console.log('Error sending support message:', error);
    return c.json({ error: 'Internal server error while sending message' }, 500);
  }
});

// Close support ticket endpoint
app.post("/make-server-1eb07e54/support/tickets/:id/close", async (c) => {
  try {
    const { user, error: authError } = await verifyAuth(c.req.raw);
    if (authError) {
      return c.json({ error: authError }, 401);
    }

    const ticketId = c.req.param('id');
    const ticket = await kv.get(`supportTicket:${ticketId}`);
    
    if (!ticket) {
      return c.json({ error: 'Ticket not found' }, 404);
    }

    // Verify user owns this ticket
    if (ticket.userId !== user.id) {
      return c.json({ error: 'Unauthorized to close this ticket' }, 403);
    }

    ticket.status = 'closed';
    ticket.closedAt = new Date().toISOString();
    ticket.updatedAt = new Date().toISOString();

    await kv.set(`supportTicket:${ticketId}`, ticket);

    return c.json({ ticket });
  } catch (error) {
    console.log('Error closing support ticket:', error);
    return c.json({ error: 'Internal server error while closing ticket' }, 500);
  }
});

// AI Chat endpoint for live chat support
app.post("/make-server-1eb07e54/chat-ai", async (c) => {
  try {
    const { message } = await c.req.json();
    
    if (!message || message.trim().length === 0) {
      return c.json({ error: 'Message is required' }, 400);
    }

    console.log('AI Chat request received:', message);

    // Simple keyword-based AI response for Food Bridge
    const lowerMessage = message.toLowerCase();
    let reply = '';

    // Donation-related queries
    if (lowerMessage.includes('donate') || lowerMessage.includes('donation') || lowerMessage.includes('give')) {
      reply = 'To donate food:\n\n1. Go to the "Donate Food" section in your dashboard\n2. Click "New Donation"\n3. Fill in details about your food item (title, description, category, quantity, expiry time)\n4. Add location and contact information\n5. Submit your donation\n\nYour donation will be listed for consumers to claim. You\'ll receive notifications when someone requests it!';
    }
    // Claiming food queries
    else if (lowerMessage.includes('claim') || lowerMessage.includes('receive') || lowerMessage.includes('get food') || lowerMessage.includes('find food')) {
      reply = 'To claim food:\n\n1. Browse available donations in the "Food Feed" section\n2. Or use the "Map View" to find donations near you\n3. Click on any available donation to see details\n4. Click "Claim Food" button\n5. Follow the transaction process to coordinate pickup or delivery\n\nOnce claimed, you\'ll enter a transaction workflow with the donor to arrange the handover.';
    }
    // Food safety queries
    else if (lowerMessage.includes('safety') || lowerMessage.includes('safe') || lowerMessage.includes('expir') || lowerMessage.includes('quality')) {
      reply = 'Food Safety Guidelines:\n\n✓ Always check the expiry time before claiming\n✓ Inspect food upon pickup - don\'t accept if it looks/smells off\n✓ Ask donors about ingredients if you have allergies\n✓ Refrigerate perishable items immediately\n✓ When in doubt, don\'t consume it\n\nVisit the "Food Safety" section in the app for detailed guidelines and best practices.';
    }
    // Transaction/handover queries
    else if (lowerMessage.includes('transaction') || lowerMessage.includes('pickup') || lowerMessage.includes('delivery') || lowerMessage.includes('handover') || lowerMessage.includes('qr')) {
      reply = 'Transaction Process:\n\n1. After claiming, the donor receives a notification\n2. Donor can accept or decline the request\n3. Once accepted, you can message each other to coordinate\n4. Choose pickup or delivery option\n5. Use the map integration for directions\n6. At handover, scan the QR code to verify completion\n7. Rate your experience\n\nYou can track ongoing transactions in the "Ongoing Tasks" section.';
    }
    // Account/profile queries
    else if (lowerMessage.includes('account') || lowerMessage.includes('profile') || lowerMessage.includes('role') || lowerMessage.includes('switch')) {
      reply = 'Account Management:\n\n• You can update your profile information anytime\n• Your role (Donor/Consumer) determines what actions you can take\n• Donors can create food donations\n• Consumers can claim available donations\n• To update your profile, click your avatar in the top-right corner\n\nNote: Role changes may require contacting support to ensure data integrity.';
    }
    // Leaderboard queries
    else if (lowerMessage.includes('leaderboard') || lowerMessage.includes('points') || lowerMessage.includes('rank') || lowerMessage.includes('badge')) {
      reply = 'Leaderboard & Gamification:\n\n• The leaderboard shows top donors based on successful donations\n• Earn recognition by donating food that gets claimed\n• Badges are awarded for milestones:\n  🌟 First donation\n  🔥 5 successful donations\n  💎 10+ successful donations\n  👑 Top contributor\n\nCheck the "Leaderboard" section to see where you stand!';
    }
    // Map queries
    else if (lowerMessage.includes('map') || lowerMessage.includes('location') || lowerMessage.includes('near') || lowerMessage.includes('distance')) {
      reply = 'Map Features:\n\n• View all available donations on an interactive map\n• See distance from your current location\n• Click markers to view donation details\n• Get directions to pickup locations\n• Filter donations by distance\n\nMake sure to enable location permissions for the best experience!';
    }
    // Contact/support queries
    else if (lowerMessage.includes('contact') || lowerMessage.includes('email') || lowerMessage.includes('phone') || lowerMessage.includes('support')) {
      reply = 'Get Support:\n\n📧 Email: support@foodbridge.org\n📞 Phone: Call us directly through the app\n💬 Live Chat: You\'re using it right now!\n\nOur support team is available:\n• Monday-Friday: 9 AM - 6 PM\n• Saturday: 10 AM - 4 PM\n• Closed Sundays\n\nFor urgent issues, please call our support line.';
    }
    // Greeting
    else if (lowerMessage.includes('hello') || lowerMessage.includes('hi ') || lowerMessage.includes('hey')) {
      reply = 'Hello! 👋 Welcome to Food Bridge support. I\'m here to help you with:\n\n• Donating food\n• Claiming available donations\n• Food safety guidelines\n• Transaction process\n• Account management\n• Using the map feature\n• And more!\n\nWhat would you like to know about?';
    }
    // Thank you
    else if (lowerMessage.includes('thank') || lowerMessage.includes('thanks')) {
      reply = 'You\'re welcome! 😊 Is there anything else I can help you with today?\n\nFeel free to ask about donations, claims, food safety, or any other features of Food Bridge!';
    }
    // Default response
    else {
      reply = 'I\'m here to help! I can assist you with:\n\n• 🍽️ Donating food\n• 🤝 Claiming donations\n• ✅ Food safety guidelines\n• 📍 Using the map feature\n• 💬 Transaction process\n• 👤 Account management\n• 🏆 Leaderboard & badges\n\nWhat would you like to know more about? Feel free to ask specific questions!';
    }

    return c.json({ reply });
  } catch (error) {
    console.error('Error in AI chat endpoint:', error);
    return c.json({ error: 'Internal server error in AI chat' }, 500);
  }
});

Deno.serve(app.fetch);
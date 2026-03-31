import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import { Badge } from '../ui/badge';
import { Avatar, AvatarFallback } from '../ui/avatar';
import { Progress } from '../ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from '../ui/dialog';
import QRCodeDisplay from '../QRCodeDisplay';
import MapIntegration from '../MapIntegration';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { toast } from 'sonner@2.0.3';
import { 
  Clock, 
  User, 
  MapPin, 
  Phone, 
  Gift, 
  MessageCircle, 
  CheckCircle,
  XCircle,
  Truck,
  QrCode,
  Star,
  RefreshCw,
  Send,
  Calendar,
  AlertCircle,
  Package,
  Users,
  MessageSquare,
  ArrowRight
} from 'lucide-react';
import { projectId } from '../../utils/supabase/info';

interface OngoingTasksProps {
  accessToken: string;
  userRole: string;
}

interface Transaction {
  id: string;
  donationId: string;
  donorId: string;
  donorName: string;
  consumerId: string;
  consumerName: string;
  foodTitle: string;
  foodQuantity: string;
  foodExpiry: string;
  foodCategory: string;
  location: string;
  status: 'requested' | 'accepted' | 'declined' | 'in_progress' | 'completed' | 'cancelled';
  qrCode: string;
  createdAt: string;
  updatedAt: string;
  pickupOption: 'pickup' | 'delivery';
  pickupDetails?: string;
  messages: Message[];
  statusHistory: StatusUpdate[];
  feedbacks?: Feedback[];
  completedAt?: string;
  cancelReason?: string;
}

interface Message {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: string;
  message: string;
  timestamp: string;
}

interface StatusUpdate {
  status: string;
  timestamp: string;
  updatedBy: string;
  updatedByName: string;
  reason?: string;
  method?: string;
}

interface Feedback {
  id: string;
  fromUserId: string;
  fromUserName: string;
  fromUserRole: string;
  rating: number;
  feedback: string;
  timestamp: string;
}

const statusConfig = {
  requested: { label: 'Request Sent', color: 'bg-blue-500', progress: 20 },
  accepted: { label: 'Accepted', color: 'bg-green-500', progress: 40 },
  declined: { label: 'Declined', color: 'bg-red-500', progress: 0 },
  in_progress: { label: 'In Progress', color: 'bg-yellow-500', progress: 70 },
  completed: { label: 'Completed', color: 'bg-green-600', progress: 100 },
  cancelled: { label: 'Cancelled', color: 'bg-gray-500', progress: 0 }
};

export default function OngoingTasks({ accessToken, userRole }: OngoingTasksProps) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
  const [activeTab, setActiveTab] = useState('ongoing');
  const [newMessage, setNewMessage] = useState('');
  const [isSendingMessage, setIsSendingMessage] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [qrCodeInput, setQrCodeInput] = useState('');
  const [rating, setRating] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);
  const [pickupOption, setPickupOption] = useState<'pickup' | 'delivery'>('pickup');
  const [pickupDetails, setPickupDetails] = useState('');
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | undefined>(undefined);

  useEffect(() => {
    // Test server connectivity first
    testServerConnection().then(() => {
      fetchTransactions();
    });
  }, []);

  const testServerConnection = async () => {
    try {
      console.log('Testing server connection...');
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-1eb07e54/health`);
      const result = await response.json();
      console.log('Health check result:', result);
      
      // Also test the auth endpoint
      const testResponse = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-1eb07e54/test`);
      const testResult = await testResponse.json();
      console.log('Test endpoint result:', testResult);
    } catch (error) {
      console.error('Server connection test failed:', error);
    }
  };

  const fetchTransactions = async () => {
    setIsLoading(true);
    try {
      console.log('Fetching transactions with token:', accessToken?.substring(0, 20) + '...');
      
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-1eb07e54/transactions`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      console.log('Response status:', response.status);
      console.log('Response headers:', Object.fromEntries(response.headers.entries()));

      // Check if the response is actually JSON
      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        const textResponse = await response.text();
        console.error('Non-JSON response received:', textResponse);
        toast.error('Server returned invalid response format');
        return;
      }

      const result = await response.json();
      console.log('Parsed result:', result);

      if (response.ok) {
        setTransactions(result.transactions || []);
        console.log(`Loaded ${result.transactions?.length || 0} transactions`);
      } else {
        console.log('Server error response:', result);
        // Don't show error toast, just log it
      }
    } catch (error) {
      console.log('Failed to fetch transactions - server may be offline:', error);
      // Don't show error toast for network failures
      // The server status indicator in the app shows this already
    } finally {
      setIsLoading(false);
    }
  };

  const updateTransactionStatus = async (transactionId: string, status: string, reason?: string) => {
    setIsUpdatingStatus(true);
    try {
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-1eb07e54/transactions/${transactionId}/status`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ status, reason })
      });

      const result = await response.json();

      if (response.ok) {
        toast.success(`Transaction ${status} successfully`);
        fetchTransactions();
        if (selectedTransaction?.id === transactionId) {
          setSelectedTransaction(result.transaction);
        }
      } else {
        toast.error(`Error updating status: ${result.error}`);
      }
    } catch (error) {
      console.error('Error updating status:', error);
      toast.error('Error updating transaction status');
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const sendMessage = async (transactionId: string) => {
    if (!newMessage.trim()) return;

    setIsSendingMessage(true);
    try {
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-1eb07e54/transactions/${transactionId}/messages`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ message: newMessage.trim() })
      });

      const result = await response.json();

      if (response.ok) {
        setNewMessage('');
        fetchTransactions();
        if (selectedTransaction?.id === transactionId) {
          const updatedTransaction = { ...selectedTransaction };
          updatedTransaction.messages.push(result.message);
          setSelectedTransaction(updatedTransaction);
        }
      } else {
        toast.error(`Error sending message: ${result.error}`);
      }
    } catch (error) {
      console.error('Error sending message:', error);
      toast.error('Error sending message');
    } finally {
      setIsSendingMessage(false);
    }
  };

  const updatePickupOption = async (transactionId: string) => {
    try {
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-1eb07e54/transactions/${transactionId}/pickup-option`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ pickupOption, details: pickupDetails })
      });

      const result = await response.json();

      if (response.ok) {
        toast.success('Pickup option updated successfully');
        fetchTransactions();
        if (selectedTransaction?.id === transactionId) {
          setSelectedTransaction(result.transaction);
        }
      } else {
        toast.error(`Error updating pickup option: ${result.error}`);
      }
    } catch (error) {
      console.error('Error updating pickup option:', error);
      toast.error('Error updating pickup option');
    }
  };

  const verifyQRCode = async (transactionId: string) => {
    if (!qrCodeInput.trim()) return;

    try {
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-1eb07e54/transactions/${transactionId}/verify-qr`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ qrCode: qrCodeInput.trim() })
      });

      const result = await response.json();

      if (response.ok) {
        toast.success('Food handover verified successfully!');
        setQrCodeInput('');
        fetchTransactions();
        if (selectedTransaction?.id === transactionId) {
          setSelectedTransaction(result.transaction);
        }
      } else {
        toast.error(`Error verifying QR code: ${result.error}`);
      }
    } catch (error) {
      console.error('Error verifying QR code:', error);
      toast.error('Error verifying QR code');
    }
  };

  const submitFeedback = async (transactionId: string) => {
    if (!rating || rating < 1 || rating > 5) {
      toast.error('Please provide a rating between 1 and 5');
      return;
    }

    setIsSubmittingFeedback(true);
    try {
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-1eb07e54/transactions/${transactionId}/feedback`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ rating, feedback })
      });

      const result = await response.json();

      if (response.ok) {
        toast.success('Feedback submitted successfully!');
        setRating(0);
        setFeedback('');
        fetchTransactions();
        if (selectedTransaction?.id === transactionId) {
          const updatedTransaction = { ...selectedTransaction };
          if (!updatedTransaction.feedbacks) updatedTransaction.feedbacks = [];
          updatedTransaction.feedbacks.push(result.feedback);
          setSelectedTransaction(updatedTransaction);
        }
      } else {
        toast.error(`Error submitting feedback: ${result.error}`);
      }
    } catch (error) {
      console.error('Error submitting feedback:', error);
      toast.error('Error submitting feedback');
    } finally {
      setIsSubmittingFeedback(false);
    }
  };



  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const isOtherUser = (transaction: Transaction, currentUserId: string) => {
    return transaction.donorId !== currentUserId ? {
      id: transaction.donorId,
      name: transaction.donorName,
      role: 'donor'
    } : {
      id: transaction.consumerId,
      name: transaction.consumerName,
      role: 'consumer'
    };
  };

  const renderTransactionsList = (tabType: string) => {
    if (isLoading) {
      return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader>
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="h-3 bg-gray-200 rounded w-full"></div>
                <div className="h-3 bg-gray-200 rounded w-2/3"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      );
    }

    const filteredTransactions = tabType === 'ongoing' 
      ? transactions.filter(t => !['completed', 'cancelled', 'declined'].includes(t.status))
      : tabType === 'completed'
      ? transactions.filter(t => t.status === 'completed')
      : transactions.filter(t => ['cancelled', 'declined'].includes(t.status));

    if (filteredTransactions.length === 0) {
      return (
        <Card>
          <CardContent className="text-center py-12">
            <Package className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No {tabType === 'ongoing' ? 'ongoing' : tabType} tasks
            </h3>
            <p className="text-gray-600">
              {tabType === 'ongoing' 
                ? "When you donate or claim food, your ongoing tasks will appear here."
                : `No ${tabType} transactions found.`
              }
            </p>
          </CardContent>
        </Card>
      );
    }

    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filteredTransactions.map((transaction) => (
          <Card key={transaction.id} className="hover:shadow-lg transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <CardTitle className="text-lg">{transaction.foodTitle}</CardTitle>
                <Badge 
                  variant="secondary" 
                  className={`${statusConfig[transaction.status]?.color} text-white`}
                >
                  {statusConfig[transaction.status]?.label}
                </Badge>
              </div>
              <Progress 
                value={statusConfig[transaction.status]?.progress} 
                className="w-full mt-2"
              />
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <Gift className="w-4 h-4 text-gray-500" />
                  <span>{transaction.foodQuantity} • {transaction.foodCategory}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-gray-500" />
                  <span>Expires: {formatDate(transaction.foodExpiry)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-gray-500" />
                  <span>{transaction.location}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-gray-500" />
                  <span>
                    {userRole === 'donor' 
                      ? `Consumer: ${transaction.consumerName}`
                      : `Donor: ${transaction.donorName}`
                    }
                  </span>
                </div>
                {transaction.messages.length > 0 && (
                  <div className="flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-gray-500" />
                    <span>{transaction.messages.length} messages</span>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t">
                <Dialog>
                  <DialogTrigger asChild>
                    <Button 
                      variant="outline" 
                      className="w-full"
                      onClick={() => setSelectedTransaction(transaction)}
                    >
                      View Details <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                      <DialogTitle className="flex items-center gap-2">
                        <Gift className="w-5 h-5" />
                        {selectedTransaction?.foodTitle}
                      </DialogTitle>
                      <DialogDescription>
                        View and manage transaction details, messages, and coordination
                      </DialogDescription>
                    </DialogHeader>
                    
                    {selectedTransaction && (
                      <TransactionDetails 
                        transaction={selectedTransaction}
                        userRole={userRole}
                        onUpdateStatus={updateTransactionStatus}
                        onSendMessage={sendMessage}
                        onUpdatePickup={updatePickupOption}
                        onVerifyQR={verifyQRCode}
                        onSubmitFeedback={submitFeedback}
                        newMessage={newMessage}
                        setNewMessage={setNewMessage}
                        isSendingMessage={isSendingMessage}
                        isUpdatingStatus={isUpdatingStatus}
                        qrCodeInput={qrCodeInput}
                        setQrCodeInput={setQrCodeInput}
                        rating={rating}
                        setRating={setRating}
                        feedback={feedback}
                        setFeedback={setFeedback}
                        isSubmittingFeedback={isSubmittingFeedback}
                        pickupOption={pickupOption}
                        setPickupOption={setPickupOption}
                        pickupDetails={pickupDetails}
                        setPickupDetails={setPickupDetails}
                      />
                    )}
                  </DialogContent>
                </Dialog>
              </div>

              <div className="text-xs text-gray-500">
                Created: {formatDate(transaction.createdAt)}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Ongoing Tasks</h1>
          <p className="text-gray-600">Track and manage your food sharing activities</p>
        </div>
        <Button onClick={fetchTransactions} variant="outline" disabled={isLoading}>
          <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Status Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="ongoing" className="flex items-center gap-2">
            <Clock className="w-4 h-4" />
            Ongoing
          </TabsTrigger>
          <TabsTrigger value="map" className="flex items-center gap-2">
            <MapPin className="w-4 h-4" />
            Map
          </TabsTrigger>
          <TabsTrigger value="completed" className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4" />
            Completed
          </TabsTrigger>
          <TabsTrigger value="inactive" className="flex items-center gap-2">
            <XCircle className="w-4 h-4" />
            Cancelled/Declined
          </TabsTrigger>
        </TabsList>

        <TabsContent value="map" className="mt-6">
          <MapIntegration 
            transactions={transactions}
            userLocation={userLocation}
            onRequestLocation={() => {
              if ('geolocation' in navigator) {
                navigator.geolocation.getCurrentPosition(
                  (position) => {
                    setUserLocation({
                      lat: position.coords.latitude,
                      lng: position.coords.longitude
                    });
                  },
                  (error) => {
                    // Silently handle geolocation errors
                    // The app works fine without location access
                  },
                  {
                    enableHighAccuracy: true,
                    timeout: 10000,
                    maximumAge: 300000
                  }
                );
              }
            }}
          />
        </TabsContent>

        <TabsContent value="ongoing" className="mt-6">
          {renderTransactionsList('ongoing')}
        </TabsContent>

        <TabsContent value="completed" className="mt-6">
          {renderTransactionsList('completed')}
        </TabsContent>

        <TabsContent value="inactive" className="mt-6">
          {renderTransactionsList('inactive')}
        </TabsContent>
      </Tabs>
    </div>
  );
}

// Separate component for transaction details
function TransactionDetails({ 
  transaction, 
  userRole, 
  onUpdateStatus, 
  onSendMessage, 
  onUpdatePickup, 
  onVerifyQR, 
  onSubmitFeedback,
  newMessage,
  setNewMessage,
  isSendingMessage,
  isUpdatingStatus,
  qrCodeInput,
  setQrCodeInput,
  rating,
  setRating,
  feedback,
  setFeedback,
  isSubmittingFeedback,
  pickupOption,
  setPickupOption,
  pickupDetails,
  setPickupDetails
}: {
  transaction: Transaction;
  userRole: string;
  onUpdateStatus: (id: string, status: string, reason?: string) => void;
  onSendMessage: (id: string) => void;
  onUpdatePickup: (id: string) => void;
  onVerifyQR: (id: string) => void;
  onSubmitFeedback: (id: string) => void;
  newMessage: string;
  setNewMessage: (msg: string) => void;
  isSendingMessage: boolean;
  isUpdatingStatus: boolean;
  qrCodeInput: string;
  setQrCodeInput: (code: string) => void;
  rating: number;
  setRating: (rating: number) => void;
  feedback: string;
  setFeedback: (feedback: string) => void;
  isSubmittingFeedback: boolean;
  pickupOption: 'pickup' | 'delivery';
  setPickupOption: (option: 'pickup' | 'delivery') => void;
  pickupDetails: string;
  setPickupDetails: (details: string) => void;
}) {
  const currentUserId = userRole === 'donor' ? transaction.donorId : transaction.consumerId;
  const canAcceptDecline = userRole === 'donor' && transaction.status === 'requested';
  const canMarkInProgress = ['donor', 'consumer'].includes(userRole) && transaction.status === 'accepted';
  const canVerifyHandover = userRole === 'consumer' && transaction.status === 'in_progress';
  const canProvideFeedback = transaction.status === 'completed' && 
    !transaction.feedbacks?.some(f => f.fromUserId === currentUserId);

  return (
    <Tabs defaultValue="overview" className="w-full">
      <TabsList className="grid w-full grid-cols-4">
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="messages" className="flex items-center gap-1">
          <MessageCircle className="w-3 h-3" />
          Messages
        </TabsTrigger>
        <TabsTrigger value="coordination">Coordination</TabsTrigger>
        <TabsTrigger value="feedback">Feedback</TabsTrigger>
      </TabsList>

      <TabsContent value="overview" className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Food Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex items-center gap-2">
                <Gift className="w-4 h-4" />
                <span>{transaction.foodQuantity}</span>
              </div>
              <div className="flex items-center gap-2">
                <Package className="w-4 h-4" />
                <span>{transaction.foodCategory}</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4" />
                <span>Expires: {new Date(transaction.foodExpiry).toLocaleString()}</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4" />
                <span>{transaction.location}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Transaction Status</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-2">
                <Badge 
                  variant="secondary" 
                  className={`${statusConfig[transaction.status]?.color} text-white`}
                >
                  {statusConfig[transaction.status]?.label}
                </Badge>
                <Progress 
                  value={statusConfig[transaction.status]?.progress} 
                  className="flex-1"
                />
              </div>

              {/* Action buttons based on status and role */}
              <div className="space-y-2">
                {canAcceptDecline && (
                  <div className="flex gap-2">
                    <Button 
                      onClick={() => onUpdateStatus(transaction.id, 'accepted')}
                      disabled={isUpdatingStatus}
                      className="flex-1"
                    >
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Accept
                    </Button>
                    <Button 
                      onClick={() => onUpdateStatus(transaction.id, 'declined')}
                      disabled={isUpdatingStatus}
                      variant="outline"
                      className="flex-1"
                    >
                      <XCircle className="w-4 h-4 mr-2" />
                      Decline
                    </Button>
                  </div>
                )}

                {canMarkInProgress && (
                  <Button 
                    onClick={() => onUpdateStatus(transaction.id, 'in_progress')}
                    disabled={isUpdatingStatus}
                    className="w-full"
                  >
                    <Truck className="w-4 h-4 mr-2" />
                    Mark as In Progress
                  </Button>
                )}

                {transaction.status === 'completed' && (
                  <div className="text-center text-green-600">
                    <CheckCircle className="w-6 h-6 mx-auto mb-1" />
                    <p className="text-sm">Transaction completed!</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Status History */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Status History</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {transaction.statusHistory.map((update, index) => (
                <div key={index} className="flex items-center gap-3 text-sm">
                  <div className={`w-2 h-2 rounded-full ${statusConfig[update.status]?.color}`}></div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{statusConfig[update.status]?.label}</span>
                      <span className="text-gray-500">by {update.updatedByName}</span>
                    </div>
                    <div className="text-gray-500 text-xs">
                      {new Date(update.timestamp).toLocaleString()}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="messages" className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Messages</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Message history */}
            <div className="max-h-60 overflow-y-auto space-y-3">
              {transaction.messages.length === 0 ? (
                <p className="text-gray-500 text-center">No messages yet. Start the conversation!</p>
              ) : (
                transaction.messages.map((message) => (
                  <div 
                    key={message.id} 
                    className={`flex gap-3 ${
                      message.senderId === currentUserId ? 'justify-end' : 'justify-start'
                    }`}
                  >
                    <div className={`max-w-xs p-3 rounded-lg ${
                      message.senderId === currentUserId 
                        ? 'bg-blue-500 text-white' 
                        : 'bg-gray-100'
                    }`}>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-medium">{message.senderName}</span>
                        <Badge variant="outline" className="text-xs">
                          {message.senderRole}
                        </Badge>
                      </div>
                      <p className="text-sm">{message.message}</p>
                      <p className="text-xs opacity-70 mt-1">
                        {new Date(message.timestamp).toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Send new message */}
            {!['completed', 'cancelled', 'declined'].includes(transaction.status) && (
              <div className="flex gap-2">
                <Input
                  placeholder="Type your message..."
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      onSendMessage(transaction.id);
                    }
                  }}
                />
                <Button 
                  onClick={() => onSendMessage(transaction.id)}
                  disabled={isSendingMessage || !newMessage.trim()}
                >
                  <Send className="w-4 h-4" />
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="coordination" className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Pickup/Delivery Coordination */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Pickup/Delivery</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Select 
                value={pickupOption} 
                onValueChange={(value: 'pickup' | 'delivery') => setPickupOption(value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pickup">Pickup</SelectItem>
                  <SelectItem value="delivery">Delivery</SelectItem>
                </SelectContent>
              </Select>

              <Textarea
                placeholder="Add details like time, specific location, special instructions..."
                value={pickupDetails}
                onChange={(e) => setPickupDetails(e.target.value)}
              />

              <Button onClick={() => onUpdatePickup(transaction.id)} className="w-full">
                Update Coordination Details
              </Button>

              {transaction.pickupDetails && (
                <div className="p-3 bg-gray-50 rounded-lg text-sm">
                  <p className="font-medium mb-1">Current Details:</p>
                  <p>{transaction.pickupDetails}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* QR Code Verification */}
          {canVerifyHandover && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <QrCode className="w-4 h-4" />
                  Verify Handover
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-gray-600">
                  Scan or enter the QR code provided by the donor to confirm you received the food.
                </p>
                <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <AlertCircle className="w-4 h-4 text-yellow-600" />
                    <span className="font-medium text-yellow-800">QR Code</span>
                  </div>
                  <p className="text-sm font-mono bg-white p-2 rounded border">
                    {transaction.qrCode}
                  </p>
                </div>
                <Input
                  placeholder="Enter QR code here..."
                  value={qrCodeInput}
                  onChange={(e) => setQrCodeInput(e.target.value)}
                />
                <Button 
                  onClick={() => onVerifyQR(transaction.id)}
                  className="w-full"
                  disabled={!qrCodeInput.trim()}
                >
                  <QrCode className="w-4 h-4 mr-2" />
                  Verify & Complete
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Show QR Code for Donor */}
          {userRole === 'donor' && transaction.status === 'in_progress' && (
            <QRCodeDisplay 
              value={transaction.qrCode}
              title="Handover QR Code"
              description="Share this with the consumer to verify the handover"
            />
          )}
        </div>
      </TabsContent>

      <TabsContent value="feedback" className="space-y-4">
        {/* Submit Feedback */}
        {canProvideFeedback && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Provide Feedback</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium">Rating</label>
                <div className="flex gap-1 mt-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      onClick={() => setRating(star)}
                      className={`p-1 ${rating >= star ? 'text-yellow-400' : 'text-gray-300'}`}
                    >
                      <Star className="w-5 h-5 fill-current" />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-sm font-medium">Feedback (Optional)</label>
                <Textarea
                  placeholder="Share your experience..."
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  className="mt-1"
                />
              </div>

              <Button 
                onClick={() => onSubmitFeedback(transaction.id)}
                disabled={isSubmittingFeedback || !rating}
                className="w-full"
              >
                {isSubmittingFeedback ? 'Submitting...' : 'Submit Feedback'}
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Existing Feedback */}
        {transaction.feedbacks && transaction.feedbacks.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Feedback & Ratings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {transaction.feedbacks.map((fb) => (
                <div key={fb.id} className="p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <Avatar className="w-6 h-6">
                      <AvatarFallback className="text-xs">
                        {fb.fromUserName.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="font-medium text-sm">{fb.fromUserName}</span>
                    <Badge variant="outline" className="text-xs">{fb.fromUserRole}</Badge>
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star 
                          key={star}
                          className={`w-3 h-3 ${fb.rating >= star ? 'text-yellow-400 fill-current' : 'text-gray-300'}`}
                        />
                      ))}
                    </div>
                  </div>
                  {fb.feedback && (
                    <p className="text-sm text-gray-600">{fb.feedback}</p>
                  )}
                  <p className="text-xs text-gray-500 mt-1">
                    {new Date(fb.timestamp).toLocaleString()}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {transaction.feedbacks?.length === 0 && !canProvideFeedback && (
          <Card>
            <CardContent className="text-center py-8">
              <Star className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500">No feedback available yet.</p>
            </CardContent>
          </Card>
        )}
      </TabsContent>
    </Tabs>
  );
}
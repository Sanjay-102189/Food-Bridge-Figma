import React, { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Card, CardContent } from './ui/card';
import { 
  Bell, 
  CheckCircle, 
  Clock, 
  Gift, 
  MessageCircle,
  X,
  ExternalLink
} from 'lucide-react';
import { toast } from 'sonner@2.0.3';
import { projectId } from '../utils/supabase/info';

interface NotificationSystemProps {
  accessToken: string;
  onNavigateToTasks?: () => void;
  serverStatus?: 'unknown' | 'online' | 'offline';
}

interface Notification {
  id: string;
  type: 'transaction_update' | 'new_message' | 'new_request';
  title: string;
  message: string;
  transactionId?: string;
  timestamp: string;
  read: boolean;
  priority: 'low' | 'medium' | 'high';
}

export default function NotificationSystem({ 
  accessToken, 
  onNavigateToTasks,
  serverStatus = 'unknown'
}: NotificationSystemProps) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [shownToastIds, setShownToastIds] = useState<Set<string>>(new Set());

  // Early return if server is not online - don't render the component at all
  if (serverStatus !== 'online') {
    console.log(`NotificationSystem: Not rendering due to server status: ${serverStatus}`);
    return null;
  }

  useEffect(() => {
    // Load shown toast IDs from localStorage
    const savedToastIds = localStorage.getItem('shownToastIds');
    if (savedToastIds) {
      setShownToastIds(new Set(JSON.parse(savedToastIds)));
    }
  }, []);

  useEffect(() => {
    // Since we only render when server is online, we just need to check for access token
    if (accessToken) {
      console.log('NotificationSystem: Starting notification polling (server online, token available)');
      
      // Simulate checking for notifications every 30 seconds
      const interval = setInterval(() => {
        checkForUpdates();
      }, 30000);

      // Initial load
      checkForUpdates();

      return () => {
        console.log('NotificationSystem: Stopping notification polling');
        clearInterval(interval);
      };
    } else {
      console.log('NotificationSystem: No access token, not starting polling');
    }
  }, [accessToken]);

  // Save shown toast IDs to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('shownToastIds', JSON.stringify(Array.from(shownToastIds)));
  }, [shownToastIds]);

  const checkForUpdates = async () => {
    // Double check server status and access token
    if (!accessToken || serverStatus !== 'online') {
      console.log('NotificationSystem: Skipping update check - server:', serverStatus, 'token:', !!accessToken);
      return;
    }

    try {
      console.log('NotificationSystem: Checking for updates...');
      
      // Add timeout to prevent hanging
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);
      
      // In a real implementation, this would be a dedicated notifications endpoint
      // For now, we'll simulate by checking transaction updates
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-1eb07e54/transactions`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        signal: controller.signal
      });

      clearTimeout(timeoutId);
      console.log('NotificationSystem: Response status:', response.status);

      if (response.ok) {
        const result = await response.json();
        const transactions = result.transactions || [];
        console.log('NotificationSystem: Fetched transactions:', transactions.length);
        
        // Generate notifications based on recent activity
        const newNotifications = generateNotificationsFromTransactions(transactions);
        
        // Only add truly new notifications (not already in state)
        setNotifications(prevNotifications => {
          const existingIds = prevNotifications.map(n => n.id);
          const reallyNewNotifications = newNotifications.filter(n => !existingIds.includes(n.id));
          
          if (reallyNewNotifications.length > 0) {
            console.log('NotificationSystem: Found new notifications:', reallyNewNotifications.length);
            // Show toast for high priority notifications that haven't been shown yet
            reallyNewNotifications.forEach(notification => {
              if (notification.priority === 'high') {
                setShownToastIds(prevShownIds => {
                  if (!prevShownIds.has(notification.id)) {
                    console.log('NotificationSystem: Showing toast for:', notification.title);
                    toast.info(notification.title, {
                      description: notification.message,
                      action: onNavigateToTasks ? {
                        label: "View",
                        onClick: onNavigateToTasks
                      } : undefined
                    });
                    
                    // Return new Set with the notification ID added
                    return new Set(prevShownIds.add(notification.id));
                  }
                  return prevShownIds;
                });
              }
            });
            
            // Update unread count
            const totalNotifications = [...reallyNewNotifications, ...prevNotifications];
            setUnreadCount(totalNotifications.filter(n => !n.read).length);
            
            return [...reallyNewNotifications, ...prevNotifications].slice(0, 20); // Keep last 20
          }
          
          return prevNotifications;
        });
      } else {
        // Handle different error responses
        if (response.status === 401) {
          console.log('NotificationSystem: Authentication error (401) - token may be invalid or expired');
          // Don't show error to user, just silently stop checking
          return;
        } else if (response.status === 404) {
          console.log('NotificationSystem: Transactions endpoint not found, this is expected in demo mode');
        } else {
          console.log('NotificationSystem: Error response:', response.status);
        }
      }
    } catch (error) {
      // Check if it's an abort error (timeout)
      if (error.name === 'AbortError') {
        console.log('NotificationSystem: Update check timed out');
        return;
      }
      
      // Check if it's a network error
      if (error instanceof TypeError && error.message.includes('Failed to fetch')) {
        console.log('NotificationSystem: Network error - server may be offline, stopping checks');
        return;
      }
      
      // Log other errors but don't show to user
      console.error('NotificationSystem: Error checking for notification updates:', error);
    }
  };

  const generateNotificationsFromTransactions = (transactions: any[]): Notification[] => {
    const notifications: Notification[] = [];
    const now = new Date();
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);

    transactions.forEach(transaction => {
      // Check for recent status updates
      if (transaction.statusHistory && transaction.statusHistory.length > 0) {
        const latestUpdate = transaction.statusHistory[transaction.statusHistory.length - 1];
        const updateTime = new Date(latestUpdate.timestamp);
        
        if (updateTime > oneHourAgo) {
          const notification: Notification = {
            id: `status_${transaction.id}_${latestUpdate.status}_${Date.parse(latestUpdate.timestamp)}`,
            type: 'transaction_update',
            title: getStatusUpdateTitle(latestUpdate.status, transaction.foodTitle),
            message: `${latestUpdate.updatedByName} updated the status to ${getStatusLabel(latestUpdate.status)}`,
            transactionId: transaction.id,
            timestamp: latestUpdate.timestamp,
            read: false,
            priority: getStatusPriority(latestUpdate.status)
          };
          notifications.push(notification);
        }
      }

      // Check for recent messages
      if (transaction.messages && transaction.messages.length > 0) {
        const recentMessages = transaction.messages.filter((msg: any) => {
          const msgTime = new Date(msg.timestamp);
          return msgTime > oneHourAgo;
        });

        recentMessages.forEach((msg: any) => {
          const notification: Notification = {
            id: `message_${msg.id}_${Date.parse(msg.timestamp)}`,
            type: 'new_message',
            title: `New message in ${transaction.foodTitle}`,
            message: `${msg.senderName}: ${msg.message.substring(0, 50)}${msg.message.length > 50 ? '...' : ''}`,
            transactionId: transaction.id,
            timestamp: msg.timestamp,
            read: false,
            priority: 'medium'
          };
          notifications.push(notification);
        });
      }
    });

    return notifications.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  };

  const getStatusUpdateTitle = (status: string, foodTitle: string): string => {
    switch (status) {
      case 'requested':
        return `New food request: ${foodTitle}`;
      case 'accepted':
        return `Request accepted: ${foodTitle}`;
      case 'declined':
        return `Request declined: ${foodTitle}`;
      case 'in_progress':
        return `Pickup in progress: ${foodTitle}`;
      case 'completed':
        return `Transaction completed: ${foodTitle}`;
      case 'cancelled':
        return `Transaction cancelled: ${foodTitle}`;
      default:
        return `Status update: ${foodTitle}`;
    }
  };

  const getStatusLabel = (status: string): string => {
    const labels: { [key: string]: string } = {
      requested: 'Request Sent',
      accepted: 'Accepted',
      declined: 'Declined',
      in_progress: 'In Progress',
      completed: 'Completed',
      cancelled: 'Cancelled'
    };
    return labels[status] || status;
  };

  const getStatusPriority = (status: string): 'low' | 'medium' | 'high' => {
    switch (status) {
      case 'requested':
      case 'completed':
        return 'high';
      case 'accepted':
      case 'in_progress':
        return 'medium';
      default:
        return 'low';
    }
  };

  const markAsRead = (notificationId: string) => {
    setNotifications(prev => 
      prev.map(n => n.id === notificationId ? { ...n, read: true } : n)
    );
    setUnreadCount(prev => Math.max(0, prev - 1));
  };

  const markAllAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    setUnreadCount(0);
  };

  const clearNotification = (notificationId: string) => {
    setNotifications(prev => prev.filter(n => n.id !== notificationId));
    setUnreadCount(prev => {
      const notification = notifications.find(n => n.id === notificationId);
      return notification && !notification.read ? Math.max(0, prev - 1) : prev;
    });
  };

  const formatTimeAgo = (timestamp: string): string => {
    const now = new Date();
    const time = new Date(timestamp);
    const diff = now.getTime() - time.getTime();
    
    const minutes = Math.floor(diff / (1000 * 60));
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    if (days > 0) return `${days}d ago`;
    if (hours > 0) return `${hours}h ago`;
    if (minutes > 0) return `${minutes}m ago`;
    return 'Just now';
  };

  return (
    <div className="relative">
      {/* Notification Bell */}
      <Button
        variant="ghost"
        size="sm"
        className="relative"
        onClick={() => setIsOpen(!isOpen)}
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <Badge 
            variant="destructive" 
            className="absolute -top-1 -right-1 h-5 w-5 p-0 text-xs flex items-center justify-center"
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </Badge>
        )}
      </Button>

      {/* Notification Dropdown */}
      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-96 bg-white border border-gray-200 rounded-lg shadow-lg z-50 max-h-96 overflow-hidden">
          <div className="p-4 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h3 className="font-medium">Notifications</h3>
              <div className="flex items-center gap-2">
                {unreadCount > 0 && (
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={markAllAsRead}
                    className="text-xs"
                  >
                    Mark all read
                  </Button>
                )}
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => setIsOpen(false)}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>
            {unreadCount > 0 && (
              <p className="text-sm text-gray-600 mt-1">
                {unreadCount} unread notification{unreadCount !== 1 ? 's' : ''}
              </p>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                <Bell className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p>No notifications yet</p>
              </div>
            ) : (
              <div className="space-y-1">
                {notifications.map((notification) => (
                  <div
                    key={notification.id}
                    className={`p-3 hover:bg-gray-50 border-l-4 ${
                      notification.read 
                        ? 'border-l-transparent bg-white' 
                        : `border-l-blue-500 bg-blue-50`
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          {notification.type === 'transaction_update' && (
                            <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0" />
                          )}
                          {notification.type === 'new_message' && (
                            <MessageCircle className="w-4 h-4 text-blue-500 flex-shrink-0" />
                          )}
                          {notification.type === 'new_request' && (
                            <Gift className="w-4 h-4 text-orange-500 flex-shrink-0" />
                          )}
                          <p className="text-sm font-medium truncate">
                            {notification.title}
                          </p>
                        </div>
                        <p className="text-xs text-gray-600 mb-2">
                          {notification.message}
                        </p>
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-gray-500">
                            {formatTimeAgo(notification.timestamp)}
                          </span>
                          <div className="flex items-center gap-1">
                            {!notification.read && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => markAsRead(notification.id)}
                                className="text-xs h-6 px-2"
                              >
                                Mark read
                              </Button>
                            )}
                            {onNavigateToTasks && notification.transactionId && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  onNavigateToTasks();
                                  setIsOpen(false);
                                }}
                                className="text-xs h-6 px-2"
                              >
                                <ExternalLink className="w-3 h-3" />
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => clearNotification(notification.id)}
                              className="text-xs h-6 px-2 text-gray-400 hover:text-red-500"
                            >
                              <X className="w-3 h-3" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {notifications.length > 0 && onNavigateToTasks && (
            <div className="p-3 border-t border-gray-200">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  onNavigateToTasks();
                  setIsOpen(false);
                }}
                className="w-full"
              >
                View All Tasks <ExternalLink className="w-4 h-4 ml-2" />
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Backdrop */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-10 z-40"
          onClick={() => setIsOpen(false)}
        />
      )}
    </div>
  );
}
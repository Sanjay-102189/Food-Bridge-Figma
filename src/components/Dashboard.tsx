import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Avatar, AvatarFallback } from './ui/avatar';
import { Badge } from './ui/badge';
import { toast } from 'sonner@2.0.3';
import { 
  Heart, 
  Gift, 
  Rss, 
  Map, 
  Shield, 
  HelpCircle, 
  Trophy, 
  LogOut,
  Menu,
  X,
  User,
  Clock
} from 'lucide-react';

// Import dashboard components
import DonateFood from './dashboard/DonateFood';
import FoodFeed from './dashboard/FoodFeed';
import OngoingTasks from './dashboard/OngoingTasks';
import MapView from './dashboard/MapView';
import FoodSafety from './dashboard/FoodSafety';
import HelpSupport from './dashboard/HelpSupport';
import Leaderboard from './dashboard/Leaderboard';
import { supabase } from '../utils/supabase/client';
import { projectId, publicAnonKey } from '../utils/supabase/info';
import NotificationSystem from './NotificationSystem';
import ProfileModal from './ProfileModal';

interface DashboardProps {
  accessToken: string;
  onSignOut: () => void;
  serverStatus?: 'unknown' | 'online' | 'offline';
}

interface UserProfile {
  userId: string;
  name: string;
  phone: string;
  address: string;
  role: 'donor' | 'consumer';
  profileCompleted: boolean;
  createdAt: string;
}

export default function Dashboard({ accessToken, onSignOut, serverStatus = 'unknown' }: DashboardProps) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [activeTab, setActiveTab] = useState(() => {
    // Try to restore the last active tab from localStorage
    const savedTab = localStorage.getItem('foodbridge_active_tab');
    return savedTab || 'feed';
  });
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  const menuItems = [
    { id: 'feed', label: 'Food Feed', icon: Rss, description: 'Browse available donations' },
    { id: 'tasks', label: 'Ongoing Tasks', icon: Clock, description: 'Track your food sharing activities' },
    ...(profile?.role === 'donor' ? [
      { id: 'donate', label: 'Donate Food', icon: Gift, description: 'Share your excess food' }
    ] : []),
    { id: 'map', label: 'Map View', icon: Map, description: 'Find donations nearby' },
    { id: 'safety', label: 'Food Safety', icon: Shield, description: 'Safety guidelines' },
    { id: 'leaderboard', label: 'Leaderboard', icon: Trophy, description: 'Top contributors' },
    { id: 'help', label: 'Help & Support', icon: HelpCircle, description: 'Get assistance' },
  ];

  useEffect(() => {
    fetchProfile();
  }, []);

  // Save active tab to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('foodbridge_active_tab', activeTab);
  }, [activeTab]);

  const fetchProfile = async () => {
    try {
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-1eb07e54/profile`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      const result = await response.json();

      if (response.ok && result.profile) {
        setProfile(result.profile);
      } else {
        toast.error('Failed to load profile');
      }
    } catch (error) {
      console.error('Profile fetch error:', error);
      toast.error('Error loading profile');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await supabase.auth.signOut();
      toast.success('Signed out successfully');
      onSignOut();
    } catch (error) {
      console.error('Sign out error:', error);
      toast.error('Error signing out');
    }
  };

  const renderActiveComponent = () => {
    switch (activeTab) {
      case 'donate':
        return <DonateFood accessToken={accessToken} userRole={profile?.role || 'consumer'} />;
      case 'feed':
        return <FoodFeed accessToken={accessToken} userRole={profile?.role || 'consumer'} />;
      case 'tasks':
        return <OngoingTasks accessToken={accessToken} userRole={profile?.role || 'consumer'} />;
      case 'map':
        return <MapView accessToken={accessToken} />;
      case 'safety':
        return <FoodSafety />;
      case 'leaderboard':
        return <Leaderboard accessToken={accessToken} />;
      case 'help':
        return <HelpSupport />;
      default:
        return <FoodFeed accessToken={accessToken} userRole={profile?.role || 'consumer'} />;
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Heart className="w-8 h-8 text-green-600 animate-pulse mx-auto mb-4" />
          <p className="text-gray-600">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo and Title */}
            <div className="flex items-center gap-3">
              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="lg:hidden p-2 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100"
              >
                {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
              <div className="flex items-center gap-2">
                <Heart className="w-6 h-6 text-green-600" />
                <h1 className="text-xl font-bold text-gray-900">Food Bridge</h1>
              </div>
            </div>

            {/* User Profile */}
            <div className="flex items-center gap-4">
              {/* Notifications */}
              <NotificationSystem 
                accessToken={accessToken}
                onNavigateToTasks={() => setActiveTab('tasks')}
                serverStatus={serverStatus}
              />
              
              <div className="flex items-center gap-3">
                <div className="text-right hidden sm:block">
                  <p className="text-sm font-medium text-gray-900">{profile?.name}</p>
                  <Badge 
                    variant={profile?.role === 'donor' ? 'default' : 'secondary'}
                    className="text-xs"
                  >
                    {profile?.role === 'donor' ? 'Donor' : 'Consumer'}
                  </Badge>
                </div>
                <button
                  onClick={() => setIsProfileModalOpen(true)}
                  className="hover:opacity-80 transition-opacity"
                >
                  <Avatar>
                    <AvatarFallback>
                      {profile?.name ? 
                        profile.name.split(' ').map(n => n[0]).join('').toUpperCase() :
                        <User className="w-4 h-4" />
                      }
                    </AvatarFallback>
                  </Avatar>
                </button>
              </div>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={handleSignOut}
                className="text-gray-600 hover:text-gray-900"
              >
                <LogOut className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Desktop Sidebar */}
        <nav className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:pt-16 lg:bg-white lg:border-r lg:border-gray-200">
          <div className="flex-1 flex flex-col pt-5 pb-4 overflow-y-auto">
            <div className="px-3 space-y-1">
              {menuItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                    activeTab === item.id
                      ? 'bg-green-100 text-green-900'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  }`}
                >
                  <item.icon className="w-5 h-5 mr-3" />
                  <div className="text-left">
                    <div>{item.label}</div>
                    <div className="text-xs text-gray-500">{item.description}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </nav>

        {/* Mobile Menu */}
        {isMobileMenuOpen && (
          <div className="lg:hidden fixed inset-0 z-50 bg-gray-600 bg-opacity-75">
            <div className="fixed inset-y-0 left-0 flex flex-col w-full max-w-xs bg-white">
              <div className="flex items-center justify-between h-16 px-4 border-b border-gray-200">
                <div className="flex items-center gap-2">
                  <Heart className="w-6 h-6 text-green-600" />
                  <h1 className="text-xl font-bold text-gray-900">Food Bridge</h1>
                </div>
                <button
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="p-2 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="flex-1 pt-5 pb-4 overflow-y-auto">
                <div className="px-3 space-y-1">
                  {menuItems.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => {
                        setActiveTab(item.id);
                        setIsMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                        activeTab === item.id
                          ? 'bg-green-100 text-green-900'
                          : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                      }`}
                    >
                      <item.icon className="w-5 h-5 mr-3" />
                      <div className="text-left">
                        <div>{item.label}</div>
                        <div className="text-xs text-gray-500">{item.description}</div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Main Content */}
        <main className="flex-1 lg:pl-64">
          <div className="p-4 sm:p-6 lg:p-8">
            {renderActiveComponent()}
          </div>
        </main>
      </div>

      {/* Profile Modal */}
      {profile && (
        <ProfileModal
          isOpen={isProfileModalOpen}
          onClose={() => setIsProfileModalOpen(false)}
          profile={profile}
          accessToken={accessToken}
          onSignOut={handleSignOut}
          onProfileUpdate={(updatedProfile) => {
            setProfile(updatedProfile);
            toast.success('Profile updated successfully');
          }}
        />
      )}
    </div>
  );
}
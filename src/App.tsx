import React, { useState, useEffect } from 'react';
import { Toaster } from './components/ui/sonner';
import AuthPage from './components/AuthPage';
import ProfileSetup from './components/ProfileSetup';
import Dashboard from './components/Dashboard';
import LeafletMapDemo from './components/LeafletMapDemo';
import { supabase } from './utils/supabase/client';
import { projectId, publicAnonKey } from './utils/supabase/info';

interface UserProfile {
  userId: string;
  name: string;
  phone: string;
  address: string;
  role: 'donor' | 'consumer';
  profileCompleted: boolean;
  createdAt: string;
}

export default function App() {
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [appState, setAppState] = useState<'auth' | 'profile-setup' | 'dashboard' | 'map-demo'>('auth');
  const [serverStatus, setServerStatus] = useState<'unknown' | 'online' | 'offline'>('unknown');
  const [serverError, setServerError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    
    const initializeApp = async () => {
      if (!mounted) return;
      
      try {
        console.log('App: Initializing...');
        
        // Check for existing session first
        const { data: { session } } = await supabase.auth.getSession();
        
        if (!mounted) return;
        
        if (session?.access_token) {
          console.log('App: Found existing session');
          setAccessToken(session.access_token);
        } else {
          console.log('App: No existing session found');
          setIsLoadingProfile(false);
        }
        
        // Test server connection in background (non-blocking)
        if (mounted) {
          testServerConnection().catch(error => {
            console.error('Server connection test failed:', error);
          });
        }
      } catch (error) {
        console.error('App: Error during initialization:', error);
        if (mounted) {
          setIsLoadingProfile(false);
        }
      }
    };
    
    initializeApp();
    
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (accessToken && accessToken !== '') {
      console.log('App: Access token set, fetching profile...');
      fetchUserProfile();
    }
  }, [accessToken]);

  const testServerConnection = async () => {
    try {
      console.log('Testing server connection...');
      setServerError(null);
      
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-1eb07e54/health`, {
        headers: {
          'Authorization': `Bearer ${publicAnonKey}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok) {
        console.log('Server health check successful');
        setServerStatus('online');
        setServerError(null);
      } else {
        console.log('Server health check failed:', response.status);
        setServerError(`HTTP ${response.status}`);
        setServerStatus('offline');
      }
    } catch (error) {
      console.log('Server connection test failed:', error.message);
      setServerError(error.message || 'Network error');
      setServerStatus('offline');
    }
  };



  const fetchUserProfile = async () => {
    if (!accessToken) return;
    
    setIsLoadingProfile(true);
    
    try {
      console.log('Fetching profile...');
      const url = `https://${projectId}.supabase.co/functions/v1/make-server-1eb07e54/profile`;
      
      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const result = await response.json();
        console.log('Profile fetch successful');

        if (result.profile) {
          setUserProfile(result.profile);
          setAppState('dashboard');
        } else {
          console.log('No profile found, redirecting to setup');
          setAppState('profile-setup');
        }
      } else {
        console.log('Profile fetch failed, redirecting to setup');
        setAppState('profile-setup');
      }
    } catch (error) {
      console.log('Error fetching profile, redirecting to setup:', error.message);
      setAppState('profile-setup');
    } finally {
      setIsLoadingProfile(false);
    }
  };

  const handleAuthSuccess = (token: string) => {
    setAccessToken(token);
  };

  const handleProfileComplete = () => {
    // Refresh profile after completion
    fetchUserProfile();
  };

  const handleSignOut = () => {
    setAccessToken(null);
    setUserProfile(null);
    setAppState('auth');
  };

  // Loading state while checking profile
  if (accessToken && isLoadingProfile) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading your profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {/* Toast notifications */}
      <Toaster position="top-right" />
      
      {/* Server Status Indicator */}
      {serverStatus === 'offline' && (
        <div className="fixed top-4 left-4 z-50 bg-orange-500 text-white px-3 py-2 rounded-lg text-sm max-w-xs">
          <div className="flex items-center gap-2">
            <span>⚠️ Demo Mode</span>
            <button 
              onClick={testServerConnection}
              className="underline hover:no-underline"
              title="Retry connection"
            >
              🔄
            </button>
          </div>
          <div className="text-xs mt-1 opacity-90">
            Backend unavailable
            {serverError && (
              <div className="font-mono text-xs mt-1 opacity-75">
                {serverError}
              </div>
            )}
          </div>
        </div>
      )}
      
      {serverStatus === 'online' && (
        <div className="fixed top-4 left-4 z-50 bg-green-500 text-white px-3 py-2 rounded-lg text-sm">
          ✅ Backend Online
        </div>
      )}
      
      {/* App content based on state */}
      {appState === 'auth' && (
        <div>
          <AuthPage onAuthSuccess={handleAuthSuccess} />
          
          {/* Demo Map Access Button */}
          <div className="fixed bottom-4 right-4 z-50">
            <button
              onClick={() => setAppState('map-demo')}
              className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg shadow-lg text-sm"
            >
              🗺️ View Map Demo
            </button>
          </div>
        </div>
      )}
      
      {appState === 'map-demo' && (
        <div>
          <LeafletMapDemo />
          
          {/* Back to App Button */}
          <div className="fixed bottom-4 left-4 z-50">
            <button
              onClick={() => setAppState('auth')}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg shadow-lg text-sm"
            >
              ← Back to App
            </button>
          </div>
        </div>
      )}
      
      {appState === 'profile-setup' && accessToken && (
        <ProfileSetup 
          accessToken={accessToken} 
          onProfileComplete={handleProfileComplete} 
        />
      )}
      
      {appState === 'dashboard' && accessToken && (
        <Dashboard 
          accessToken={accessToken} 
          onSignOut={handleSignOut}
          serverStatus={serverStatus}
        />
      )}
    </div>
  );
}
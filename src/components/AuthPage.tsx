import image_2e6fe9f5b55af02728568fb720143ea2b1911999 from 'figma:asset/2e6fe9f5b55af02728568fb720143ea2b1911999.png';
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { toast } from 'sonner@2.0.3';
import { Heart, Users, MapPin } from 'lucide-react';
import { ImageWithFallback } from './figma/ImageWithFallback';
import { supabase } from '../utils/supabase/client';
import { projectId, publicAnonKey } from '../utils/supabase/info';

interface AuthPageProps {
  onAuthSuccess: (accessToken: string) => void;
}

export default function AuthPage({ onAuthSuccess }: AuthPageProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    name: '',
    confirmPassword: ''
  });

  // Set up auth state listener for OAuth callbacks
  useEffect(() => {
    let mounted = true;
    
    console.log('AuthPage: Setting up auth state listener...');
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!mounted) return;
      
      console.log('AuthPage: Auth state changed:', event, session?.user?.id ? 'with user' : 'no user');
      
      if (event === 'SIGNED_IN' && session?.access_token) {
        console.log('AuthPage: User signed in, calling onAuthSuccess');
        toast.success('Successfully signed in!');
        onAuthSuccess(session.access_token);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [onAuthSuccess]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: formData.email,
        password: formData.password,
      });

      if (error) {
        toast.error(`Sign in error: ${error.message}`);
        return;
      }

      if (data.session?.access_token) {
        toast.success('Successfully signed in!');
        onAuthSuccess(data.session.access_token);
      }
    } catch (error) {
      console.error('Sign in error:', error);
      toast.error('An error occurred during sign in');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    if (formData.password !== formData.confirmPassword) {
      toast.error('Passwords do not match');
      setIsLoading(false);
      return;
    }

    try {
      // Call our backend signup endpoint
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-1eb07e54/signup`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${publicAnonKey}`
        },
        body: JSON.stringify({
          email: formData.email,
          password: formData.password,
          name: formData.name
        })
      });

      const result = await response.json();

      if (!response.ok) {
        toast.error(`Sign up error: ${result.error}`);
        return;
      }

      // Now sign in the user
      const { data, error } = await supabase.auth.signInWithPassword({
        email: formData.email,
        password: formData.password,
      });

      if (error) {
        toast.error(`Auto sign-in error: ${error.message}`);
        return;
      }

      if (data.session?.access_token) {
        toast.success('Account created successfully!');
        onAuthSuccess(data.session.access_token);
      }
    } catch (error) {
      console.error('Sign up error:', error);
      toast.error('An error occurred during sign up');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    // Show configuration instructions
    toast.error('Google OAuth Configuration Required', {
      duration: 10000,
    });
    
    setTimeout(() => {
      toast.info('To enable Google sign-in:', {
        duration: 15000,
      });
    }, 500);
    
    setTimeout(() => {
      toast.info('1. Go to your Supabase Dashboard → Authentication → Providers', {
        duration: 15000,
      });
    }, 1000);
    
    setTimeout(() => {
      toast.info('2. Enable Google provider and add your OAuth credentials', {
        duration: 15000,
      });
    }, 1500);
    
    setTimeout(() => {
      toast.info('3. Follow the guide: https://supabase.com/docs/guides/auth/social-login/auth-google', {
        duration: 20000,
      });
    }, 2000);
    
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('📋 GOOGLE OAUTH SETUP INSTRUCTIONS');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('');
    console.log('Google sign-in is not configured yet. Follow these steps:');
    console.log('');
    console.log('1. Go to Google Cloud Console (https://console.cloud.google.com/)');
    console.log('   • Create a new project or select an existing one');
    console.log('   • Enable Google+ API');
    console.log('');
    console.log('2. Create OAuth 2.0 credentials:');
    console.log('   • Go to APIs & Services → Credentials');
    console.log('   • Click "Create Credentials" → "OAuth client ID"');
    console.log('   • Choose "Web application"');
    console.log('   • Add authorized redirect URI from your Supabase dashboard');
    console.log('');
    console.log('3. Configure in Supabase:');
    console.log('   • Go to Supabase Dashboard → Authentication → Providers');
    console.log('   • Enable "Google" provider');
    console.log('   • Add your Client ID and Client Secret from Google Cloud');
    console.log('');
    console.log('4. Full guide: https://supabase.com/docs/guides/auth/social-login/auth-google');
    console.log('');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    
    return;
    
    // Original code commented out - will work once configured
    /*
    setGoogleLoading(true);
    
    try {
      console.log('Initiating Google OAuth for sign-in/sign-up...');
      
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin,
          queryParams: {
            access_type: 'offline',
            prompt: 'select_account',
          }
        }
      });

      if (error) {
        console.error('Google OAuth error:', error);
        toast.error(`Google sign-in error: ${error.message}`);
        setGoogleLoading(false);
      } else {
        console.log('Google OAuth initiated successfully, redirecting to Google...');
        toast.success('Redirecting to Google...');
      }
    } catch (error) {
      console.error('Google sign in error:', error);
      toast.error('Google sign-in encountered an error. Please try again or use email/password.');
      setGoogleLoading(false);
    }
    */
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-2 mb-4">
            <Heart className="w-8 h-8 text-green-600" />
            <h1 className="text-3xl font-bold text-gray-900">Food Bridge</h1>
          </div>
          <p className="text-gray-600">Connect. Share. Reduce Food Waste.</p>
        </div>

        {/* Hero Image */}
        <div className="mb-8 rounded-2xl overflow-hidden shadow-lg">
          <ImageWithFallback
            src={image_2e6fe9f5b55af02728568fb720143ea2b1911999}
            alt="Food sharing community"
            className="w-full h-48 object-cover"
          />
          <div className="bg-white/90 backdrop-blur-sm p-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center">
                <Users className="w-6 h-6 text-green-600 mx-auto mb-2" />
                <p className="text-sm text-gray-700">Community Network</p>
              </div>
              <div className="text-center">
                <MapPin className="w-6 h-6 text-blue-600 mx-auto mb-2" />
                <p className="text-sm text-gray-700">Local Connections</p>
              </div>
            </div>
          </div>
        </div>

        {/* Auth Tabs */}
        <Card className="shadow-xl border-0 bg-white/80 backdrop-blur-sm">
          <CardHeader className="text-center">
            <CardTitle>Join Food Bridge</CardTitle>
            <CardDescription>
              Sign in to start sharing or finding food in your community
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="signin" className="w-full">
              <TabsList className="grid w-full grid-cols-2 mb-6">
                <TabsTrigger value="signin">Sign In</TabsTrigger>
                <TabsTrigger value="signup">Sign Up</TabsTrigger>
              </TabsList>

              <TabsContent value="signin" className="space-y-4">
                <form onSubmit={handleSignIn} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="signin-email">Email</Label>
                    <Input
                      id="signin-email"
                      name="email"
                      type="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      placeholder="Enter your email"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signin-password">Password</Label>
                    <Input
                      id="signin-password"
                      name="password"
                      type="password"
                      value={formData.password}
                      onChange={handleInputChange}
                      placeholder="Enter your password"
                      required
                    />
                  </div>
                  <Button type="submit" className="w-full bg-green-600 hover:bg-green-700" disabled={isLoading}>
                    {isLoading ? 'Signing In...' : 'Sign In'}
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="signup" className="space-y-4">
                <form onSubmit={handleSignUp} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="signup-name">Full Name</Label>
                    <Input
                      id="signup-name"
                      name="name"
                      type="text"
                      value={formData.name}
                      onChange={handleInputChange}
                      placeholder="Enter your full name"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signup-email">Email</Label>
                    <Input
                      id="signup-email"
                      name="email"
                      type="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      placeholder="Enter your email"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signup-password">Password</Label>
                    <Input
                      id="signup-password"
                      name="password"
                      type="password"
                      value={formData.password}
                      onChange={handleInputChange}
                      placeholder="Create a password"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="confirm-password">Confirm Password</Label>
                    <Input
                      id="confirm-password"
                      name="confirmPassword"
                      type="password"
                      value={formData.confirmPassword}
                      onChange={handleInputChange}
                      placeholder="Confirm your password"
                      required
                    />
                  </div>
                  <Button type="submit" className="w-full bg-green-600 hover:bg-green-700" disabled={isLoading}>
                    {isLoading ? 'Creating Account...' : 'Create Account'}
                  </Button>
                </form>
              </TabsContent>
            </Tabs>

            <div className="mt-6">
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-white px-2 text-muted-foreground">Or continue with</span>
                </div>
              </div>
              <Button 
                type="button" 
                variant="outline" 
                className="w-full mt-4 opacity-60"
                onClick={handleGoogleSignIn}
                disabled={isLoading || googleLoading}
                title="Google OAuth needs to be configured first"
              >
                <svg className="w-4 h-4 mr-2" viewBox="0 0 24 24">
                  <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                Continue with Google (Setup Required)
              </Button>
              
              <p className="text-xs text-center text-orange-600 mt-2">
                ⚠️ Click for setup instructions - Configuration required in Supabase
              </p>
            </div>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-gray-600 mt-6">
          By signing up, you agree to help reduce food waste and build a stronger community
        </p>
      </div>
    </div>
  );
}
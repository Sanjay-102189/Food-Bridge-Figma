import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { RadioGroup, RadioGroupItem } from './ui/radio-group';
import { toast } from 'sonner@2.0.3';
import { Heart, Gift, ShoppingBasket } from 'lucide-react';
import { projectId } from '../utils/supabase/info';

interface ProfileSetupProps {
  accessToken: string;
  onProfileComplete: () => void;
}

export default function ProfileSetup({ accessToken, onProfileComplete }: ProfileSetupProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    address: '',
    role: ''
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  const handleRoleChange = (value: string) => {
    setFormData(prev => ({
      ...prev,
      role: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    if (!formData.role) {
      toast.error('Please select your role');
      setIsLoading(false);
      return;
    }

    try {
      console.log('ProfileSetup: Submitting profile data...');
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-1eb07e54/profile`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`
        },
        body: JSON.stringify(formData)
      });

      console.log('ProfileSetup: Response status:', response.status);

      if (!response.ok) {
        const result = await response.json();
        console.error('ProfileSetup: Error response:', result);
        toast.error(`Profile setup error: ${result.error || 'Unknown error'}`);
        return;
      }

      const result = await response.json();
      console.log('ProfileSetup: Success response:', result);
      toast.success('Profile setup complete!');
      onProfileComplete();
    } catch (error) {
      console.error('ProfileSetup: Network error:', error);
      
      if (error.name === 'TypeError' && error.message.includes('Failed to fetch')) {
        toast.error('Unable to connect to server. Please check your connection and try again.');
      } else {
        toast.error('An error occurred while setting up your profile');
      }
    } finally {
      setIsLoading(false);
    }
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
          <p className="text-gray-600">Let's set up your profile</p>
        </div>

        <Card className="shadow-xl border-0 bg-white/80 backdrop-blur-sm">
          <CardHeader className="text-center">
            <CardTitle>Complete Your Profile</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="name">Full Name *</Label>
                <Input
                  id="name"
                  name="name"
                  type="text"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="Enter your full name"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">Phone Number</Label>
                <Input
                  id="phone"
                  name="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={handleInputChange}
                  placeholder="Your contact number"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="address">Address</Label>
                <Textarea
                  id="address"
                  name="address"
                  value={formData.address}
                  onChange={handleInputChange}
                  placeholder="Your location (helps with local connections)"
                  rows={3}
                />
              </div>

              <div className="space-y-4">
                <Label>Choose Your Role *</Label>
                <RadioGroup 
                  value={formData.role} 
                  onValueChange={handleRoleChange}
                  className="space-y-4"
                >
                  <Label 
                    htmlFor="donor" 
                    className="flex items-center space-x-3 p-4 border rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
                  >
                    <RadioGroupItem value="donor" id="donor" />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <Gift className="w-5 h-5 text-green-600" />
                        <span className="font-medium">
                          Food Donor
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 mt-1">
                        I want to share excess food with my community
                      </p>
                    </div>
                  </Label>

                  <Label 
                    htmlFor="consumer" 
                    className="flex items-center space-x-3 p-4 border rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
                  >
                    <RadioGroupItem value="consumer" id="consumer" />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <ShoppingBasket className="w-5 h-5 text-blue-600" />
                        <span className="font-medium">
                          Food Consumer
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 mt-1">
                        I want to find and claim available food donations
                      </p>
                    </div>
                  </Label>
                </RadioGroup>
              </div>

              <Button 
                type="submit" 
                className="w-full bg-green-600 hover:bg-green-700" 
                disabled={isLoading}
              >
                {isLoading ? 'Setting Up Profile...' : 'Complete Setup'}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="text-center mt-6">
          <p className="text-sm text-gray-600">
            You can update your profile information anytime from your dashboard
          </p>
        </div>
      </div>
    </div>
  );
}
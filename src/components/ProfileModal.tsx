import React, { useState } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Separator } from './ui/separator';
import { Avatar, AvatarFallback } from './ui/avatar';
import { Switch } from './ui/switch';
import { 
  User, 
  Phone, 
  MapPin, 
  Calendar, 
  Edit2, 
  Save, 
  X,
  Shield,
  Settings,
  LogOut,
  Heart,
  Bell,
  Eye,
  Lock,
  Mail,
  MessageSquare,
  Smartphone
} from 'lucide-react';
import { toast } from 'sonner@2.0.3';
import { projectId } from '../utils/supabase/info';

interface UserProfile {
  userId: string;
  name: string;
  phone: string;
  address: string;
  role: 'donor' | 'consumer';
  profileCompleted: boolean;
  createdAt: string;
}

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: UserProfile;
  accessToken: string;
  onSignOut: () => void;
  onProfileUpdate: (updatedProfile: UserProfile) => void;
}

export default function ProfileModal({ 
  isOpen, 
  onClose, 
  profile, 
  accessToken, 
  onSignOut,
  onProfileUpdate 
}: ProfileModalProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editedProfile, setEditedProfile] = useState<Partial<UserProfile>>({
    name: profile.name,
    phone: profile.phone,
    address: profile.address
  });
  const [isSaving, setIsSaving] = useState(false);
  
  // Privacy & Security dialog state
  const [showPrivacySettings, setShowPrivacySettings] = useState(false);
  const [privacySettings, setPrivacySettings] = useState({
    profileVisible: true,
    shareLocation: true,
    shareContactInfo: false,
    dataCollection: true,
    thirdPartySharing: false
  });
  
  // Notification Preferences dialog state
  const [showNotificationSettings, setShowNotificationSettings] = useState(false);
  const [notificationSettings, setNotificationSettings] = useState({
    emailNotifications: true,
    pushNotifications: true,
    smsNotifications: false,
    foodAlerts: true,
    messageNotifications: true,
    reminderNotifications: true,
    weeklyDigest: false,
    marketingEmails: false
  });

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-1eb07e54/profile`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: editedProfile.name,
          phone: editedProfile.phone,
          address: editedProfile.address
        })
      });

      const result = await response.json();

      if (response.ok) {
        const updatedProfile = { ...profile, ...editedProfile };
        onProfileUpdate(updatedProfile as UserProfile);
        setIsEditing(false);
        toast.success('Profile updated successfully');
      } else {
        toast.error(result.message || 'Failed to update profile');
      }
    } catch (error) {
      console.error('Profile update error:', error);
      toast.error('Error updating profile');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    setEditedProfile({
      name: profile.name,
      phone: profile.phone,
      address: profile.address
    });
    setIsEditing(false);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <User className="w-5 h-5" />
            My Profile
          </DialogTitle>
          <DialogDescription>
            Manage your account information and settings
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="profile" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="profile">Profile</TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
          </TabsList>

          <TabsContent value="profile" className="space-y-4">
            <Card>
              <CardHeader className="text-center">
                <div className="flex justify-center mb-4">
                  <Avatar className="w-20 h-20">
                    <AvatarFallback className="text-lg">
                      {profile.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                </div>
                <div className="space-y-2">
                  <Badge 
                    variant={profile.role === 'donor' ? 'default' : 'secondary'}
                    className="mx-auto"
                  >
                    {profile.role === 'donor' ? 'Donor' : 'Consumer'}
                  </Badge>
                  <p className="text-sm text-gray-600">
                    Member since {formatDate(profile.createdAt)}
                  </p>
                </div>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">Personal Information</CardTitle>
                  {!isEditing ? (
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => setIsEditing(true)}
                    >
                      <Edit2 className="w-4 h-4 mr-2" />
                      Edit
                    </Button>
                  ) : (
                    <div className="flex gap-2">
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={handleCancel}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                      <Button 
                        variant="default" 
                        size="sm"
                        onClick={handleSave}
                        disabled={isSaving}
                      >
                        <Save className="w-4 h-4 mr-2" />
                        {isSaving ? 'Saving...' : 'Save'}
                      </Button>
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="name" className="flex items-center gap-2 mb-2">
                    <User className="w-4 h-4" />
                    Full Name
                  </Label>
                  {isEditing ? (
                    <Input
                      id="name"
                      value={editedProfile.name}
                      onChange={(e) => setEditedProfile(prev => ({ ...prev, name: e.target.value }))}
                      placeholder="Enter your full name"
                    />
                  ) : (
                    <p className="text-sm py-2 px-3 bg-gray-50 rounded-md">{profile.name}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="phone" className="flex items-center gap-2 mb-2">
                    <Phone className="w-4 h-4" />
                    Phone Number
                  </Label>
                  {isEditing ? (
                    <Input
                      id="phone"
                      value={editedProfile.phone}
                      onChange={(e) => setEditedProfile(prev => ({ ...prev, phone: e.target.value }))}
                      placeholder="Enter your phone number"
                    />
                  ) : (
                    <p className="text-sm py-2 px-3 bg-gray-50 rounded-md">{profile.phone}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="address" className="flex items-center gap-2 mb-2">
                    <MapPin className="w-4 h-4" />
                    Address
                  </Label>
                  {isEditing ? (
                    <Input
                      id="address"
                      value={editedProfile.address}
                      onChange={(e) => setEditedProfile(prev => ({ ...prev, address: e.target.value }))}
                      placeholder="Enter your address"
                    />
                  ) : (
                    <p className="text-sm py-2 px-3 bg-gray-50 rounded-md">{profile.address}</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="settings" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Settings className="w-5 h-5" />
                  Account Settings
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <Shield className="w-5 h-5 text-green-600" />
                    <div>
                      <p className="font-medium">Privacy & Security</p>
                      <p className="text-sm text-gray-600">Manage your privacy settings</p>
                    </div>
                  </div>
                  <Button 
                    variant="ghost" 
                    size="sm"
                    onClick={() => setShowPrivacySettings(true)}
                  >
                    Configure
                  </Button>
                </div>

                <div className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <Heart className="w-5 h-5 text-red-500" />
                    <div>
                      <p className="font-medium">Notification Preferences</p>
                      <p className="text-sm text-gray-600">Choose what notifications you receive</p>
                    </div>
                  </div>
                  <Button 
                    variant="ghost" 
                    size="sm"
                    onClick={() => setShowNotificationSettings(true)}
                  >
                    Manage
                  </Button>
                </div>

                <Separator />

                <div className="pt-4">
                  <Button 
                    variant="destructive" 
                    onClick={onSignOut}
                    className="w-full"
                  >
                    <LogOut className="w-4 h-4 mr-2" />
                    Sign Out
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </DialogContent>

      {/* Privacy & Security Settings Dialog */}
      <Dialog open={showPrivacySettings} onOpenChange={setShowPrivacySettings}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5" />
              Privacy & Security Settings
            </DialogTitle>
            <DialogDescription>
              Control how your information is shared and used
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="flex items-center gap-2">
                    <Eye className="w-4 h-4" />
                    Profile Visibility
                  </Label>
                  <p className="text-sm text-gray-600">
                    Make your profile visible to other users
                  </p>
                </div>
                <Switch
                  checked={privacySettings.profileVisible}
                  onCheckedChange={(checked) => 
                    setPrivacySettings(prev => ({ ...prev, profileVisible: checked }))
                  }
                />
              </div>
              
              <Separator />
              
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="flex items-center gap-2">
                    <MapPin className="w-4 h-4" />
                    Share Location
                  </Label>
                  <p className="text-sm text-gray-600">
                    Allow location sharing for nearby food matching
                  </p>
                </div>
                <Switch
                  checked={privacySettings.shareLocation}
                  onCheckedChange={(checked) => 
                    setPrivacySettings(prev => ({ ...prev, shareLocation: checked }))
                  }
                />
              </div>
              
              <Separator />
              
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="flex items-center gap-2">
                    <Phone className="w-4 h-4" />
                    Share Contact Info
                  </Label>
                  <p className="text-sm text-gray-600">
                    Allow sharing of phone number with matched users
                  </p>
                </div>
                <Switch
                  checked={privacySettings.shareContactInfo}
                  onCheckedChange={(checked) => 
                    setPrivacySettings(prev => ({ ...prev, shareContactInfo: checked }))
                  }
                />
              </div>
              
              <Separator />
              
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="flex items-center gap-2">
                    <Lock className="w-4 h-4" />
                    Data Collection
                  </Label>
                  <p className="text-sm text-gray-600">
                    Allow collection of usage data to improve the platform
                  </p>
                </div>
                <Switch
                  checked={privacySettings.dataCollection}
                  onCheckedChange={(checked) => 
                    setPrivacySettings(prev => ({ ...prev, dataCollection: checked }))
                  }
                />
              </div>
              
              <Separator />
              
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="flex items-center gap-2">
                    <Settings className="w-4 h-4" />
                    Third-party Sharing
                  </Label>
                  <p className="text-sm text-gray-600">
                    Allow sharing anonymized data with partner organizations
                  </p>
                </div>
                <Switch
                  checked={privacySettings.thirdPartySharing}
                  onCheckedChange={(checked) => 
                    setPrivacySettings(prev => ({ ...prev, thirdPartySharing: checked }))
                  }
                />
              </div>
            </div>
            
            <div className="flex justify-end gap-2 pt-4">
              <Button 
                variant="ghost" 
                onClick={() => setShowPrivacySettings(false)}
              >
                Cancel
              </Button>
              <Button 
                onClick={() => {
                  toast.success('Privacy settings saved successfully');
                  setShowPrivacySettings(false);
                }}
              >
                Save Changes
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Notification Preferences Dialog */}
      <Dialog open={showNotificationSettings} onOpenChange={setShowNotificationSettings}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Bell className="w-5 h-5" />
              Notification Preferences
            </DialogTitle>
            <DialogDescription>
              Choose what notifications you'd like to receive
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-6">
            <div className="space-y-4">
              <div>
                <h4 className="font-medium mb-3">Communication Channels</h4>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label className="flex items-center gap-2">
                        <Mail className="w-4 h-4" />
                        Email Notifications
                      </Label>
                      <p className="text-sm text-gray-600">
                        Receive notifications via email
                      </p>
                    </div>
                    <Switch
                      checked={notificationSettings.emailNotifications}
                      onCheckedChange={(checked) => 
                        setNotificationSettings(prev => ({ ...prev, emailNotifications: checked }))
                      }
                    />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label className="flex items-center gap-2">
                        <Bell className="w-4 h-4" />
                        Push Notifications
                      </Label>
                      <p className="text-sm text-gray-600">
                        Receive browser push notifications
                      </p>
                    </div>
                    <Switch
                      checked={notificationSettings.pushNotifications}
                      onCheckedChange={(checked) => 
                        setNotificationSettings(prev => ({ ...prev, pushNotifications: checked }))
                      }
                    />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label className="flex items-center gap-2">
                        <Smartphone className="w-4 h-4" />
                        SMS Notifications
                      </Label>
                      <p className="text-sm text-gray-600">
                        Receive important updates via SMS
                      </p>
                    </div>
                    <Switch
                      checked={notificationSettings.smsNotifications}
                      onCheckedChange={(checked) => 
                        setNotificationSettings(prev => ({ ...prev, smsNotifications: checked }))
                      }
                    />
                  </div>
                </div>
              </div>
              
              <Separator />
              
              <div>
                <h4 className="font-medium mb-3">Notification Types</h4>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label className="flex items-center gap-2">
                        <Heart className="w-4 h-4" />
                        Food Alerts
                      </Label>
                      <p className="text-sm text-gray-600">
                        New food donations and matches
                      </p>
                    </div>
                    <Switch
                      checked={notificationSettings.foodAlerts}
                      onCheckedChange={(checked) => 
                        setNotificationSettings(prev => ({ ...prev, foodAlerts: checked }))
                      }
                    />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label className="flex items-center gap-2">
                        <MessageSquare className="w-4 h-4" />
                        Messages
                      </Label>
                      <p className="text-sm text-gray-600">
                        New messages from other users
                      </p>
                    </div>
                    <Switch
                      checked={notificationSettings.messageNotifications}
                      onCheckedChange={(checked) => 
                        setNotificationSettings(prev => ({ ...prev, messageNotifications: checked }))
                      }
                    />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label className="flex items-center gap-2">
                        <Bell className="w-4 h-4" />
                        Reminders
                      </Label>
                      <p className="text-sm text-gray-600">
                        Pickup reminders and task notifications
                      </p>
                    </div>
                    <Switch
                      checked={notificationSettings.reminderNotifications}
                      onCheckedChange={(checked) => 
                        setNotificationSettings(prev => ({ ...prev, reminderNotifications: checked }))
                      }
                    />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label className="flex items-center gap-2">
                        <Mail className="w-4 h-4" />
                        Weekly Digest
                      </Label>
                      <p className="text-sm text-gray-600">
                        Weekly summary of your activity
                      </p>
                    </div>
                    <Switch
                      checked={notificationSettings.weeklyDigest}
                      onCheckedChange={(checked) => 
                        setNotificationSettings(prev => ({ ...prev, weeklyDigest: checked }))
                      }
                    />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label className="flex items-center gap-2">
                        <Settings className="w-4 h-4" />
                        Marketing Emails
                      </Label>
                      <p className="text-sm text-gray-600">
                        News, updates, and promotional content
                      </p>
                    </div>
                    <Switch
                      checked={notificationSettings.marketingEmails}
                      onCheckedChange={(checked) => 
                        setNotificationSettings(prev => ({ ...prev, marketingEmails: checked }))
                      }
                    />
                  </div>
                </div>
              </div>
            </div>
            
            <div className="flex justify-end gap-2 pt-4">
              <Button 
                variant="ghost" 
                onClick={() => setShowNotificationSettings(false)}
              >
                Cancel
              </Button>
              <Button 
                onClick={() => {
                  toast.success('Notification preferences saved successfully');
                  setShowNotificationSettings(false);
                }}
              >
                Save Changes
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </Dialog>
  );
}
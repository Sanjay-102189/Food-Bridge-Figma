import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { toast } from 'sonner@2.0.3';
import { Map, MapPin, Navigation, RefreshCw, Gift, Clock, User } from 'lucide-react';
import { projectId } from '../../utils/supabase/info';
import LeafletMap from '../LeafletMap';
import { geocodeAddressSync } from '../../utils/geocoding';

interface MapViewProps {
  accessToken: string;
}

interface Donation {
  id: string;
  donorId: string;
  donorName: string;
  title: string;
  description: string;
  category: string;
  quantity: string;
  expiryTime: string;
  location: string;
  contact: string;
  status: 'available' | 'claimed';
  createdAt: string;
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

export default function MapView({ accessToken }: MapViewProps) {
  const [donations, setDonations] = useState<Donation[]>([]);
  const [selectedDonation, setSelectedDonation] = useState<Donation | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [userLocation, setUserLocation] = useState<{lat: number, lng: number} | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);

  useEffect(() => {
    fetchUserProfile();
    fetchDonations();
  }, []);

  useEffect(() => {
    if (userProfile?.address) {
      // Use user's address as default location if no geolocation
      const addressCoordinates = geocodeAddress(userProfile.address);
      setUserLocation(addressCoordinates);
    } else {
      // Fallback to current location
      getCurrentLocation();
    }
  }, [userProfile]);

  const fetchUserProfile = async () => {
    try {
      console.log('MapView: Fetching user profile...');
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-1eb07e54/profile`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      console.log('MapView: Profile response status:', response.status);
      const result = await response.json();
      
      if (response.ok && result.profile) {
        console.log('MapView: Profile fetched successfully:', result.profile);
        setUserProfile(result.profile);
      } else {
        console.log('MapView: No profile found or error:', result);
      }
    } catch (error) {
      console.error('MapView: Error fetching user profile:', error);
    }
  };

  const geocodeAddress = (address: string): { lat: number; lng: number } => {
    const result = geocodeAddressSync(address);
    return { lat: result.lat, lng: result.lng };
  };

  const fetchDonations = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-1eb07e54/donations`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      const result = await response.json();

      if (response.ok) {
        setDonations(result.donations || []);
      } else {
        console.error('Error fetching donations:', result.error);
        // Don't show error toast, just log it
      }
    } catch (error) {
      console.log('Failed to fetch donations - server may be offline:', error);
      // Don't show error toast for network failures
      // The server status indicator in the app shows this already
    } finally {
      setIsLoading(false);
    }
  };

  const getCurrentLocation = () => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        },
        (error) => {
          // Silently handle geolocation errors and use default location
          // This is expected behavior when users deny location permission
          setUserLocation({ lat: 40.7128, lng: -74.0060 }); // NYC
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 300000
        }
      );
    } else {
      // Geolocation not supported - use default location
      setUserLocation({ lat: 40.7128, lng: -74.0060 }); // NYC
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const getTimeUntilExpiry = (expiryTime: string) => {
    const now = new Date();
    const expiry = new Date(expiryTime);
    const diffMs = expiry.getTime() - now.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);

    if (diffMs < 0) {
      return { text: 'Expired', color: 'text-red-600', urgent: true };
    } else if (diffHours < 6) {
      return { text: `${diffHours}h left`, color: 'text-red-600', urgent: true };
    } else if (diffHours < 24) {
      return { text: `${diffHours}h left`, color: 'text-orange-600', urgent: false };
    } else {
      return { text: `${diffDays}d left`, color: 'text-green-600', urgent: false };
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Map View</h1>
          <p className="text-gray-600">Find food donations near you</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={getCurrentLocation} variant="outline" size="sm">
            <Navigation className="w-4 h-4 mr-2" />
            My Location
          </Button>
          <Button onClick={fetchDonations} variant="outline" size="sm" disabled={isLoading}>
            <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Interactive Leaflet Map */}
        <div className="lg:col-span-2">
          <Card className="overflow-hidden">
            <CardContent className="p-0">
              <LeafletMap
                donations={donations}
                userLocation={userLocation}
                onMarkerClick={setSelectedDonation}
                height="600px"
                className="w-full"
              />
            </CardContent>
          </Card>
        </div>

        {/* Donations List */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="w-5 h-5 text-blue-600" />
                Nearby Donations ({donations.length})
              </CardTitle>
            </CardHeader>
          </Card>

          <div className="space-y-3 max-h-[500px] overflow-y-auto">
            {isLoading ? (
              [...Array(3)].map((_, i) => (
                <Card key={i} className="animate-pulse">
                  <CardContent className="p-4">
                    <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                    <div className="h-3 bg-gray-200 rounded w-1/2 mb-2"></div>
                    <div className="h-3 bg-gray-200 rounded w-2/3"></div>
                  </CardContent>
                </Card>
              ))
            ) : donations.length === 0 ? (
              <Card>
                <CardContent className="text-center py-8">
                  <MapPin className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                  <p className="text-gray-600">No donations found</p>
                </CardContent>
              </Card>
            ) : (
              donations.map((donation) => {
                const timeInfo = getTimeUntilExpiry(donation.expiryTime);
                
                return (
                  <Card 
                    key={donation.id} 
                    className={`cursor-pointer transition-all hover:shadow-md ${
                      selectedDonation?.id === donation.id ? 'ring-2 ring-blue-500 bg-blue-50' : ''
                    }`}
                    onClick={() => setSelectedDonation(donation)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between mb-2">
                        <h4 className="font-medium text-gray-900">{donation.title}</h4>
                        <Badge variant="secondary" className="text-xs">
                          {donation.category}
                        </Badge>
                      </div>
                      
                      <div className="space-y-1 text-sm text-gray-600">
                        <div className="flex items-center gap-2">
                          <MapPin className="w-3 h-3" />
                          <span className="truncate">{donation.location}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Gift className="w-3 h-3" />
                          <span>{donation.quantity}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Clock className="w-3 h-3" />
                          <span className={timeInfo.color}>
                            {timeInfo.text}
                            {timeInfo.urgent && <span className="ml-1">⚡</span>}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <User className="w-3 h-3" />
                          <span>{donation.donorName}</span>
                        </div>
                      </div>

                      {selectedDonation?.id === donation.id && (
                        <div className="mt-3 pt-3 border-t">
                          <p className="text-sm text-gray-700 mb-2">{donation.description}</p>
                          <div className="text-xs text-gray-500">
                            Posted: {formatDate(donation.createdAt)}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })
            )}
          </div>

          {/* Map Legend */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Map Legend</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex items-center gap-2 text-sm">
                <div className="w-3 h-3 bg-red-500 rounded-full border border-white"></div>
                <span className="text-gray-600">Urgent (expires soon)</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <div className="w-3 h-3 bg-green-500 rounded-full border border-white"></div>
                <span className="text-gray-600">Available donations</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <div className="w-3 h-3 bg-blue-500 rounded-full border border-white"></div>
                <span className="text-gray-600">Recently posted</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <div className="w-3 h-3 bg-purple-500 rounded-full border border-white"></div>
                <span className="text-gray-600">Your location</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
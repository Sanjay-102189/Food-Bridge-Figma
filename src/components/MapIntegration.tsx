import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from './ui/dialog';
import { 
  MapPin, 
  Navigation, 
  Phone, 
  Clock, 
  Gift,
  ExternalLink,
  Locate,
  Map as MapIcon,
  AlertCircle,
  Car,
  User
} from 'lucide-react';
import { toast } from 'sonner@2.0.3';
import { 
  geocodeAddress, 
  calculateDistance, 
  formatDistance, 
  estimateTravelTime, 
  openGoogleMapsNavigation, 
  openGoogleMapsSearch 
} from '../utils/geocoding';

interface MapIntegrationProps {
  transactions: any[];
  userLocation?: { lat: number; lng: number };
  onRequestLocation?: () => void;
}

interface LocationInfo {
  address: string;
  coordinates?: { lat: number; lng: number };
  distance?: string;
  estimatedTime?: string;
}

export default function MapIntegration({ 
  transactions, 
  userLocation,
  onRequestLocation 
}: MapIntegrationProps) {
  const [selectedTransaction, setSelectedTransaction] = useState<any>(null);
  const [mapMode, setMapMode] = useState<'driving' | 'walking'>('driving');

  // Filter transactions that are in progress and need pickup/delivery coordination
  const activeTransactions = transactions.filter(t => 
    ['accepted', 'in_progress'].includes(t.status)
  );

  const parseLocation = (locationString: string): LocationInfo => {
    return {
      address: locationString,
      coordinates: undefined, // Will be populated async
      distance: undefined,
      estimatedTime: undefined
    };
  };

  // Geocode locations when component mounts
  useEffect(() => {
    const geocodeTransactionLocations = async () => {
      for (const transaction of activeTransactions) {
        const result = await geocodeAddress(transaction.location);
        if (result && userLocation) {
          const distanceKm = calculateDistance(
            userLocation.lat,
            userLocation.lng,
            result.lat,
            result.lng
          );
          transaction._geocoded = {
            coordinates: { lat: result.lat, lng: result.lng },
            distance: formatDistance(distanceKm),
            estimatedTime: estimateTravelTime(distanceKm, mapMode)
          };
        }
      }
    };

    if (activeTransactions.length > 0) {
      geocodeTransactionLocations();
    }
  }, [activeTransactions, userLocation, mapMode]);

  const openInGoogleMaps = (location: LocationInfo) => {
    openGoogleMapsSearch(location.address);
  };

  const openNavigation = (location: LocationInfo, mode: 'driving' | 'walking' = 'driving') => {
    if (userLocation && location.coordinates) {
      openGoogleMapsNavigation(
        userLocation.lat,
        userLocation.lng,
        location.coordinates.lat,
        location.coordinates.lng,
        mode
      );
    } else {
      // Fallback to search if coordinates aren't available
      openInGoogleMaps(location);
    }
  };

  const requestCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by this browser');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        if (onRequestLocation) {
          onRequestLocation();
        }
        toast.success('Location access granted');
      },
      (error) => {
        // Only show toast for non-permission errors
        if (error.code !== error.PERMISSION_DENIED) {
          let errorMessage = 'Unable to access your location';
          switch(error.code) {
            case error.POSITION_UNAVAILABLE:
              errorMessage = 'Location information unavailable';
              break;
            case error.TIMEOUT:
              errorMessage = 'Location request timed out';
              break;
          }
          toast.error(errorMessage);
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 300000 // 5 minutes
      }
    );
  };

  if (activeTransactions.length === 0) {
    return (
      <Card>
        <CardContent className="text-center py-12">
          <MapPin className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No active pickups</h3>
          <p className="text-gray-600">
            When you have ongoing transactions, pickup locations and navigation will appear here.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Location Access */}
      {!userLocation && (
        <Card className="border-yellow-200 bg-yellow-50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-yellow-600" />
              <div className="flex-1">
                <p className="text-sm font-medium text-yellow-800">
                  Enable location access for better navigation
                </p>
                <p className="text-xs text-yellow-600">
                  Get accurate directions and estimated travel times
                </p>
              </div>
              <Button 
                onClick={requestCurrentLocation}
                size="sm"
                variant="outline"
                className="border-yellow-300"
              >
                <Locate className="w-4 h-4 mr-2" />
                Enable
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Active Transactions Map */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapIcon className="w-5 h-5" />
            Pickup Locations ({activeTransactions.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {activeTransactions.map((transaction) => {
              const location = parseLocation(transaction.location);
              
              return (
                <div key={transaction.id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center gap-2">
                        <h4 className="font-medium">{transaction.foodTitle}</h4>
                        <Badge 
                          variant={transaction.status === 'accepted' ? 'secondary' : 'default'}
                          className="text-xs"
                        >
                          {transaction.status === 'accepted' ? 'Ready for pickup' : 'In progress'}
                        </Badge>
                      </div>
                      
                      <div className="space-y-1 text-sm text-gray-600">
                        <div className="flex items-center gap-2">
                          <MapPin className="w-4 h-4" />
                          <span>{location.address}</span>
                        </div>
                        
                        {location.distance && location.estimatedTime && (
                          <div className="flex items-center gap-4 text-xs">
                            <div className="flex items-center gap-1">
                              <Navigation className="w-3 h-3" />
                              <span>{location.distance}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              <span>{location.estimatedTime}</span>
                            </div>
                          </div>
                        )}

                        <div className="flex items-center gap-2">
                          <Gift className="w-4 h-4" />
                          <span>{transaction.foodQuantity}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col gap-2">
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => setSelectedTransaction(transaction)}
                          >
                            <MapIcon className="w-4 h-4 mr-2" />
                            Details
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Pickup Details</DialogTitle>
                            <DialogDescription>
                              View detailed information about the pickup location and navigate to it.
                            </DialogDescription>
                          </DialogHeader>
                          
                          {selectedTransaction && (
                            <LocationDetailsModal 
                              transaction={selectedTransaction}
                              location={parseLocation(selectedTransaction.location)}
                              userLocation={userLocation}
                              onOpenMaps={openInGoogleMaps}
                              onNavigate={openNavigation}
                              mapMode={mapMode}
                              setMapMode={setMapMode}
                            />
                          )}
                        </DialogContent>
                      </Dialog>

                      <Button
                        onClick={() => openNavigation(location, mapMode)}
                        size="sm"
                        className="bg-green-600 hover:bg-green-700"
                      >
                        <Navigation className="w-4 h-4 mr-2" />
                        Navigate
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// Separate component for location details modal
function LocationDetailsModal({ 
  transaction, 
  location, 
  userLocation, 
  onOpenMaps, 
  onNavigate, 
  mapMode, 
  setMapMode 
}: {
  transaction: any;
  location: LocationInfo;
  userLocation?: { lat: number; lng: number };
  onOpenMaps: (location: LocationInfo) => void;
  onNavigate: (location: LocationInfo, mode: 'driving' | 'walking') => void;
  mapMode: 'driving' | 'walking';
  setMapMode: (mode: 'driving' | 'walking') => void;
}) {
  return (
    <div className="space-y-6">
      {/* Transaction Info */}
      <div className="space-y-3">
        <div>
          <h3 className="font-medium mb-2">{transaction.foodTitle}</h3>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-gray-500">Quantity:</span>
              <p>{transaction.foodQuantity}</p>
            </div>
            <div>
              <span className="text-gray-500">Status:</span>
              <p className="capitalize">{transaction.status.replace('_', ' ')}</p>
            </div>
            <div>
              <span className="text-gray-500">Contact:</span>
              <p>{transaction.donorName}</p>
            </div>
            <div>
              <span className="text-gray-500">Pickup Option:</span>
              <p className="capitalize">{transaction.pickupOption}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Location Details */}
      <div className="space-y-3">
        <h4 className="font-medium">Location Details</h4>
        <div className="p-3 bg-gray-50 rounded-lg">
          <div className="flex items-start gap-3">
            <MapPin className="w-5 h-5 text-gray-500 mt-0.5" />
            <div className="flex-1">
              <p className="font-medium">{location.address}</p>
              {location.distance && location.estimatedTime && (
                <div className="flex gap-4 mt-2 text-sm text-gray-600">
                  <span>Distance: {location.distance}</span>
                  <span>Time: {location.estimatedTime}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {transaction.pickupDetails && (
          <div className="p-3 bg-blue-50 rounded-lg">
            <h5 className="font-medium text-blue-900 mb-2">Pickup Instructions</h5>
            <p className="text-sm text-blue-800">{transaction.pickupDetails}</p>
          </div>
        )}
      </div>

      {/* Travel Mode Selection */}
      <div className="space-y-3">
        <h4 className="font-medium">Travel Mode</h4>
        <div className="flex gap-2">
          <Button
            variant={mapMode === 'driving' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setMapMode('driving')}
          >
            <Car className="w-4 h-4 mr-2" />
            Driving
          </Button>
          <Button
            variant={mapMode === 'walking' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setMapMode('walking')}
          >
            <User className="w-4 h-4 mr-2" />
            Walking
          </Button>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-3">
        <Button
          onClick={() => onOpenMaps(location)}
          variant="outline"
          className="flex-1"
        >
          <ExternalLink className="w-4 h-4 mr-2" />
          Open in Maps
        </Button>
        <Button
          onClick={() => onNavigate(location, mapMode)}
          className="flex-1 bg-green-600 hover:bg-green-700"
        >
          <Navigation className="w-4 h-4 mr-2" />
          Start Navigation
        </Button>
      </div>

      {/* Location Access Warning */}
      {!userLocation && (
        <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
          <div className="flex items-center gap-2 text-yellow-800">
            <AlertCircle className="w-4 h-4" />
            <span className="text-sm">
              Enable location access for precise navigation directions
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
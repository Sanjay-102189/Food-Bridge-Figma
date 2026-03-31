import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { MapPin, RefreshCw, Navigation, Plus } from 'lucide-react';
import LeafletMap from './LeafletMap';

// Sample donation data for demonstration
const sampleDonations = [
  {
    id: '1',
    donorId: 'donor1',
    donorName: 'Raj Sharma',
    title: 'Fresh Vegetables & Fruits',
    description: 'Mixed seasonal vegetables and fresh fruits from our garden harvest.',
    category: 'Fresh Produce',
    quantity: '5-6 people',
    expiryTime: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(), // 4 hours from now
    location: 'Connaught Place, New Delhi, Delhi 110001',
    contact: '+91 98765 43210',
    status: 'available' as const,
    createdAt: new Date().toISOString()
  },
  {
    id: '2',
    donorId: 'donor2',
    donorName: 'Priya Mehta',
    title: 'Homemade Meals',
    description: 'Freshly cooked dal, rice, chapati, and vegetables. Perfect for lunch.',
    category: 'Cooked Food',
    quantity: '8-10 people',
    expiryTime: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(), // 2 hours from now
    location: 'Bandra West, Mumbai, Maharashtra 400050',
    contact: '+91 87654 32109',
    status: 'available' as const,
    createdAt: new Date(Date.now() - 30 * 60 * 1000).toISOString() // 30 minutes ago
  },
  {
    id: '3',
    donorId: 'donor3',
    donorName: 'Chennai Food Bank',
    title: 'Packaged Groceries',
    description: 'Rice, dal, oil, and basic groceries packed in individual family portions.',
    category: 'Groceries',
    quantity: '15-20 families',
    expiryTime: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(), // 3 days from now
    location: 'T. Nagar, Chennai, Tamil Nadu 600017',
    contact: '+91 76543 21098',
    status: 'available' as const,
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString() // 2 hours ago
  },
  {
    id: '4',
    donorId: 'donor4',
    donorName: 'Kolkata Community Kitchen',
    title: 'Evening Snacks',
    description: 'Fresh samosas, tea, and sweets for evening distribution.',
    category: 'Snacks',
    quantity: '25-30 people',
    expiryTime: new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString(), // 6 hours from now
    location: 'Park Street, Kolkata, West Bengal 700016',
    contact: '+91 65432 10987',
    status: 'available' as const,
    createdAt: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString() // 1 hour ago
  },
  {
    id: '5',
    donorId: 'donor5',
    donorName: 'Bangalore IT Cafeteria',
    title: 'Office Surplus Food',
    description: 'Surplus food from office cafeteria - biriyani, salad, and desserts.',
    category: 'Cooked Food',
    quantity: '40-50 people',
    expiryTime: new Date(Date.now() + 30 * 60 * 1000).toISOString(), // 30 minutes from now (urgent!)
    location: 'Electronic City, Bangalore, Karnataka 560100',
    contact: '+91 54321 09876',
    status: 'available' as const,
    createdAt: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString() // 4 hours ago
  }
];

export default function LeafletMapDemo() {
  const [donations, setDonations] = useState(sampleDonations);
  const [selectedDonation, setSelectedDonation] = useState<any>(null);
  const [userLocation, setUserLocation] = useState<{lat: number, lng: number} | null>(null);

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
          // Default to Delhi for demo
          setUserLocation({ lat: 28.6139, lng: 77.2090 });
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 300000
        }
      );
    } else {
      // Geolocation not supported - use default location
      setUserLocation({ lat: 28.6139, lng: 77.2090 });
    }
  };

  const addRandomDonation = () => {
    const locations = [
      'MG Road, Bangalore, Karnataka 560001',
      'Marine Drive, Mumbai, Maharashtra 400020',
      'India Gate, New Delhi, Delhi 110003',
      'Brigade Road, Bangalore, Karnataka 560025',
      'Sector 17, Chandigarh, Punjab 160017'
    ];
    
    const titles = [
      'Fresh Bread & Pastries',
      'Traditional Thali Meals',
      'Organic Vegetables',
      'Packed Lunch Boxes',
      'Dinner Portions'
    ];

    const categories = ['Bakery Items', 'Cooked Food', 'Fresh Produce', 'Lunch', 'Dinner'];
    
    const newDonation = {
      id: Date.now().toString(),
      donorId: 'demo-donor',
      donorName: 'Demo Donor',
      title: titles[Math.floor(Math.random() * titles.length)],
      description: 'Demo food donation for testing map functionality.',
      category: categories[Math.floor(Math.random() * categories.length)],
      quantity: `${Math.floor(Math.random() * 20) + 5} people`,
      expiryTime: new Date(Date.now() + Math.random() * 48 * 60 * 60 * 1000).toISOString(),
      location: locations[Math.floor(Math.random() * locations.length)],
      contact: '+91 99999 88888',
      status: 'available' as const,
      createdAt: new Date().toISOString()
    };

    setDonations(prev => [...prev, newDonation]);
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
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 p-4">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Food Bridge - Interactive Map Demo
          </h1>
          <p className="text-gray-600">
            Leaflet.js + OpenStreetMap integration with real-time food donation markers
          </p>
        </div>

        {/* Controls */}
        <div className="flex flex-wrap justify-center gap-4">
          <Button onClick={getCurrentLocation} variant="outline">
            <Navigation className="w-4 h-4 mr-2" />
            Get My Location
          </Button>
          <Button onClick={addRandomDonation} variant="outline">
            <Plus className="w-4 h-4 mr-2" />
            Add Random Donation
          </Button>
          <Button onClick={() => setDonations(sampleDonations)} variant="outline">
            <RefreshCw className="w-4 h-4 mr-2" />
            Reset to Sample Data
          </Button>
        </div>

        {/* Map and Details */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Map */}
          <div className="lg:col-span-3">
            <Card className="overflow-hidden">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-green-600" />
                  Interactive Food Donation Map ({donations.length} donations)
                </CardTitle>
              </CardHeader>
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

          {/* Selected Donation Details */}
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">
                  {selectedDonation ? 'Donation Details' : 'Select a Marker'}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {selectedDonation ? (
                  <div className="space-y-4">
                    <div>
                      <h3 className="font-medium text-lg mb-2">{selectedDonation.title}</h3>
                      <Badge variant="secondary" className="mb-3">
                        {selectedDonation.category}
                      </Badge>
                      <p className="text-sm text-gray-600 mb-3">
                        {selectedDonation.description}
                      </p>
                    </div>
                    
                    <div className="space-y-2 text-sm">
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-gray-500" />
                        <span className="text-gray-700">{selectedDonation.location}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="w-4 h-4 text-gray-500">🍽️</span>
                        <span className="text-gray-700">{selectedDonation.quantity}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="w-4 h-4 text-gray-500">⏰</span>
                        <span className={getTimeUntilExpiry(selectedDonation.expiryTime).color}>
                          {getTimeUntilExpiry(selectedDonation.expiryTime).text}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="w-4 h-4 text-gray-500">👤</span>
                        <span className="text-gray-700">{selectedDonation.donorName}</span>
                      </div>
                    </div>

                    <div className="pt-3 border-t">
                      <p className="text-xs text-gray-500">
                        Posted: {formatDate(selectedDonation.createdAt)}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <MapPin className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p>Click on a map marker to view donation details</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Features */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Map Features</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                  <span>Interactive markers with popups</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                  <span>Real-time geolocation support</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-purple-500 rounded-full"></div>
                  <span>Responsive design</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                  <span>Color-coded urgency levels</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                  <span>OpenStreetMap integration</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-green-600">{donations.length}</div>
              <div className="text-sm text-gray-600">Total Donations</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-red-600">
                {donations.filter(d => getTimeUntilExpiry(d.expiryTime).urgent).length}
              </div>
              <div className="text-sm text-gray-600">Urgent (&lt; 6 hours)</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-blue-600">
                {donations.filter(d => d.status === 'available').length}
              </div>
              <div className="text-sm text-gray-600">Available</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-purple-600">
                {userLocation ? '1' : '0'}
              </div>
              <div className="text-sm text-gray-600">User Located</div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
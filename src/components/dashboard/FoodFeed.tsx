import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Badge } from '../ui/badge';
import { toast } from 'sonner@2.0.3';
import { 
  Rss, 
  Search, 
  Filter, 
  Clock, 
  MapPin, 
  Phone, 
  Gift, 
  User,
  RefreshCw,
  Heart
} from 'lucide-react';
import { ImageWithFallback } from '../figma/ImageWithFallback';
import { projectId } from '../../utils/supabase/info';

interface FoodFeedProps {
  accessToken: string;
  userRole: string;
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

const foodCategories = [
  'All Categories',
  'Fresh Fruits',
  'Vegetables',
  'Bakery Items',
  'Prepared Meals',
  'Dairy Products',
  'Canned Goods',
  'Dry Goods',
  'Frozen Items',
  'Beverages',
  'Other'
];

export default function FoodFeed({ accessToken, userRole }: FoodFeedProps) {
  const [donations, setDonations] = useState<Donation[]>([]);
  const [filteredDonations, setFilteredDonations] = useState<Donation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All Categories');
  const [isClaimingId, setIsClaimingId] = useState<string | null>(null);

  useEffect(() => {
    fetchDonations();
  }, []);

  useEffect(() => {
    filterDonations();
  }, [donations, searchTerm, selectedCategory]);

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

  const filterDonations = () => {
    let filtered = donations;

    // Filter out expired donations (client-side safety check)
    filtered = filtered.filter(donation => {
      const expiryTime = new Date(donation.expiryTime);
      const now = new Date();
      return expiryTime >= now;
    });

    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(donation =>
        donation.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        donation.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        donation.location.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Filter by category
    if (selectedCategory !== 'All Categories') {
      filtered = filtered.filter(donation => donation.category === selectedCategory);
    }

    setFilteredDonations(filtered);
  };

  const handleClaim = async (donationId: string) => {
    if (userRole !== 'consumer') {
      toast.error('Only consumers can claim food donations');
      return;
    }

    setIsClaimingId(donationId);
    try {
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-1eb07e54/donations/${donationId}/claim`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      const result = await response.json();

      if (response.ok) {
        toast.success('Food claimed successfully! Check "Ongoing Tasks" to coordinate with the donor.');
        fetchDonations(); // Refresh the list
      } else {
        toast.error(`Error claiming food: ${result.error}`);
      }
    } catch (error) {
      console.log('Error claiming donation:', error);
      toast.error('Unable to claim food - server is offline. Please try again later.');
    } finally {
      setIsClaimingId(null);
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
          <h1 className="text-2xl font-bold text-gray-900">Food Feed</h1>
          <p className="text-gray-600">Discover available food donations in your community</p>
        </div>
        <Button onClick={fetchDonations} variant="outline" disabled={isLoading}>
          <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  placeholder="Search food, location, or description..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="sm:w-48">
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger>
                  <Filter className="w-4 h-4 mr-2" />
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  {foodCategories.map((category) => (
                    <SelectItem key={category} value={category}>
                      {category}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Results Count */}
      <div className="flex items-center gap-2 text-sm text-gray-600">
        <Rss className="w-4 h-4" />
        <span>{filteredDonations.length} donation{filteredDonations.length !== 1 ? 's' : ''} available</span>
      </div>

      {/* Donations Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader className="pb-3">
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="h-3 bg-gray-200 rounded w-full"></div>
                <div className="h-3 bg-gray-200 rounded w-2/3"></div>
                <div className="h-8 bg-gray-200 rounded w-1/3"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : filteredDonations.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <div className="mb-6">
              <ImageWithFallback
                src="https://images.unsplash.com/photo-1648090229186-6188eaefcc6a?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxmcmVzaCUyMHZlZ2V0YWJsZXMlMjBkb25hdGlvbnxlbnwxfHx8fDE3NTcwMDc4NDZ8MA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral"
                alt="Fresh vegetables for donation"
                className="w-32 h-32 object-cover rounded-full mx-auto mb-4 opacity-60"
              />
            </div>
            <Heart className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No donations found</h3>
            <p className="text-gray-600 mb-4">
              {donations.length === 0 
                ? "Be the first to share food in your community!" 
                : "Try adjusting your search or filters to find more donations."
              }
            </p>
            {searchTerm || selectedCategory !== 'All Categories' ? (
              <Button 
                variant="outline" 
                onClick={() => {
                  setSearchTerm('');
                  setSelectedCategory('All Categories');
                }}
              >
                Clear Filters
              </Button>
            ) : null}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredDonations.map((donation) => {
            const timeInfo = getTimeUntilExpiry(donation.expiryTime);
            
            return (
              <Card key={donation.id} className="hover:shadow-lg transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <CardTitle className="text-lg">{donation.title}</CardTitle>
                    <Badge variant="secondary">{donation.category}</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-gray-600 text-sm">{donation.description}</p>
                  
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center gap-2 text-gray-600">
                      <Gift className="w-4 h-4" />
                      <span>{donation.quantity}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4" />
                      <span className={timeInfo.color}>
                        {timeInfo.text}
                        {timeInfo.urgent && <span className="ml-1">⚡</span>}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-gray-600">
                      <MapPin className="w-4 h-4" />
                      <span>{donation.location}</span>
                    </div>
                    <div className="flex items-center gap-2 text-gray-600">
                      <User className="w-4 h-4" />
                      <span>By {donation.donorName}</span>
                    </div>
                    {donation.contact && (
                      <div className="flex items-center gap-2 text-gray-600">
                        <Phone className="w-4 h-4" />
                        <span>{donation.contact}</span>
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t">
                    {userRole === 'consumer' ? (
                      <Button 
                        onClick={() => handleClaim(donation.id)}
                        className="w-full bg-green-600 hover:bg-green-700"
                        disabled={isClaimingId === donation.id}
                      >
                        {isClaimingId === donation.id ? 'Claiming...' : 'Claim Food'}
                      </Button>
                    ) : (
                      <div className="text-center">
                        <p className="text-sm text-gray-500">
                          Switch to Consumer role to claim food
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="text-xs text-gray-500">
                    Posted: {formatDate(donation.createdAt)}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Avatar, AvatarFallback } from '../ui/avatar';
import { Badge } from '../ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { toast } from 'sonner@2.0.3';
import { 
  Trophy, 
  Medal, 
  Star, 
  Crown, 
  Heart, 
  Gift, 
  RefreshCw,
  TrendingUp,
  Award,
  Users,
  Calendar
} from 'lucide-react';
import { projectId } from '../../utils/supabase/info';

interface LeaderboardProps {
  accessToken: string;
}

interface LeaderboardEntry {
  donorId: string;
  donorName: string;
  totalDonations: number;
  totalClaimed: number;
}

export default function Leaderboard({ accessToken }: LeaderboardProps) {
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [timeframe, setTimeframe] = useState('all');

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  const fetchLeaderboard = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-1eb07e54/leaderboard`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      const result = await response.json();

      if (response.ok) {
        setLeaderboard(result.leaderboard || []);
      } else {
        toast.error(`Error fetching leaderboard: ${result.error}`);
      }
    } catch (error) {
      console.error('Error fetching leaderboard:', error);
      toast.error('Error loading leaderboard');
    } finally {
      setIsLoading(false);
    }
  };

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <Crown className="w-6 h-6 text-yellow-500" />;
      case 2:
        return <Medal className="w-6 h-6 text-gray-400" />;
      case 3:
        return <Award className="w-6 h-6 text-orange-500" />;
      default:
        return <span className="w-6 h-6 flex items-center justify-center text-sm font-bold text-gray-500">#{rank}</span>;
    }
  };

  const getBadgeForDonations = (totalClaimed: number) => {
    if (totalClaimed >= 50) return { text: 'Food Hero', color: 'bg-purple-100 text-purple-800' };
    if (totalClaimed >= 25) return { text: 'Community Champion', color: 'bg-blue-100 text-blue-800' };
    if (totalClaimed >= 10) return { text: 'Active Donor', color: 'bg-green-100 text-green-800' };
    if (totalClaimed >= 5) return { text: 'Helper', color: 'bg-yellow-100 text-yellow-800' };
    return { text: 'New Donor', color: 'bg-gray-100 text-gray-800' };
  };

  const mockStats = {
    totalDonations: leaderboard.reduce((sum, entry) => sum + entry.totalDonations, 0),
    totalClaimed: leaderboard.reduce((sum, entry) => sum + entry.totalClaimed, 0),
    activeDonors: leaderboard.length,
    avgPerDonor: leaderboard.length > 0 ? Math.round(leaderboard.reduce((sum, entry) => sum + entry.totalClaimed, 0) / leaderboard.length) : 0
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Leaderboard</h1>
          <p className="text-gray-600">Celebrating our top food sharing heroes</p>
        </div>
        <Button onClick={fetchLeaderboard} variant="outline" disabled={isLoading}>
          <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Community Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 text-center">
            <Gift className="w-8 h-8 text-green-600 mx-auto mb-2" />
            <div className="text-2xl font-bold text-gray-900">{mockStats.totalDonations}</div>
            <div className="text-sm text-gray-600">Total Donations</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <Heart className="w-8 h-8 text-red-600 mx-auto mb-2" />
            <div className="text-2xl font-bold text-gray-900">{mockStats.totalClaimed}</div>
            <div className="text-sm text-gray-600">Food Shared</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <Users className="w-8 h-8 text-blue-600 mx-auto mb-2" />
            <div className="text-2xl font-bold text-gray-900">{mockStats.activeDonors}</div>
            <div className="text-sm text-gray-600">Active Donors</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <TrendingUp className="w-8 h-8 text-purple-600 mx-auto mb-2" />
            <div className="text-2xl font-bold text-gray-900">{mockStats.avgPerDonor}</div>
            <div className="text-sm text-gray-600">Avg per Donor</div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="all" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="all">All Time</TabsTrigger>
          <TabsTrigger value="month">This Month</TabsTrigger>
          <TabsTrigger value="week">This Week</TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="space-y-6">
          {/* Top 3 Podium */}
          {leaderboard.length >= 3 && (
            <Card className="bg-gradient-to-r from-yellow-50 to-orange-50 border-yellow-200">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-center justify-center">
                  <Trophy className="w-6 h-6 text-yellow-600" />
                  Top Contributors
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex justify-center items-end gap-4 mb-6">
                  {/* Second Place */}
                  <div className="text-center">
                    <div className="bg-white rounded-lg p-4 shadow-md">
                      <Avatar className="w-16 h-16 mx-auto mb-2">
                        <AvatarFallback className="bg-gray-100 text-gray-600">
                          {leaderboard[1]?.donorName.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      <Medal className="w-8 h-8 text-gray-400 mx-auto mb-1" />
                      <h3 className="font-semibold text-sm">{leaderboard[1]?.donorName}</h3>
                      <p className="text-xs text-gray-600">{leaderboard[1]?.totalClaimed} shared</p>
                    </div>
                  </div>

                  {/* First Place */}
                  <div className="text-center transform scale-110">
                    <div className="bg-white rounded-lg p-4 shadow-lg border-2 border-yellow-300">
                      <Avatar className="w-20 h-20 mx-auto mb-2">
                        <AvatarFallback className="bg-yellow-100 text-yellow-600">
                          {leaderboard[0]?.donorName.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      <Crown className="w-10 h-10 text-yellow-500 mx-auto mb-1" />
                      <h3 className="font-bold">{leaderboard[0]?.donorName}</h3>
                      <p className="text-sm text-gray-600">{leaderboard[0]?.totalClaimed} shared</p>
                    </div>
                  </div>

                  {/* Third Place */}
                  <div className="text-center">
                    <div className="bg-white rounded-lg p-4 shadow-md">
                      <Avatar className="w-16 h-16 mx-auto mb-2">
                        <AvatarFallback className="bg-gray-100 text-gray-600">
                          {leaderboard[2]?.donorName.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      <Award className="w-8 h-8 text-orange-500 mx-auto mb-1" />
                      <h3 className="font-semibold text-sm">{leaderboard[2]?.donorName}</h3>
                      <p className="text-xs text-gray-600">{leaderboard[2]?.totalClaimed} shared</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Full Leaderboard */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Star className="w-5 h-5 text-blue-600" />
                Complete Rankings
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-4">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="flex items-center gap-4 animate-pulse">
                      <div className="w-8 h-8 bg-gray-200 rounded"></div>
                      <div className="w-12 h-12 bg-gray-200 rounded-full"></div>
                      <div className="flex-1">
                        <div className="h-4 bg-gray-200 rounded w-1/3 mb-2"></div>
                        <div className="h-3 bg-gray-200 rounded w-1/4"></div>
                      </div>
                      <div className="w-16 h-6 bg-gray-200 rounded"></div>
                    </div>
                  ))}
                </div>
              ) : leaderboard.length === 0 ? (
                <div className="text-center py-12">
                  <Trophy className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No rankings yet</h3>
                  <p className="text-gray-600">Start donating food to appear on the leaderboard!</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {leaderboard.map((entry, index) => {
                    const rank = index + 1;
                    const badge = getBadgeForDonations(entry.totalClaimed);
                    
                    return (
                      <div
                        key={entry.donorId}
                        className={`flex items-center gap-4 p-4 rounded-lg transition-colors ${
                          rank <= 3 ? 'bg-gradient-to-r from-yellow-50 to-orange-50' : 'hover:bg-gray-50'
                        }`}
                      >
                        {/* Rank */}
                        <div className="flex items-center justify-center w-8">
                          {getRankIcon(rank)}
                        </div>

                        {/* Avatar */}
                        <Avatar className="w-12 h-12">
                          <AvatarFallback className={rank <= 3 ? 'bg-yellow-100 text-yellow-600' : 'bg-gray-100 text-gray-600'}>
                            {entry.donorName.charAt(0)}
                          </AvatarFallback>
                        </Avatar>

                        {/* Name and Stats */}
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <h3 className="font-semibold text-gray-900">{entry.donorName}</h3>
                            <Badge className={badge.color}>
                              {badge.text}
                            </Badge>
                          </div>
                          <p className="text-sm text-gray-600">
                            {entry.totalDonations} donation{entry.totalDonations !== 1 ? 's' : ''} • {entry.totalClaimed} shared
                          </p>
                        </div>

                        {/* Score */}
                        <div className="text-right">
                          <div className="text-lg font-bold text-gray-900">{entry.totalClaimed}</div>
                          <div className="text-xs text-gray-500">food shared</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="month" className="space-y-6">
          <Card>
            <CardContent className="text-center py-12">
              <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Monthly Rankings</h3>
              <p className="text-gray-600">Monthly leaderboard feature coming soon!</p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="week" className="space-y-6">
          <Card>
            <CardContent className="text-center py-12">
              <TrendingUp className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Weekly Rankings</h3>
              <p className="text-gray-600">Weekly leaderboard feature coming soon!</p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Achievement Badges Info */}
      <Card className="bg-blue-50 border-blue-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-blue-800">
            <Award className="w-5 h-5" />
            Achievement Badges
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <div className="text-center">
              <Badge className="bg-gray-100 text-gray-800 mb-1">New Donor</Badge>
              <p className="text-xs text-gray-600">1+ shared</p>
            </div>
            <div className="text-center">
              <Badge className="bg-yellow-100 text-yellow-800 mb-1">Helper</Badge>
              <p className="text-xs text-gray-600">5+ shared</p>
            </div>
            <div className="text-center">
              <Badge className="bg-green-100 text-green-800 mb-1">Active Donor</Badge>
              <p className="text-xs text-gray-600">10+ shared</p>
            </div>
            <div className="text-center">
              <Badge className="bg-blue-100 text-blue-800 mb-1">Champion</Badge>
              <p className="text-xs text-gray-600">25+ shared</p>
            </div>
            <div className="text-center">
              <Badge className="bg-purple-100 text-purple-800 mb-1">Food Hero</Badge>
              <p className="text-xs text-gray-600">50+ shared</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
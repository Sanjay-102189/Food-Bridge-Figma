import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { 
  Shield, 
  AlertTriangle, 
  CheckCircle, 
  Thermometer, 
  Clock, 
  Users,
  BookOpen,
  Utensils,
  RefrigeratorIcon as Refrigerator
} from 'lucide-react';

export default function FoodSafety() {
  const [expandedCard, setExpandedCard] = useState<string | null>(null);

  const safetyGuidelines = [
    {
      id: 'storage',
      title: 'Proper Food Storage',
      icon: Refrigerator,
      color: 'bg-blue-100 text-blue-800',
      items: [
        'Keep cold foods refrigerated at 40°F (4°C) or below',
        'Store frozen foods at 0°F (-18°C) or below',
        'Keep hot foods at 140°F (60°C) or above',
        'Use airtight containers to prevent contamination',
        'Store raw meat separately from other foods'
      ]
    },
    {
      id: 'handling',
      title: 'Safe Food Handling',
      icon: Users,
      color: 'bg-green-100 text-green-800',
      items: [
        'Wash hands thoroughly before handling food',
        'Use clean utensils and containers',
        'Avoid cross-contamination between raw and cooked foods',
        'Package food in clean, sealed containers',
        'Label containers with preparation date and contents'
      ]
    },
    {
      id: 'timing',
      title: 'Time & Temperature',
      icon: Clock,
      color: 'bg-orange-100 text-orange-800',
      items: [
        'Don\'t leave perishable foods out for more than 2 hours',
        'In hot weather (90°F+), limit to 1 hour',
        'Cool hot foods quickly before storage',
        'Reheat foods to 165°F (74°C) before consuming',
        'When in doubt, throw it out'
      ]
    }
  ];

  const foodCategories = [
    {
      category: 'Fresh Produce',
      shelfLife: '1-7 days',
      tips: ['Check for bruises or soft spots', 'Wash before consuming', 'Store in refrigerator'],
      risk: 'Low'
    },
    {
      category: 'Dairy Products',
      shelfLife: '1-5 days past expiry',
      tips: ['Check smell and texture', 'Keep refrigerated', 'Use within 2 hours if left out'],
      risk: 'Medium'
    },
    {
      category: 'Cooked Meals',
      shelfLife: '3-4 days refrigerated',
      tips: ['Reheat to 165°F before eating', 'Don\'t reheat more than once', 'Check for off odors'],
      risk: 'Medium'
    },
    {
      category: 'Baked Goods',
      shelfLife: '2-3 days at room temp',
      tips: ['Check for mold', 'Store in dry place', 'Freeze for longer storage'],
      risk: 'Low'
    },
    {
      category: 'Canned Goods',
      shelfLife: 'Years if unopened',
      tips: ['Check for dents or rust', 'Use within days once opened', 'Store in cool, dry place'],
      risk: 'Very Low'
    }
  ];

  const warningSignsData = [
    {
      sign: 'Off Smell',
      description: 'Sour, rotten, or unusual odors',
      action: 'Discard immediately'
    },
    {
      sign: 'Changed Texture',
      description: 'Slimy, mushy, or unusually hard',
      action: 'Do not consume'
    },
    {
      sign: 'Visible Mold',
      description: 'Any fuzzy growth or discoloration',
      action: 'Throw away entire item'
    },
    {
      sign: 'Expired Date',
      description: 'Past use-by or best-before date',
      action: 'Evaluate carefully'
    },
    {
      sign: 'Temperature Abuse',
      description: 'Left in danger zone (40-140°F) too long',
      action: 'Discard to be safe'
    }
  ];

  const getRiskColor = (risk: string) => {
    switch (risk.toLowerCase()) {
      case 'very low': return 'bg-green-100 text-green-800';
      case 'low': return 'bg-yellow-100 text-yellow-800';
      case 'medium': return 'bg-orange-100 text-orange-800';
      case 'high': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Food Safety</h1>
        <p className="text-gray-600">Guidelines and best practices for safe food sharing</p>
      </div>

      <Tabs defaultValue="guidelines" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="guidelines">Guidelines</TabsTrigger>
          <TabsTrigger value="categories">Food Types</TabsTrigger>
          <TabsTrigger value="warnings">Warning Signs</TabsTrigger>
          <TabsTrigger value="resources">Resources</TabsTrigger>
        </TabsList>

        <TabsContent value="guidelines" className="space-y-6">
          {/* Safety Guidelines */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {safetyGuidelines.map((guideline) => (
              <Card key={guideline.id} className="hover:shadow-md transition-shadow">
                <CardHeader>
                  <CardTitle className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${guideline.color}`}>
                      <guideline.icon className="w-5 h-5" />
                    </div>
                    {guideline.title}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {guideline.items.map((item, index) => (
                      <li key={index} className="flex items-start gap-2 text-sm">
                        <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Quick Tips */}
          <Card className="bg-green-50 border-green-200">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-green-800">
                <Shield className="w-5 h-5" />
                Quick Safety Reminder
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-green-700">
                <div className="flex items-center gap-2">
                  <Thermometer className="w-4 h-4" />
                  <span>Keep hot foods hot, cold foods cold</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  <span>When in doubt, throw it out</span>
                </div>
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  <span>Practice good hygiene</span>
                </div>
                <div className="flex items-center gap-2">
                  <Utensils className="w-4 h-4" />
                  <span>Use clean utensils and containers</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="categories" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {foodCategories.map((category, index) => (
              <Card key={index} className="hover:shadow-md transition-shadow">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">{category.category}</CardTitle>
                    <Badge className={getRiskColor(category.risk)}>
                      {category.risk} Risk
                    </Badge>
                  </div>
                  <p className="text-sm text-gray-600">
                    Typical shelf life: <span className="font-medium">{category.shelfLife}</span>
                  </p>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <h4 className="font-medium text-sm">Safety Tips:</h4>
                    <ul className="space-y-1">
                      {category.tips.map((tip, tipIndex) => (
                        <li key={tipIndex} className="flex items-start gap-2 text-sm text-gray-600">
                          <CheckCircle className="w-3 h-3 text-green-500 mt-1 flex-shrink-0" />
                          <span>{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="warnings" className="space-y-6">
          <Card className="bg-orange-50 border-orange-200">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-orange-800">
                <AlertTriangle className="w-5 h-5" />
                Warning Signs to Watch For
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {warningSignsData.map((warning, index) => (
                  <div key={index} className="flex items-start gap-4 p-4 bg-white rounded-lg border border-orange-200">
                    <div className="p-2 bg-orange-100 rounded-lg">
                      <AlertTriangle className="w-4 h-4 text-orange-600" />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-medium text-gray-900">{warning.sign}</h4>
                      <p className="text-sm text-gray-600 mt-1">{warning.description}</p>
                      <p className="text-sm font-medium text-orange-700 mt-2">Action: {warning.action}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="resources" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-blue-600" />
                  Educational Resources
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-2">
                  <h4 className="font-medium">Food Safety Guidelines</h4>
                  <ul className="text-sm text-gray-600 space-y-1">
                    <li>• FDA Food Safety Guidelines</li>
                    <li>• USDA Food Storage Chart</li>
                    <li>• WHO Food Safety Facts</li>
                    <li>• Local Health Department Resources</li>
                  </ul>
                </div>
                <div className="space-y-2">
                  <h4 className="font-medium">Temperature Guidelines</h4>
                  <ul className="text-sm text-gray-600 space-y-1">
                    <li>• Refrigerator: 40°F (4°C) or below</li>
                    <li>• Freezer: 0°F (-18°C) or below</li>
                    <li>• Hot foods: 140°F (60°C) or above</li>
                    <li>• Reheating: 165°F (74°C)</li>
                  </ul>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="w-5 h-5 text-green-600" />
                  Best Practices
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-2">
                  <h4 className="font-medium">For Donors</h4>
                  <ul className="text-sm text-gray-600 space-y-1">
                    <li>• Label food with preparation date</li>
                    <li>• Use clean, sealed containers</li>
                    <li>• Provide accurate expiry information</li>
                    <li>• Communicate any allergens</li>
                  </ul>
                </div>
                <div className="space-y-2">
                  <h4 className="font-medium">For Recipients</h4>
                  <ul className="text-sm text-gray-600 space-y-1">
                    <li>• Inspect food before consuming</li>
                    <li>• Follow reheating instructions</li>
                    <li>• Ask about ingredients if allergic</li>
                    <li>• Store properly after pickup</li>
                  </ul>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
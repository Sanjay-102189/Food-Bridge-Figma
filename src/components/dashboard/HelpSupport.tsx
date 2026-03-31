import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../ui/accordion';
import { toast } from 'sonner@2.0.3';
import emailjs from '@emailjs/browser';
import { 
  HelpCircle, 
  MessageCircle, 
  Mail, 
  Phone, 
  Book, 
  Users, 
  Heart,
  Send,
  ChevronRight,
  CheckCircle,
  XCircle,
  MessageSquare
} from 'lucide-react';
import LiveChatDialog from '../LiveChatDialog';
import { createClient } from '../../utils/supabase/client';
import { SUPPORT_CONFIG } from '../../utils/support-config';

export default function HelpSupport() {
  const [accessToken, setAccessToken] = useState<string>('');
  const [isLiveChatOpen, setIsLiveChatOpen] = useState(false);
  const [contactForm, setContactForm] = useState({
    name: '',
    email: '',
    subject: '',
    message: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Ref for form scrolling
  const contactFormRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const getSession = async () => {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.access_token) {
        setAccessToken(session.access_token);
      }
    };
    getSession();
  }, []);

  const faqs = [
    {
      category: 'Getting Started',
      questions: [
        {
          q: 'How do I sign up for Food Bridge?',
          a: 'Simply click the "Sign Up" button on the homepage, choose whether you want to be a donor or consumer, and fill out your profile information.'
        },
        {
          q: 'What\'s the difference between a donor and consumer?',
          a: 'Donors share excess food with the community, while consumers browse and claim available food donations. You can change your role anytime in your profile settings.'
        },
        {
          q: 'Is Food Bridge free to use?',
          a: 'Yes! Food Bridge is completely free for all users. Our mission is to reduce food waste and help communities share resources.'
        }
      ]
    },
    {
      category: 'Donating Food',
      questions: [
        {
          q: 'What types of food can I donate?',
          a: 'You can donate any safe, edible food including fresh produce, prepared meals, baked goods, and packaged items. Please ensure all food is safe and properly labeled.'
        },
        {
          q: 'How do I create a food donation listing?',
          a: 'Go to the "Donate Food" section, click "New Donation", and fill out the form with details about your food including type, quantity, expiry time, and pickup location.'
        },
        {
          q: 'What happens after someone claims my donation?',
          a: 'You\'ll receive a notification with the claimer\'s contact information. Coordinate directly with them for pickup details and timing.'
        }
      ]
    },
    {
      category: 'Claiming Food',
      questions: [
        {
          q: 'How do I find food donations near me?',
          a: 'Browse the "Food Feed" or use the "Map View" to see donations in your area. You can filter by category, location, and freshness.'
        },
        {
          q: 'How do I claim food?',
          a: 'Simply click "Claim Food" on any available donation. You\'ll then receive the donor\'s contact information to coordinate pickup.'
        },
        {
          q: 'What should I check before collecting food?',
          a: 'Always inspect food for freshness, check expiry dates, and follow our food safety guidelines. When in doubt, don\'t consume it.'
        }
      ]
    },
    {
      category: 'Safety & Guidelines',
      questions: [
        {
          q: 'How do I ensure food safety?',
          a: 'Follow our food safety guidelines in the "Food Safety" section. Check expiry dates, inspect food condition, and use proper storage methods.'
        },
        {
          q: 'What if I have food allergies?',
          a: 'Always communicate with donors about ingredients and allergens. Check food labels carefully and ask questions before claiming any donations.'
        },
        {
          q: 'Can I report inappropriate behavior?',
          a: 'Yes, use our contact form or email us directly. We take all reports seriously and will investigate any issues promptly.'
        }
      ]
    }
  ];

  const supportChannels = [
    {
      icon: Mail,
      title: 'Email Support',
      description: 'Get help via email within 24 hours',
      contact: SUPPORT_CONFIG.EMAIL,
      action: 'Send Email',
      onClick: () => handleEmailSupport()
    },
    {
      icon: MessageCircle,
      title: 'Live Chat',
      description: 'Chat with our support team',
      contact: SUPPORT_CONFIG.CHAT_AVAILABLE_HOURS,
      action: 'Start Chat',
      onClick: () => handleLiveChat()
    },
    {
      icon: Phone,
      title: 'Phone Support',
      description: 'Speak directly with our team',
      contact: SUPPORT_CONFIG.PHONE_DISPLAY,
      action: 'Call Now',
      onClick: () => handlePhoneCall()
    }
  ];

  const handleEmailSupport = () => {
    // Scroll to the contact form section
    if (contactFormRef.current) {
      contactFormRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    
    // Pre-fill the subject field
    setContactForm(prev => ({
      ...prev,
      subject: 'Support Request'
    }));
    
    // Auto-focus the subject input after a short delay to allow for scroll completion
    setTimeout(() => {
      const subjectInput = document.getElementById('subject') as HTMLInputElement;
      if (subjectInput) {
        subjectInput.focus();
        // Select the pre-filled text for easy editing
        subjectInput.select();
      }
    }, 500);
    
    // Show toast message
    toast.info('Please fill the form below to send your message.');
  };

  const handleLiveChat = () => {
    if (!accessToken) {
      toast.error('Please sign in to use live chat');
      return;
    }
    setIsLiveChatOpen(true);
  };

  const handlePhoneCall = () => {
    // Direct phone call using tel: protocol
    window.location.href = "tel:9360865008";
  };

  const handleWhatsAppChat = () => {
    // Open WhatsApp with the phone number
    window.open("https://wa.me/919360865008", "_blank");
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setContactForm(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitStatus(null);

    try {
      await emailjs.send(
        'service_emhh86e',
        'template_mf9bquo',
        {
          user_name: contactForm.name,
          user_email: contactForm.email,
          subject: contactForm.subject,
          message: contactForm.message,
        },
        'UdLncnbXhfp_7RP1u'
      );

      setSubmitStatus({
        type: 'success',
        message: 'Your message has been sent successfully! We\'ll get back to you within 24 hours.'
      });

      // Clear form
      setContactForm({
        name: '',
        email: '',
        subject: '',
        message: ''
      });
    } catch (error) {
      console.error('Failed to send email:', error);
      setSubmitStatus({
        type: 'error',
        message: 'Failed to send message. Please try again or contact us directly via email.'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Live Chat Dialog */}
      <LiveChatDialog
        isOpen={isLiveChatOpen}
        onClose={() => setIsLiveChatOpen(false)}
        accessToken={accessToken}
      />

      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Help & Support</h1>
        <p className="text-gray-600">Find answers to common questions and get support</p>
      </div>

      <Tabs defaultValue="faq" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="faq">FAQ</TabsTrigger>
          <TabsTrigger value="contact">Contact Us</TabsTrigger>
          <TabsTrigger value="guides">Guides</TabsTrigger>
        </TabsList>

        <TabsContent value="faq" className="space-y-6">
          {/* Quick Search */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-blue-600" />
                Frequently Asked Questions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="relative mb-6">
                <Input
                  placeholder="Search for answers..."
                  className="pl-10"
                />
                <HelpCircle className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              </div>

              {faqs.map((category, categoryIndex) => (
                <div key={categoryIndex} className="mb-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">{category.category}</h3>
                  <Accordion type="single" collapsible className="space-y-2">
                    {category.questions.map((faq, faqIndex) => (
                      <AccordionItem 
                        key={faqIndex} 
                        value={`${categoryIndex}-${faqIndex}`}
                        className="border rounded-lg px-4"
                      >
                        <AccordionTrigger className="text-left hover:no-underline">
                          {faq.q}
                        </AccordionTrigger>
                        <AccordionContent className="text-gray-600">
                          {faq.a}
                        </AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="contact" className="space-y-6">
          {/* Support Channels */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            {supportChannels.map((channel, index) => (
              <Card key={index} className="hover:shadow-md transition-shadow">
                <CardContent className="p-6 text-center">
                  <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                    <channel.icon className="w-6 h-6 text-blue-600" />
                  </div>
                  <h3 className="font-semibold text-gray-900 mb-2">{channel.title}</h3>
                  <p className="text-sm text-gray-600 mb-2">{channel.description}</p>
                  <p className="text-sm font-medium text-gray-900 mb-4">{channel.contact}</p>
                  <Button variant="outline" size="sm" className="w-full" onClick={channel.onClick}>
                    {channel.action}
                  </Button>
                  {/* Add WhatsApp button for Phone Support */}
                  {channel.title === 'Phone Support' && (
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="w-full mt-2 bg-green-50 hover:bg-green-100 text-green-700 border-green-300" 
                      onClick={handleWhatsAppChat}
                    >
                      <MessageSquare className="w-4 h-4 mr-2" />
                      Chat on WhatsApp
                    </Button>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Contact Form */}
          <div ref={contactFormRef}>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Send className="w-5 h-5 text-green-600" />
                  Send us a Message
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="name">Your Name *</Label>
                      <Input
                        id="name"
                        name="name"
                        value={contactForm.name}
                        onChange={handleInputChange}
                        placeholder="Enter your full name"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="email">Email Address *</Label>
                      <Input
                        id="email"
                        name="email"
                        type="email"
                        value={contactForm.email}
                        onChange={handleInputChange}
                        placeholder="Enter your email"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="subject">Subject *</Label>
                    <Input
                      id="subject"
                      name="subject"
                      value={contactForm.subject}
                      onChange={handleInputChange}
                      placeholder="Brief description of your inquiry"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="message">Message *</Label>
                    <Textarea
                      id="message"
                      name="message"
                      value={contactForm.message}
                      onChange={handleInputChange}
                      placeholder="Describe your question or issue in detail..."
                      rows={5}
                      required
                    />
                  </div>

                  {submitStatus && (
                    <div
                      className={`flex items-center gap-2 ${
                        submitStatus.type === 'success' ? 'text-green-600' : 'text-red-600'
                      }`}
                    >
                      {submitStatus.type === 'success' ? (
                        <CheckCircle className="w-5 h-5" />
                      ) : (
                        <XCircle className="w-5 h-5" />
                      )}
                      <p className="text-sm">{submitStatus.message}</p>
                    </div>
                  )}

                  <Button 
                    type="submit" 
                    className="w-full bg-green-600 hover:bg-green-700"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? 'Sending...' : 'Send Message'}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="guides" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Getting Started Guide */}
            <Card className="hover:shadow-md transition-shadow">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="w-5 h-5 text-blue-600" />
                  Getting Started
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 text-sm mb-4">
                  Learn the basics of using Food Bridge effectively.
                </p>
                <ul className="space-y-2 text-sm text-gray-600">
                  <li className="flex items-center gap-2">
                    <ChevronRight className="w-3 h-3" />
                    Setting up your profile
                  </li>
                  <li className="flex items-center gap-2">
                    <ChevronRight className="w-3 h-3" />
                    Choosing your role
                  </li>
                  <li className="flex items-center gap-2">
                    <ChevronRight className="w-3 h-3" />
                    Understanding the interface
                  </li>
                </ul>
                <Button variant="outline" size="sm" className="w-full mt-4">
                  Read Guide
                </Button>
              </CardContent>
            </Card>

            {/* Donor Guide */}
            <Card className="hover:shadow-md transition-shadow">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Heart className="w-5 h-5 text-green-600" />
                  Donor Guide
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 text-sm mb-4">
                  Best practices for sharing food safely and effectively.
                </p>
                <ul className="space-y-2 text-sm text-gray-600">
                  <li className="flex items-center gap-2">
                    <ChevronRight className="w-3 h-3" />
                    Creating quality listings
                  </li>
                  <li className="flex items-center gap-2">
                    <ChevronRight className="w-3 h-3" />
                    Food safety guidelines
                  </li>
                  <li className="flex items-center gap-2">
                    <ChevronRight className="w-3 h-3" />
                    Coordinating pickups
                  </li>
                </ul>
                <Button variant="outline" size="sm" className="w-full mt-4">
                  Read Guide
                </Button>
              </CardContent>
            </Card>

            {/* Consumer Guide */}
            <Card className="hover:shadow-md transition-shadow">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Book className="w-5 h-5 text-orange-600" />
                  Consumer Guide
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 text-sm mb-4">
                  How to find and safely claim food donations.
                </p>
                <ul className="space-y-2 text-sm text-gray-600">
                  <li className="flex items-center gap-2">
                    <ChevronRight className="w-3 h-3" />
                    Finding nearby donations
                  </li>
                  <li className="flex items-center gap-2">
                    <ChevronRight className="w-3 h-3" />
                    Evaluating food quality
                  </li>
                  <li className="flex items-center gap-2">
                    <ChevronRight className="w-3 h-3" />
                    Pickup etiquette
                  </li>
                </ul>
                <Button variant="outline" size="sm" className="w-full mt-4">
                  Read Guide
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Community Guidelines */}
          <Card className="bg-green-50 border-green-200">
            <CardHeader>
              <CardTitle className="text-green-800">Community Guidelines</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-green-700">
                <div>
                  <h4 className="font-medium mb-2">Be Respectful</h4>
                  <p>Treat all community members with kindness and respect.</p>
                </div>
                <div>
                  <h4 className="font-medium mb-2">Share Safely</h4>
                  <p>Only share food that you would eat yourself.</p>
                </div>
                <div>
                  <h4 className="font-medium mb-2">Communicate Clearly</h4>
                  <p>Provide accurate information and respond promptly.</p>
                </div>
                <div>
                  <h4 className="font-medium mb-2">Help Others</h4>
                  <p>Support fellow community members when possible.</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
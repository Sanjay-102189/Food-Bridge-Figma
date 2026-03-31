import { useState, useEffect, useRef } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { MessageCircle, Send, User, Bot } from 'lucide-react';

interface ChatMessage {
  id: number;
  sender: 'user' | 'agent';
  text: string;
}

interface LiveChatDialogProps {
  isOpen: boolean;
  onClose: () => void;
  accessToken: string;
}

export default function LiveChatDialog({ isOpen, onClose, accessToken }: LiveChatDialogProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Initialize with welcome message
  useEffect(() => {
    if (isOpen && messages.length === 0) {
      const welcomeMessage: ChatMessage = {
        id: Date.now(),
        sender: 'agent',
        text: 'Hello! 👋 Welcome to Food Bridge support. How can I help you today?'
      };
      setMessages([welcomeMessage]);
    }
  }, [isOpen]);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const getSmartResponse = (message: string) => {
    const text = message.toLowerCase().trim();

    // Donate Food
    if (
      text.includes("donate") ||
      text.includes("donation") ||
      text.includes("add food")
    ) {
      return `To donate food:
1️⃣ Go to "Donate Food" from dashboard  
2️⃣ Click "New Donation"  
3️⃣ Fill title, quantity, expiry time  
4️⃣ Add location  
5️⃣ Submit  

Your food will be visible for consumers immediately.`;
    }

    // Claim Food
    if (
      text.includes("claim") ||
      text.includes("consume") ||
      text.includes("get food")
    ) {
      return `To claim food:
1️⃣ Go to "Food Feed"  
2️⃣ Browse available donations  
3️⃣ Click "Claim"  
4️⃣ Wait for donor approval  

You'll receive pickup details after approval.`;
    }

    // View Donations
    if (text.includes("view") || text.includes("my donation")) {
      return `You can view your donations in:
📌 Dashboard → Ongoing Tasks  
📌 Leaderboard (for completed donations)`;
    }

    // Delete Donation
    if (text.includes("delete") || text.includes("remove")) {
      return `To delete a donation:
Go to Ongoing Tasks → Select donation → Click Delete (only if not claimed).`;
    }

    // Leaderboard
    if (text.includes("leader") || text.includes("badge")) {
      return `Leaderboard shows top contributors.

🏅 Badges:
• First Donation  
• 5 Successful Donations  
• 10+ Donations  

More donations = higher rank.`;
    }

    // Map
    if (text.includes("map") || text.includes("location")) {
      return `Map shows nearby available food donations using location filtering.`;
    }

    // Profile
    if (text.includes("profile") || text.includes("account")) {
      return `You can manage your profile from:
Dashboard → Profile  
Update name, contact info and role.`;
    }

    // Food Safety
    if (text.includes("safety") || text.includes("expired")) {
      return `Food Safety Guidelines:
✔️ Check expiry date  
✔️ Store properly  
✔️ Avoid spoiled food  
✔️ Follow hygiene standards`;
    }

    // Greetings
    if (text === "hi" || text === "hello") {
      return `Hello! 👋 How can I assist you today?`;
    }

    // Thank you
    if (text.includes("thank")) {
      return `You're welcome! 😊 Happy to help.`;
    }

    // Default
    return `I can help you with:
• Donating food  
• Claiming food  
• Leaderboard  
• Map usage  
• Profile settings  

Try asking about one of these 😊`;
  };

  const handleSend = () => {
    if (!input.trim()) return;

    const userMsg = {
      id: Date.now(),
      sender: "user" as const,
      text: input,
    };

    const botMsg = {
      id: Date.now() + 1,
      sender: "agent" as const,
      text: getSmartResponse(input),
    };

    setMessages((prev) => [...prev, userMsg, botMsg]);
    setInput("");
  };

  const startNewSession = () => {
    const welcomeMessage: ChatMessage = {
      id: Date.now(),
      sender: 'agent',
      text: 'Hello! 👋 Welcome to Food Bridge support. How can I help you today?'
    };
    setMessages([welcomeMessage]);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl h-[80vh] flex flex-col p-0">
        <DialogHeader className="p-6 pb-4 border-b flex-shrink-0">
          <div className="flex justify-between items-center">
            <div>
              <DialogTitle className="flex items-center gap-2">
                <MessageCircle className="w-5 h-5 text-blue-600" />
                Live Chat Support
              </DialogTitle>
              <DialogDescription>
                Get real-time help from our support team
              </DialogDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={startNewSession}
            >
              New Chat
            </Button>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          <div className="space-y-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 ${
                  msg.sender === 'user' ? 'flex-row-reverse' : ''
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                    msg.sender === 'user'
                      ? 'bg-blue-100'
                      : 'bg-green-100'
                  }`}
                >
                  {msg.sender === 'user' ? (
                    <User className="w-4 h-4 text-blue-600" />
                  ) : (
                    <Bot className="w-4 h-4 text-green-600" />
                  )}
                </div>
                <div
                  className={`flex flex-col max-w-[75%] ${
                    msg.sender === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`rounded-lg p-3 break-words ${
                      msg.sender === 'user'
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 text-gray-900'
                    }`}
                    style={{ wordBreak: 'break-word', whiteSpace: 'pre-wrap' }}
                  >
                    <p className="text-sm">{msg.text}</p>
                  </div>
                </div>
              </div>
            ))}
            
            <div ref={messagesEndRef} />
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="p-4 border-t flex gap-2 flex-shrink-0"
        >
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your message..."
          />
          <Button type="submit" size="icon" disabled={!input.trim()}>
            <Send className="w-4 h-4" />
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
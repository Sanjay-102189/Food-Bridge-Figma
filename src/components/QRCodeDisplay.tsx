import React from 'react';
import { Card, CardContent } from './ui/card';
import { QrCode, Copy } from 'lucide-react';
import { Button } from './ui/button';
import { toast } from 'sonner@2.0.3';

interface QRCodeDisplayProps {
  value: string;
  title?: string;
  description?: string;
  size?: number;
}

export default function QRCodeDisplay({ 
  value, 
  title = "QR Code", 
  description = "Scan or share this code",
  size = 200
}: QRCodeDisplayProps) {
  const copyToClipboard = () => {
    navigator.clipboard.writeText(value).then(() => {
      toast.success('QR code copied to clipboard!');
    }).catch(() => {
      toast.error('Failed to copy QR code');
    });
  };

  // Generate a simple ASCII QR code representation for demonstration
  // In a real app, you might use a proper QR code library like qrcode or react-qr-code
  const generateASCIIQR = (text: string) => {
    const lines = [];
    const pattern = text.split('').map((_, i) => i % 2 === 0 ? '█' : '▒');
    
    for (let i = 0; i < 8; i++) {
      let line = '';
      for (let j = 0; j < 8; j++) {
        const index = (i * 8 + j) % pattern.length;
        line += pattern[index] + pattern[index];
      }
      lines.push(line);
    }
    return lines;
  };

  const qrPattern = generateASCIIQR(value);

  return (
    <Card>
      <CardContent className="p-6 text-center">
        <div className="mb-4">
          <h3 className="font-medium text-lg mb-2">{title}</h3>
          <p className="text-sm text-gray-600">{description}</p>
        </div>
        
        <div className="mb-4">
          <div className="inline-block p-4 bg-white border-2 border-dashed border-gray-300 rounded-lg">
            <div className="mb-3">
              <QrCode className="w-16 h-16 mx-auto text-gray-400" />
            </div>
            
            {/* ASCII QR Code Pattern */}
            <div className="font-mono text-xs leading-none bg-gray-100 p-3 rounded border-dashed border border-gray-300">
              {qrPattern.map((line, index) => (
                <div key={index} className="text-gray-800">{line}</div>
              ))}
            </div>
            
            <div className="mt-3 p-2 bg-gray-50 rounded text-xs font-mono break-all">
              {value}
            </div>
          </div>
        </div>

        <Button 
          onClick={copyToClipboard}
          variant="outline" 
          size="sm"
          className="w-full"
        >
          <Copy className="w-4 h-4 mr-2" />
          Copy Code
        </Button>
      </CardContent>
    </Card>
  );
}
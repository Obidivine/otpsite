// frontend/components/FloatingCommunity.tsx
'use client';

import { useState } from 'react';
import { MessageCircle, Send, X, Users } from 'lucide-react';

export function FloatingCommunity() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3">
      
      {/* Expanded Links */}
      {isOpen && (
        <div className="flex flex-col gap-3 animate-in fade-in slide-in-from-bottom-4 duration-300">
          
          {/* WhatsApp Group */}
          <a
            href="https://whatsapp.com/channel/0029VbEMUXN6buMOVmw7c01l"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 bg-green-600 text-white px-4 py-3 rounded-full shadow-lg hover:bg-green-700 transition-transform hover:scale-105"
          >
            <MessageCircle className="h-5 w-5" />
            <span className="text-sm font-bold">WhatsApp support channel</span>
          </a>

          {/* Telegram Group */}
          <a
            href="https://t.me/otp360official"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 bg-blue-500 text-white px-4 py-3 rounded-full shadow-lg hover:bg-blue-600 transition-transform hover:scale-105"
          >
            <Send className="h-5 w-5" />
            <span className="text-sm font-bold">Telegram support channel</span>
          </a>
        </div>
      )}

      {/* Main Toggle Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="h-14 w-14 rounded-full bg-slate-900 border-2 border-blue-500 text-white flex items-center justify-center shadow-2xl hover:bg-slate-800 transition-all relative"
      >
        {isOpen ? (
          <X className="h-6 w-6" />
        ) : (
          <>
            <Users className="h-6 w-6" />
            {/* Pulsing notification dot to make it catchy */}
            <span className="absolute top-0 right-0 flex h-4 w-4">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-4 w-4 bg-blue-500"></span>
            </span>
          </>
        )}
      </button>
    </div>
  );
}

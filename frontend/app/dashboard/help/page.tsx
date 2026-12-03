// frontend/app/dashboard/help/page.tsx
'use client';

import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  MessageCircle, 
  Smartphone,
  ChevronDown,
  CreditCard,
  Clock,
  ShieldAlert,
  UserCheck,
  Globe,
  RefreshCcw,
  AlertCircle,
  Gift,
  TrendingUp
} from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

export default function HelpPage() {
  const [openFaq, setOpenFaq] = useState<string | null>(null);

  const faqs = [
    {
      id: "referrals",
      category: "Referrals & Rewards",
      icon: Gift,
      question: "How does the Refer & Earn program work?",
      answer: "Go to the 'Refer & Earn' tab in your sidebar and copy your unique referral link. Share it with friends. When your friend signs up using your link AND buys their first number, we automatically credit your wallet with ₦1,000. There is no limit to how many friends you can refer!"
    },
    {
      id: "success-rates",
      category: "Verification Issues",
      icon: TrendingUp,
      question: "What do the success rate colors mean?",
      answer: "We show a success rate for every country based on real-time data. The colors represent: 🟢 Green (80% - 100%): Excellent, highly reliable. 🔵 Blue (65% - 79%): Good, usually works. 🟡 Yellow (50% - 64%): Fair, might require a few tries or VPN adjustments. 🔴 Red (Below 50%): High risk, often fails due to strict carrier rules."
    },
    {
      id: "otp-not-arriving",
      category: "Verification Issues",
      icon: AlertCircle,
      question: "OTP Not Arriving? Here is what to do.",
      answer: "1. VPN: You MUST set your VPN to the exact country of the number you rented (e.g., US VPN for a US number). 2. App Update: Ensure the app you are verifying (WhatsApp, TikTok) is updated to the latest version. 3. Device Switch: Some apps (like TikTok) work better on Android than iOS. Try switching devices if you are stuck. 4. Try TikTok Lite: If the main TikTok app fails, try the Lite version."
    },
    {
      id: "refund-policy",
      category: "Sessions & Refunds",
      icon: ShieldAlert,
      question: "Can I get a refund if I receive the OTP?",
      answer: "No. Once an OTP code successfully arrives on your session page, the service has been rendered, and the session is marked as 'COMPLETED'. Refunds are only issued automatically if the session EXPIRES (15 minutes pass) without receiving any code, or if you manually cancel the session before the code arrives."
    },
    {
      id: "invalid-number",
      category: "Verification Issues",
      icon: AlertCircle,
      question: "The app says 'Invalid Number' or 'Wrong Format'",
      answer: "This usually happens if you accidentally type the number incorrectly. Ensure the number is correct and avoid typing the '+' symbol (e.g., type 15551234567, not +15551234567) if the app is rejecting it. Some apps also require you to select the correct country code from a dropdown list instead of typing the full number manually."
    },
    {
      id: "whatsapp-ban",
      category: "Verification Issues",
      icon: ShieldAlert,
      question: "WhatsApp says 'This account cannot use WhatsApp'",
      answer: "WhatsApp has the strictest anti-spam system. If you get this message, WhatsApp has flagged the virtual number. You can click 'Request Review' in the app, but approvals are not guaranteed. If approved, contact us on WhatsApp to reactivate your number. If not, you will need to rent a new number, ensuring your VPN is active BEFORE you open WhatsApp."
    },
    {
      id: "session-expired",
      category: "Sessions & Refunds",
      icon: Clock,
      question: "My session expired. Did I lose my money?",
      answer: "No. Every session has a 15-minute timer. If the code does not arrive within 15 minutes, the session automatically expires, and your funds are instantly refunded to your OTP360 wallet. You can check your Transaction History to confirm the refund."
    },
    {
      id: "resend-feature",
      category: "Sessions & Refunds",
      icon: RefreshCcw,
      question: "How does the Resend/Reactivate feature work?",
      answer: "If you lose access to an account and need a code sent to a number you rented in the last 48 hours, you can click 'Resend OTP' on your Session History page. This will charge you the exact same amount you paid for the original number to reopen the SMS window for 15 minutes. If the carrier has permanently recycled the number, the reactivation will fail and your funds will be refunded."
    },
    {
      id: "payment-delay",
      category: "Payments & Wallet",
      icon: CreditCard,
      question: "I paid, but my wallet balance didn't update.",
      answer: "Paystack payments usually reflect instantly. If there is a delay, wait 2 minutes and refresh your page. If you were debited but don't see the funds after 5 minutes, click 'Chat with a Live Agent' below and send us your Paystack receipt."
    },
    {
      id: "bank-refund",
      category: "Payments & Wallet",
      icon: UserCheck,
      question: "Can I get a refund to my bank account?",
      answer: "If you have an unresolved issue and wish to withdraw your wallet balance back to your bank account, please contact our live support on WhatsApp with your bank details, and we will process a manual transfer for you."
    }
  ];

  const categories = Array.from(new Set(faqs.map(faq => faq.category)));

  return (
    <ProtectedRoute>
      <div className="max-w-3xl mx-auto space-y-8 pb-12">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Help Center</h1>
          <p className="text-slate-400">Find answers to common issues or reach out to our team.</p>
        </div>

        {categories.map((category) => (
          <div key={category} className="space-y-4">
            <h2 className="text-lg font-semibold text-slate-200 border-b border-slate-800 pb-2">
              {category}
            </h2>
            
            <div className="space-y-3">
              {faqs.filter(f => f.category === category).map((faq) => {
                const isOpen = openFaq === faq.id;
                const Icon = faq.icon;
                
                return (
                  <Card 
                    key={faq.id} 
                    className={`bg-slate-900 border-slate-800 shadow-none transition-colors ${
                      isOpen ? 'border-blue-900' : 'hover:border-slate-700'
                    }`}
                  >
                    <CardContent className="p-0">
                      <button 
                        onClick={() => setOpenFaq(isOpen ? null : faq.id)}
                        className="w-full flex items-center justify-between p-5 text-left"
                      >
                        <div className="flex items-center gap-3">
                          <div className={`p-2 rounded-full ${isOpen ? 'bg-blue-900/50 text-blue-400' : 'bg-slate-800 text-slate-400'}`}>
                            <Icon className="h-5 w-5" />
                          </div>
                          <h3 className="font-semibold text-white text-sm sm:text-base">{faq.question}</h3>
                        </div>
                        <ChevronDown className={`h-5 w-5 text-slate-400 transition-transform shrink-0 ${isOpen ? 'rotate-180' : ''}`} />
                      </button>
                      
                      {isOpen && (
                        <div className="px-5 pb-5 pt-0 text-sm text-slate-400 leading-relaxed border-t border-slate-800 mt-2">
                          <p className="pt-4 whitespace-pre-wrap">{faq.answer}</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        ))}

        {/* Contact Section */}
        <Card className="bg-blue-950/50 border-blue-900 shadow-none mt-8">
          <CardContent className="p-8 text-center space-y-4">
            <div className="mx-auto w-12 h-12 bg-green-500/20 rounded-full flex items-center justify-center mb-2">
              <MessageCircle className="h-6 w-6 text-green-500" />
            </div>
            <h2 className="text-xl font-bold text-white">Still need help?</h2>
            <p className="text-slate-300 text-sm max-w-sm mx-auto">
              Our support team is online and ready to assist you with any issues you are facing.
            </p>
            <Link href="https://wa.me/2347040763069" target="_blank" rel="noopener noreferrer">
              <Button className="bg-green-600 hover:bg-green-700 text-white font-bold w-full sm:w-auto mt-2">
                Chat with a Live Agent
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </ProtectedRoute>
  );
}

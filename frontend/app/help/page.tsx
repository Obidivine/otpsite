'use client';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import {
  MessageCircle,
  ChevronDown,
  CreditCard,
  Clock,
  ShieldAlert,
  UserCheck,
  RefreshCcw,
  AlertCircle,
  Gift,
  TrendingUp,
  Phone,
  Send,
  MessageSquare,
  Shield,
  Users,
  Package,
  Smartphone,
  Globe,
  Sparkles,
  Calendar,
  Wallet,
  Coins,
} from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

export default function HelpPage() {
  const [openFaq, setOpenFaq] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');
  const [feedbackType, setFeedbackType] = useState<'suggestion' | 'complaint'>('suggestion');
  const [isSending, setIsSending] = useState(false);

  const quickSteps = [
    {
      icon: Phone,
      title: 'OTP Numbers',
      text: 'Rent a foreign number → set your VPN to that country → select number for country/service (usa whatsapp, tiktok, signal...etc) → receive code instantly. Auto-refund if no code arrives.',
      color: 'text-blue-400',
      bg: 'bg-blue-950/50',
    },
    {
      icon: Calendar,
      title: 'Long-Term Rentals',
      text: 'Own a number for 1–360 days. Receive SMS on multiple platforms over time from your Rentals dashboard.',
      color: 'text-teal-400',
      bg: 'bg-teal-950/50',
    },
    {
      icon: Shield,
      title: 'VPN Accounts',
      text: 'Buy a VPN login → we deliver to your email/WhatsApp in 5–15 mins → log in with the credentials provided.',
      color: 'text-green-400',
      bg: 'bg-green-950/50',
    },
    {
      icon: Users,
      title: 'Social Logs',
      text: 'Buy an aged account → turn on VPN matching the account country FIRST → log in with 2FA key, outlook...etc → change password + login credentials later.',
      color: 'text-purple-400',
      bg: 'bg-purple-950/50',
    },
    {
      icon: TrendingUp,
      title: 'Boosting',
      text: 'Pick platform → choose service → paste link + quantity → pay from wallet → we fulfill and your bar updates automatically.',
      color: 'text-amber-400',
      bg: 'bg-amber-950/50',
    },
    {
      icon: Gift,
      title: 'Gifts & Delivery',
      text: 'Pick a gift → enter US/Canada address → pay gift + delivery fee → we source and ship → track 5-step progress from Active Orders.',
      color: 'text-pink-400',
      bg: 'bg-pink-950/50',
    },
  ];

  const faqs = [
    // ---- Payments & Currencies ----
    {
      id: 'payment-methods',
      category: 'Payments, Wallet & Currencies',
      icon: Wallet,
      question: 'Which payment methods can I use to fund my wallet?',
      answer:
        'We support three payment channels depending on your wallet currency:\n\n• Paystack (Naira) — best for NGN users paying with Nigerian cards, bank transfer, or USSD.\n• Flutterwave (International cards) — works for NGN, USD, and EUR cards and mobile money.\n• Crypto via NOWPayments — works for all currencies. Best for top-ups of $10 / €10 or more. Supported coins include USDT, BTC, LTC, TRX, SOL and more.\n\nFor small crypto top-ups (under $10), we recommend Litecoin (LTC), TRON (TRX), or Solana (SOL) — they have the lowest network minimums.',
    },
    {
      id: 'wallet-currency',
      category: 'Payments, Wallet & Currencies',
      icon: Coins,
      question: 'What currency is my wallet in? Can I change it?',
      answer:
        'When you sign up, you choose your wallet currency: Naira (NGN), US Dollar (USD), or Euro (EUR). Every price, order, and transaction for your account is in that currency.\n\nYou can change your currency later from Dashboard → Settings. If your wallet balance is above zero, switching currency will clear your balance to zero — so spend or withdraw first. You also cannot switch while you have active sessions, pending orders, or a pending payment.',
    },
    {
      id: 'payment-delay',
      category: 'Payments, Wallet & Currencies',
      icon: CreditCard,
      question: 'I paid, but my wallet balance did not update.',
      answer:
        'Card and bank payments usually reflect instantly. If there is a delay, wait 2 minutes and refresh. If you were debited but do not see funds after 5 minutes, contact live support with your payment receipt or reference.\n\nFor crypto payments, the balance is credited automatically once the blockchain confirms your transfer. Depending on the coin and network, this can take 1–30 minutes.',
    },
    {
      id: 'crypto-not-credited',
      category: 'Payments, Wallet & Currencies',
      icon: ShieldAlert,
      question: 'I sent crypto, but my wallet was not credited.',
      answer:
        'Crypto payments are irreversible, so please check these carefully:\n\n1. Correct coin and network — the payment page shows a specific coin and network (for example USDT on BSC / BEP20). Sending a different coin or using a different network to that address will permanently lose your funds.\n2. Minimum amount — amounts below the minimum shown on the payment page are not credited.\n3. Confirmations — wait for the required number of confirmations (usually 1–30 minutes) before contacting support.\n4. Blocked sources — funds from certain exchanges and restricted regions may be refused or returned by the payment processor.\n\nIf you met all of the above and still have not been credited after 30 minutes, contact support with the transaction hash and the payment ID.',
    },
    {
      id: 'bank-refund',
      category: 'Payments, Wallet & Currencies',
      icon: UserCheck,
      question: 'Can I get a refund to my bank account?',
      answer:
        'Yes. Withdrawals are processed manually. Contact live support on WhatsApp with your bank details, and we will process a transfer of your wallet balance. Note that bank withdrawals are only available in Naira (NGN).',
    },
    {
      id: 'referrals',
      category: 'Payments, Wallet & Currencies',
      icon: Gift,
      question: 'How does the Refer & Earn program work?',
      answer:
        "Go to the 'Refer & Earn' tab in your sidebar and copy your unique link. When your friend signs up AND buys their first number, we credit your wallet with a ₦1,000 bonus (or the equivalent in your wallet currency). No limit on referrals.",
    },

    // ---- Verification / OTP ----
    {
      id: 'otp-not-arriving',
      category: 'OTP Verification',
      icon: AlertCircle,
      question: 'OTP Not Arriving? Here is what to do.',
      answer:
        '1. VPN: You MUST set your VPN to the exact country of the number you rented (e.g., US VPN for a US number). For Nigerian numbers, turn VPN OFF.\n2. App Update: Ensure the app (WhatsApp, TikTok, etc.) is updated to the latest version.\n3. Device Switch: Some apps (TikTok) work better on Android than iOS.\n4. TikTok Lite: If main TikTok fails, try the Lite version.',
    },
    {
      id: 'invalid-number',
      category: 'OTP Verification',
      icon: AlertCircle,
      question: "The app says 'Invalid Number' or 'Wrong Format'",
      answer:
        "Ensure the number is correct and avoid typing the '+' symbol (type 15551234567, not +15551234567) if the app rejects it. Some apps require you to select the country code from a dropdown list instead of typing the full number manually.",
    },
    {
      id: 'whatsapp-ban',
      category: 'OTP Verification',
      icon: ShieldAlert,
      question: "WhatsApp says 'This account cannot use WhatsApp'",
      answer:
        "WhatsApp has the strictest anti-spam system. Click 'Request Review' in the app — approvals are not guaranteed. If approved, contact us on WhatsApp to reactivate. Otherwise rent a new number, ensuring VPN is active BEFORE opening WhatsApp. Standard WhatsApp works better than WhatsApp Business.",
    },
    {
      id: 'success-rates',
      category: 'OTP Verification',
      icon: TrendingUp,
      question: 'What do the success rate colors mean?',
      answer:
        '🟢 Green (80–100%): Excellent. 🔵 Blue (65–79%): Good. 🟡 Yellow (50–64%): Fair — may need a few tries or VPN adjustment. 🔴 Red (Below 50%): High risk.',
    },
    {
      id: 'session-expired',
      category: 'OTP Verification',
      icon: Clock,
      question: 'My session expired. Did I lose my money?',
      answer:
        'No. Every session has a 15-minute timer. If no code arrives, the session auto-expires and your funds are instantly refunded to your wallet. Check Transaction History to confirm.',
    },
    {
      id: 'refund-policy',
      category: 'OTP Verification',
      icon: ShieldAlert,
      question: 'Can I get a refund if I receive the OTP?',
      answer:
        "No. Once an OTP arrives, the service is rendered and the session is marked COMPLETED. Refunds are only automatic if the session expires (15 mins) without a code, or if you manually cancel before the code arrives (after the 3-min lock).",
    },
    {
      id: 'resend-feature',
      category: 'OTP Verification',
      icon: RefreshCcw,
      question: 'How does the Resend/Reactivate feature work?',
      answer:
        "If you lose access and need a code sent to a number you rented in the last 48 hours, click 'Resend OTP' on your Session History page. This charges the same amount to reopen the SMS window for 15 minutes. If the carrier has recycled the number, the reactivation fails and your funds are refunded.",
    },

    // ---- Long-Term Rentals ----
    {
      id: 'long-term-rentals',
      category: 'Long-Term Rentals',
      icon: Phone,
      question: 'How do Long-Term Rentals work?',
      answer:
        "Rent a real mobile number for 1, 7, 30, 180, or 360 days. Receive SMS codes on multiple platforms over time (WhatsApp, Telegram, Instagram). Pull SMS codes from your 'Long-Term Rentals' dashboard. SMS-only (no calls). Do not use for banks, PayPal, or crypto exchanges — they will fail and you will not be refunded.",
    },
    {
      id: 'rental-refunds',
      category: 'Long-Term Rentals',
      icon: ShieldAlert,
      question: 'Can I get a refund for a Rental?',
      answer:
        'Refund only if the number received zero SMS within the first 2 hours of purchase. Once an SMS is received or 2 hours pass, the rental is non-refundable. Extend before it expires.',
    },

    // ---- VPN Accounts ----
    {
      id: 'vpn-delivery',
      category: 'VPN Accounts',
      icon: Shield,
      question: 'How fast will I receive my VPN login?',
      answer:
        'Your VPN login is delivered to the email (and WhatsApp, if provided) you entered at checkout within 5–15 minutes. You will also receive an order confirmation email instantly.',
    },
    {
      id: 'vpn-not-working',
      category: 'VPN Accounts',
      icon: AlertCircle,
      question: 'My VPN login is not working. What now?',
      answer:
        '1. Check you are using the exact credentials from your delivery email (copy-paste, avoid typos).\n2. Ensure you are using the correct VPN app (e.g., NordVPN app, not the website).\n3. Try a different device or network.\n4. If still failing, message us on WhatsApp with your order reference and we will replace or refund per policy.',
    },
    {
      id: 'vpn-refunds',
      category: 'VPN Accounts',
      icon: ShieldAlert,
      question: 'Can I get a VPN refund?',
      answer:
        'Because VPN credentials are delivered digitally and work immediately, orders are non-refundable once delivered. If the credentials are invalid or fail on delivery, contact support within 1 hour for replacement or refund.',
    },

    // ---- Social Logs ----
    {
      id: 'social-login-2fa',
      category: 'Social Media Logs',
      icon: Users,
      question: 'How do I log in to a Social Media account with 2FA?',
      answer:
        "1. Turn ON your VPN matching the account's country BEFORE opening the app.\n2. Enter the username and password.\n3. When asked for 2FA, open 2fa.live, paste the 2FA key from your order, copy the 6-digit code, and enter it.\n4. IMMEDIATELY change the password and 2FA key to your own.\n5. Warm up the account — scroll for 10–15 mins before posting.",
    },
    {
      id: 'social-locked',
      category: 'Social Media Logs',
      icon: ShieldAlert,
      question: 'My social account got locked right after login.',
      answer:
        "This is almost always a VPN mismatch. The account's country in the product title (e.g., 'Facebook USA') is the country your VPN must be set to BEFORE you open the app. If you opened it without VPN or with a different country's VPN, the platform flags it for suspicious activity. Use the 'Request Review' flow in-app, or contact support.",
    },
    {
      id: 'social-delivery',
      category: 'Social Media Logs',
      icon: Clock,
      question: 'How fast is Social Log delivery?',
      answer:
        'Login details are delivered to the email/WhatsApp you entered within 1–10 minutes. You can also find them in your order email and dashboard history.',
    },

    // ---- Boosting ----
    {
      id: 'boost-how',
      category: 'Boosting',
      icon: TrendingUp,
      question: 'How does Account Boosting work?',
      answer:
        'Pick a platform (Instagram, TikTok, YouTube, etc.) → pick a service (Followers, Likes, Views) → paste the target link → enter quantity. The order summary shows the exact cost before you pay. After payment, our agent fulfills the order and your progress bar updates automatically.',
    },
    {
      id: 'boost-rate',
      category: 'Boosting',
      icon: TrendingUp,
      question: 'How is the price calculated?',
      answer:
        'Each service has a rate per 1,000 units (shown next to the service name in your wallet currency). Total = ceil((quantity ÷ 1000) × rate). Example: 2,500 followers at ₦250/1K = ₦625 (or the equivalent in USD/EUR for international users).',
    },
    {
      id: 'boost-delivery',
      category: 'Boosting',
      icon: Clock,
      question: 'How long does boosting take?',
      answer:
        'Most orders start within 5–30 minutes and complete within the same day. Larger orders may take up to 24 hours. You can check status in the "My Orders" tab on the Boosting page.',
    },
    {
      id: 'boost-refund',
      category: 'Boosting',
      icon: ShieldAlert,
      question: 'What if my boost order fails or is partial?',
      answer:
        'If we cannot fulfill your order, we refund your wallet automatically. Contact support if you do not see the refund within 24 hours.',
    },

    // ---- Gifts & Delivery ----
    {
      id: 'gift-how',
      category: 'Gifts & Delivery',
      icon: Gift,
      question: 'How does Gifts & Delivery work?',
      answer:
        '1. Pick a gift from the catalog.\n2. Enter the US/Canada recipient address and phone.\n3. Choose quantity and see the delivery fee for your state/province before paying.\n4. Pay gift + delivery fee from your OTP360 wallet in one transaction.\n5. We source the gift from a local US/Canada vendor and ship directly to the recipient.\n6. Track 5-step progress from your Active Orders tab: Order Received → Processing by Agent → In Transit → Out for Delivery → Delivered.',
    },
    {
      id: 'gift-zones',
      category: 'Gifts & Delivery',
      icon: Globe,
      question: 'Which states and provinces do you deliver to?',
      answer:
        'We currently deliver to 10 US states (NY, NJ, PA, FL, GA, TX, IL, OH, CA, WA) and 3 Canadian provinces (ON, QC, BC). The delivery fee depends on your state/province zone. More states will be added over time — if you need a state not listed, contact support.',
    },
    {
      id: 'gift-fees',
      category: 'Gifts & Delivery',
      icon: CreditCard,
      question: 'How much is the delivery fee?',
      answer:
        'Delivery fees depend on the destination zone. The exact fee is shown in your order summary before you pay — no hidden charges. Gift cost + delivery fee are charged together from your wallet.',
    },
    {
      id: 'gift-tracking',
      category: 'Gifts & Delivery',
      icon: Package,
      question: 'How do I track my gift order?',
      answer:
        'Go to the Gifts & Delivery page and open the Active Orders tab. You will see every order with its reference (e.g., GFT-2026-000001) and its current status. The status updates automatically as our agent progresses: Order Received → Processing by Agent → In Transit → Out for Delivery → Delivered.',
    },
    {
      id: 'gift-refund',
      category: 'Gifts & Delivery',
      icon: ShieldAlert,
      question: 'What if my gift cannot be delivered?',
      answer:
        'If a gift is out of stock, the address is undeliverable, or our agent cannot source the item, we refund the full amount (gift + delivery fee) to your OTP360 wallet. For delivered gifts, refunds are not available because the service has been rendered.',
    },
    {
      id: 'gift-custom',
      category: 'Gifts & Delivery',
      icon: Sparkles,
      question: 'Can I request a custom gift, engraving, or card message?',
      answer:
        'Yes. Contact support on WhatsApp with what you want (e.g., engraving, birthday card, love message). Our agent will confirm pricing and place the order for you. Custom requests are handled manually to ensure quality.',
    },
  ];

  const categories = Array.from(new Set(faqs.map((faq) => faq.category)));

  async function handleFeedbackSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!feedback) return;
    setIsSending(true);
    try {
      await api.post('/api/v1/support/submit', {
        feedbackText: feedback,
        type: feedbackType,
      });
      toast.success('Thank you! Your feedback has been received.');
      setFeedback('');
    } catch (err: any) {
      toast.error('Failed to send feedback. Please try again.');
    } finally {
      setIsSending(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      <header className="border-b border-slate-800 bg-slate-950/80 backdrop-blur sticky top-0 z-40">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/" className="text-xl font-black tracking-tight">
            <span className="text-white">OTP360</span>
            <span className="text-blue-500">.store</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/login" className="text-sm text-slate-300 hover:text-white">
              Sign In
            </Link>
            <Link
              href="/signup"
              className="text-sm bg-blue-600 hover:bg-blue-700 text-white font-semibold px-4 py-2 rounded-lg"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-4 py-10 space-y-10">
        <div>
          <h1 className="text-3xl sm:text-4xl font-black text-white mb-2">Help Center</h1>
          <p className="text-slate-400">
            Everything you need to know about using OTP360 — from OTP numbers to gift delivery.
          </p>
        </div>

        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-slate-200 border-b border-slate-800 pb-2">
            How It Works — Quick Overview
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {quickSteps.map((s) => {
              const Icon = s.icon;
              return (
                <Card key={s.title} className="bg-slate-900 border-slate-800 shadow-none">
                  <CardContent className="p-4">
                    <div className={`inline-flex p-2 rounded-lg mb-2 ${s.bg} ${s.color}`}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <h3 className="text-sm font-bold text-white mb-1">{s.title}</h3>
                    <p className="text-xs text-slate-400 leading-relaxed">{s.text}</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        {categories.map((category) => (
          <div key={category} className="space-y-4">
            <h2 className="text-lg font-semibold text-slate-200 border-b border-slate-800 pb-2">
              {category}
            </h2>

            <div className="space-y-3">
              {faqs
                .filter((f) => f.category === category)
                .map((faq) => {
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
                            <div
                              className={`p-2 rounded-full ${
                                isOpen ? 'bg-blue-900/50 text-blue-400' : 'bg-slate-800 text-slate-400'
                              }`}
                            >
                              <Icon className="h-5 w-5" />
                            </div>
                            <h3 className="font-semibold text-white text-sm sm:text-base">
                              {faq.question}
                            </h3>
                          </div>
                          <ChevronDown
                            className={`h-5 w-5 text-slate-400 transition-transform shrink-0 ${
                              isOpen ? 'rotate-180' : ''
                            }`}
                          />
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

        <Card className="bg-slate-900 border-slate-800 shadow-none mt-8">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <MessageSquare className="h-5 w-5 text-blue-500" />
              Send us a Suggestion or Complaint
            </CardTitle>
            <CardDescription className="text-slate-400">
              We read every message. Help us build a better OTP360 for you.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleFeedbackSubmit} className="space-y-4">
              <div className="flex gap-2">
                <Button
                  type="button"
                  onClick={() => setFeedbackType('suggestion')}
                  className={
                    feedbackType === 'suggestion'
                      ? 'bg-blue-600 text-white'
                      : 'bg-transparent border border-slate-700 text-slate-300 hover:bg-slate-800'
                  }
                >
                  Suggestion
                </Button>
                <Button
                  type="button"
                  onClick={() => setFeedbackType('complaint')}
                  className={
                    feedbackType === 'complaint'
                      ? 'bg-red-600 text-white'
                      : 'bg-transparent border border-slate-700 text-slate-300 hover:bg-slate-800'
                  }
                >
                  Complaint
                </Button>
              </div>

              <textarea
                required
                rows={4}
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder={
                  feedbackType === 'suggestion'
                    ? "What feature do you want us to add? e.g., 'I would love it if you added PayPal numbers.'"
                    : "What went wrong? e.g., 'My last WhatsApp number didn't work, but I got a refund.'"
                }
                className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg p-3 text-sm focus:outline-none focus:border-blue-500 placeholder:text-slate-600"
              />

              <Button
                type="submit"
                disabled={isSending || !feedback}
                className="w-full bg-white text-black hover:bg-slate-200 font-semibold"
              >
                {isSending ? 'Sending...' : 'Submit Feedback'}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="bg-blue-950/50 border-blue-900 shadow-none mt-8">
          <CardContent className="p-8 text-center space-y-4">
            <div className="mx-auto w-12 h-12 bg-green-500/20 rounded-full flex items-center justify-center mb-2">
              <MessageCircle className="h-6 w-6 text-green-500" />
            </div>
            <h2 className="text-xl font-bold text-white">Still need help?</h2>
            <p className="text-slate-300 text-sm max-w-sm mx-auto">
              Our support team is online and ready to assist you.
            </p>
            <Link href="https://wa.me/2347040763069" target="_blank" rel="noopener noreferrer" className="inline-block">
              <Button className="bg-green-600 hover:bg-green-700 text-white font-bold w-full sm:w-auto mt-2">
                Chat with a Live Agent
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
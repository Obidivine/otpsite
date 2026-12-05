// frontend/app/page.tsx
'use client';

import Link from 'next/link';
import { LandingHeader } from '@/components/LandingHeader';
import { LandingFooter } from '@/components/LandingFooter';
import { useCatalog, usePlatformRating } from '@/lib/queries';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Phone,
  MessageSquare,
  CheckCircle2,
  Zap,
  Shield,
  TrendingUp,
  Star,
  Copy,
  Check
} from 'lucide-react';

const SUPPORTED_SERVICES = [
  { name: 'WhatsApp', id: 'whatsapp' },
  { name: 'Telegram', id: 'telegram' },
  { name: 'Instagram', id: 'instagram' },
  { name: 'TikTok', id: 'tiktok' },
  { name: 'Signal', id: 'signal' },
  { name: 'Facebook', id: 'facebook' },
  { name: 'Twitter/X', id: 'twitter' },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-950 relative overflow-hidden">
      {/* Subtle background glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-blue-600/10 blur-[120px] rounded-full pointer-events-none"></div>
      
      <LandingHeader />
      <main className="relative z-10">
        <Hero />
        <SupportedServices />
        <HowItWorks />
        <PricingPreview />
        <FinalCTA />
      </main>
      <LandingFooter />
    </div>
  );
}

function Hero() {
  const { data: ratingData } = usePlatformRating();

  return (
    <section className="pt-24 pb-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
        
        {/* Left Side: Text */}
        <div className="text-center lg:text-left">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-950/50 border border-blue-900 text-blue-400 text-xs font-semibold mb-6">
            <Zap className="h-3.5 w-3.5" />
            Instant Delivery · 98% Success Rate
          </div>

          <h1 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tight text-white leading-[1.1]">
            Foreign numbers <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-blue-600">for OTP verification.</span>
          </h1>

          <p className="mt-6 text-lg text-slate-400 max-w-lg mx-auto lg:mx-0 leading-relaxed">
            Verify your WhatsApp, Telegram, Instagram, or TikTok accounts instantly. Pay in Naira, receive codes in seconds. No SIM card required.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4">
            <Link href="/signup" className="w-full sm:w-auto">
              <Button size="lg" className="w-full h-14 px-8 text-base bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-lg shadow-blue-900/20">
                Get Started — From ₦1,000
              </Button>
            </Link>
            <Link href="/login" className="w-full sm:w-auto">
              <Button size="lg" variant="outline" className="w-full h-14 px-8 text-base border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white">
                Sign In
              </Button>
            </Link>
          </div>

          {/* Dynamic Rating */}
          {ratingData && ratingData.total_reviews > 0 && (
            <div className="mt-8 flex items-center justify-center lg:justify-start gap-2">
              <div className="flex text-yellow-500">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star key={s} className="h-4 w-4 fill-current" />
                ))}
              </div>
              <span className="text-sm text-slate-400">
                <strong className="text-white">{ratingData.average_rating}/5</strong> from {ratingData.total_reviews}+ users
              </span>
            </div>
          )}
        </div>

        {/* Right Side: CSS App Mockup */}
        <div className="relative mx-auto w-full max-w-md lg:max-w-none">
          {/* Decorative background behind the mockup */}
          <div className="absolute inset-0 bg-gradient-to-tr from-blue-600/20 to-slate-800/50 rounded-3xl blur-2xl transform rotate-3 scale-105"></div>
          
          {/* The Mockup Container */}
          <div className="relative bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden transform hover:-translate-y-2 transition-transform duration-500">
            {/* Fake Browser Header */}
            <div className="bg-slate-950 border-b border-slate-800 px-4 py-3 flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-red-500/80"></div>
              <div className="w-3 h-3 rounded-full bg-yellow-500/80"></div>
              <div className="w-3 h-3 rounded-full bg-green-500/80"></div>
              <div className="ml-4 bg-slate-900 border border-slate-800 rounded-md px-4 py-1 text-xs text-slate-500 w-48 text-center">
                otp360.store/session
              </div>
            </div>
            
            {/* Fake App Content */}
            <div className="p-6 bg-slate-900">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-white font-bold text-lg">Waiting for OTP</h3>
                  <p className="text-xs text-slate-500">Session active</p>
                </div>
                <div className="bg-slate-950 px-3 py-1 rounded-full border border-slate-800 text-sm font-mono text-blue-400">
                  14:59
                </div>
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 mb-4">
                <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Your Number</p>
                <div className="flex items-center justify-between">
                  <p className="text-xl font-mono text-white font-semibold">+1 (555) 019-2834</p>
                  <Copy className="h-4 w-4 text-slate-400" />
                </div>
              </div>

              <div className="bg-blue-950/30 border border-blue-900/50 rounded-xl p-6 text-center">
                <div className="flex justify-center mb-3">
                  <div className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-blue-500 animate-bounce [animation-delay:-0.3s]"></span>
                    <span className="w-2 h-2 rounded-full bg-blue-500 animate-bounce [animation-delay:-0.15s]"></span>
                    <span className="w-2 h-2 rounded-full bg-blue-500 animate-bounce"></span>
                  </div>
                </div>
                <p className="text-sm text-blue-200 font-medium">Waiting for SMS...</p>
                <p className="text-xs text-slate-500 mt-1">Enter the number on WhatsApp to get your code.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function SupportedServices() {
  return (
    <section className="py-12 border-y border-slate-800 bg-slate-900/50">
      <div className="max-w-7xl mx-auto px-4 text-center">
        <p className="text-sm font-semibold text-slate-500 uppercase tracking-widest mb-6">Works with platforms you use</p>
        <div className="flex flex-wrap justify-center gap-3 sm:gap-4">
          {SUPPORTED_SERVICES.map((s) => (
            <div
              key={s.id}
              className="px-4 py-2 rounded-full bg-slate-900 border border-slate-700 text-sm font-medium text-slate-300 shadow-sm"
            >
              {s.name}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  const steps = [
    {
      icon: Phone,
      title: 'Pick a number',
      body: 'Choose your country and service from our live catalog.',
    },
    {
      icon: MessageSquare,
      title: 'Enter it on the app',
      body: 'Paste the number into WhatsApp, Telegram, or any app.',
    },
    {
      icon: CheckCircle2,
      title: 'Get your code',
      body: 'The OTP appears on your dashboard instantly.',
    },
  ];

  return (
    <section className="py-20 px-4 sm:px-6 lg:px-8 bg-slate-950">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-bold tracking-tight text-white">How it works</h2>
          <p className="mt-3 text-slate-400">Three steps. Less than a minute.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {steps.map((step, i) => {
            const Icon = step.icon;
            return (
              <div key={i} className="relative bg-slate-900 p-8 rounded-2xl border border-slate-800 shadow-sm hover:border-slate-700 transition-colors">
                <div className="absolute top-6 right-6 text-5xl font-black text-slate-800/50">
                  0{i + 1}
                </div>
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-blue-950 text-blue-400 mb-6 border border-blue-900">
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="text-lg font-bold text-white mb-2">{step.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{step.body}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function PricingPreview() {
  const { data, isLoading } = useCatalog('whatsapp');
  const items = data?.catalog?.slice(0, 4) ?? [];

  return (
    <section className="py-20 px-4 sm:px-6 lg:px-8 bg-slate-900 border-y border-slate-800">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold tracking-tight text-white">Transparent Pricing</h2>
          <p className="mt-3 text-slate-400">Pay only for what you need. No hidden fees.</p>
        </div>

        {isLoading ? (
          <p className="text-center text-slate-500">Loading prices...</p>
        ) : items.length === 0 ? (
          <p className="text-center text-slate-500">Pricing temporarily unavailable.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {items.map((item) => (
              <Card key={item.country_code} className="bg-slate-950 border-slate-800 shadow-none hover:border-blue-900/50 transition-colors">
                <CardContent className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <span className="text-3xl">{item.flag_emoji}</span>
                    <div>
                      <div className="font-semibold text-white">{item.country_name}</div>
                      <div className="text-xs text-slate-500">{Number(item.success_rate).toFixed(0)}% success rate</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xl font-bold text-white">₦{(item.price_cents / 100).toLocaleString('en-NG')}</div>
                    <div className="text-xs text-slate-500">per number</div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <div className="text-center mt-10">
          <Link href="/signup">
            <Button variant="outline" className="border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white">
              See all countries & services
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
}

function FinalCTA() {
  return (
    <section className="py-24 px-4 sm:px-6 lg:px-8 bg-slate-950 relative overflow-hidden">
      <div className="max-w-3xl mx-auto text-center relative z-10">
        <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
          Ready to verify your account?
        </h2>
        <p className="mt-4 text-slate-400 text-lg">
          Sign up in seconds. Top up from ₦1,000. Get your number in under a minute.
        </p>

        <div className="mt-8 flex justify-center">
          <Link href="/signup">
            <Button size="lg" className="bg-white text-slate-900 hover:bg-slate-200 font-bold h-14 px-8 text-base">
              Create Free Account
            </Button>
          </Link>
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-center gap-6 text-sm text-slate-500">
          <span className="flex items-center gap-1.5">
            <Shield className="h-4 w-4" /> Secure payments
          </span>
          <span className="flex items-center gap-1.5">
            <Zap className="h-4 w-4" /> Instant delivery
          </span>
          <span className="flex items-center gap-1.5">
            <TrendingUp className="h-4 w-4" /> 98% success rate
          </span>
        </div>
      </div>
    </section>
  );
}
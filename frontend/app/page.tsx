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
  Globe,
  Calendar,
  Users,
  Layers,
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
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-blue-600/10 blur-[120px] rounded-full pointer-events-none"></div>
      
      <LandingHeader />
      <main className="relative z-10">
        <Hero />
        <OurServices />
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
            Your Digital <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-blue-600">Utility Hub.</span>
          </h1>

          <p className="mt-6 text-lg text-slate-400 max-w-lg mx-auto lg:mx-0 leading-relaxed">
            OTP numbers, foreign SIM rentals, VPNs, Social Media Accounts, and Boosting. Everything you need to operate and scale in the digital economy. Pay in Naira.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4">
            <Link href="/signup" className="w-full sm:w-auto">
              <Button size="lg" className="w-full h-14 px-8 text-base bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-lg shadow-blue-900/20">
                Get Started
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
                <strong className="text-white">{ratingData.average_rating}/5</strong> from {ratingData.total_reviews}+ verified users
              </span>
            </div>
          )}
        </div>

        {/* Right Side: CSS App Mockup */}
        <div className="relative mx-auto w-full max-w-md lg:max-w-none">
          <div className="absolute inset-0 bg-gradient-to-tr from-blue-600/20 to-slate-800/50 rounded-3xl blur-2xl transform rotate-3 scale-105"></div>
          
          <div className="relative bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden transform hover:-translate-y-2 transition-transform duration-500">
            <div className="bg-slate-950 border-b border-slate-800 px-4 py-3 flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-red-500/80"></div>
              <div className="w-3 h-3 rounded-full bg-yellow-500/80"></div>
              <div className="w-3 h-3 rounded-full bg-green-500/80"></div>
              <div className="ml-4 bg-slate-900 border border-slate-800 rounded-md px-4 py-1 text-xs text-slate-500 w-48 text-center">
                otp360.store/dashboard
              </div>
            </div>
            
            <div className="p-6 bg-slate-900">
              <div className="grid grid-cols-2 gap-4">
                 <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">
                    <Phone className="h-5 w-5 text-blue-500 mb-2" />
                    <h4 className="text-sm font-bold text-white">OTP Numbers</h4>
                    <p className="text-xs text-slate-500 mt-1">Instant delivery</p>
                 </div>
                 <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">
                    <Calendar className="h-5 w-5 text-teal-500 mb-2" />
                    <h4 className="text-sm font-bold text-white">Personal Foreign SIM rental</h4>
                    <p className="text-xs text-slate-500 mt-1">Monthly rentals</p>
                 </div>
                 <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">
                    <Shield className="h-5 w-5 text-green-500 mb-2" />
                    <h4 className="text-sm font-bold text-white">VPNs</h4>
                    <p className="text-xs text-slate-500 mt-1">Secure browsing</p>
                 </div>
                 <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">
                    <Users className="h-5 w-5 text-purple-500 mb-2" />
                    <h4 className="text-sm font-bold text-white">Social Logs</h4>
                    <p className="text-xs text-slate-500 mt-1">Aged accounts</p>
                 </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function OurServices() {
  const services = [
    {
      title: 'OTP Virtual Numbers',
      desc: 'Instant foreign numbers for WhatsApp, Telegram, TikTok, and more.',
      icon: Phone,
      color: 'text-blue-500',
    },
    {
      title: 'personal foreign SIM rental',
      desc: 'Rent real mobile numbers for weeks or months. Receive SMS codes multiple times.',
      icon: Calendar,
      color: 'text-teal-500',
    },
    {
      title: 'VPN Accounts',
      desc: 'Secure, high-speed VPN logs for personal and business use.',
      icon: Shield,
      color: 'text-green-500',
    },
    {
      title: 'Social Media Accounts',
      desc: 'Aged accounts for Instagram, Facebook, and Twitter to kickstart your business.',
      icon: Users,
      color: 'text-purple-500',
    },
    {
      title: 'Account Boosting',
      desc: 'Boost your followers, likes, and engagement for business growth.',
      icon: TrendingUp,
      color: 'text-amber-500',
    },
  ];

  return (
    <section className="py-16 px-4 sm:px-6 lg:px-8 bg-slate-900/50 border-y border-slate-800">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold tracking-tight text-white">Everything You Need</h2>
          <p className="mt-3 text-slate-400">One platform. Multiple services. All in Naira.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {services.map((service, i) => {
            const Icon = service.icon;
            return (
              <Card key={i} className="bg-slate-950 border-slate-800 hover:border-slate-700 transition-colors">
                <CardContent className="p-6">
                  <div className={`inline-flex items-center justify-center w-12 h-12 rounded-xl bg-slate-900 border border-slate-800 mb-4 ${service.color}`}>
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="text-lg font-bold text-white mb-2">{service.title}</h3>
                  <p className="text-sm text-slate-400 leading-relaxed">{service.desc}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function SupportedServices() {
  return (
    <section className="py-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto text-center">
        <p className="text-sm font-semibold text-slate-500 uppercase tracking-widest mb-6">Works with platforms you use</p>
        <div className="flex flex-wrap justify-center gap-3 sm:gap-4">
          {SUPPORTED_SERVICES.map((s) => (
            <div
              key={s.id}
              className="px-4 py-2 rounded-full bg-slate-900 border border-slate-700 text-sm font-medium text-slate-300"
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
      title: 'Pick a service',
      body: 'Choose from OTP numbers, rentals, VPNs, social logs, or boosting.',
    },
    {
      icon: MessageSquare,
      title: 'Pay in Naira',
      body: 'Top up your wallet once and buy any service instantly.',
    },
    {
      icon: CheckCircle2,
      title: 'Get your result',
      body: 'Codes, credentials, or delivery—all handled automatically.',
    },
  ];

  return (
    <section className="py-20 px-4 sm:px-6 lg:px-8 bg-slate-900 border-y border-slate-800">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-bold tracking-tight text-white">How it works</h2>
          <p className="mt-3 text-slate-400">Three steps. Less than a minute.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {steps.map((step, i) => {
            const Icon = step.icon;
            return (
              <div key={i} className="relative bg-slate-950 p-8 rounded-2xl border border-slate-800 shadow-sm hover:border-slate-700 transition-colors">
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
    <section className="py-20 px-4 sm:px-6 lg:px-8 bg-slate-950">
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
              <Card key={item.country_code} className="bg-slate-900 border-slate-800 shadow-none hover:border-blue-900/50 transition-colors">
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
    <section className="py-24 px-4 sm:px-6 lg:px-8 bg-slate-900 relative overflow-hidden">
      <div className="max-w-3xl mx-auto text-center relative z-10">
        <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
          Ready to scale your digital hustle?
        </h2>
        <p className="mt-4 text-slate-400 text-lg">
          Sign up in seconds. Top up from ₦1,000. Get access to everything.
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
            <Globe className="h-4 w-4" /> 40+ countries
          </span>
        </div>
      </div>
    </section>
  );
}
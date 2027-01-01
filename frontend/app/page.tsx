// frontend/app/page.tsx
'use client';

import Link from 'next/link';
import { LandingHeader } from '@/components/LandingHeader';
import { LandingFooter } from '@/components/LandingFooter';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Phone,
  Calendar,
  Shield,
  Users,
  TrendingUp,
  Gift,
  Zap,
  Star,
  CheckCircle2,
  Globe,
  Sparkles,
} from 'lucide-react';

const SERVICES = [
  {
    title: 'OTP Numbers',
    desc: 'Foreign numbers for WhatsApp, Telegram, TikTok & more. Instant delivery.',
    icon: Phone,
    href: '/dashboard/rent',
    color: 'text-blue-400',
    bg: 'bg-blue-950/50',
    border: 'border-blue-900/50',
  },
  {
    title: 'Personal Foreign SIM Rental',
    desc: 'Long-term numbers you can reuse for SMS codes over 1–360 days.',
    icon: Calendar,
    href: '/dashboard/rentals',
    color: 'text-teal-400',
    bg: 'bg-teal-950/50',
    border: 'border-teal-900/50',
  },
  {
    title: 'VPN Accounts',
    desc: 'Secure, high-speed VPN logins for personal & business use.',
    icon: Shield,
    href: '/dashboard/vpn',
    color: 'text-green-400',
    bg: 'bg-green-950/50',
    border: 'border-green-900/50',
  },
  {
    title: 'Social Logs',
    desc: 'Aged social media accounts (Facebook, Instagram, TikTok, Email…) with 2FA.',
    icon: Users,
    href: '/dashboard/socials',
    color: 'text-purple-400',
    bg: 'bg-purple-950/50',
    border: 'border-purple-900/50',
  },
  {
    title: 'Account Boosting',
    desc: 'Followers, likes, views & engagement across major platforms.',
    icon: TrendingUp,
    href: '/dashboard/boost',
    color: 'text-amber-400',
    bg: 'bg-amber-950/50',
    border: 'border-amber-900/50',
  },
  {
    title: 'Gifts & Delivery',
    desc: 'Send curated gifts to loved ones across the US, Canada & worldwide.',
    icon: Gift,
    href: '/dashboard/gifts',
    color: 'text-pink-400',
    bg: 'bg-pink-950/50',
    border: 'border-pink-900/50',
  },
];

const FEATURES = [
  { icon: Zap, title: 'Instant Delivery', desc: 'Most numbers and logs arrive in under 60 seconds.' },
  { icon: Shield, title: 'Automatic Refunds', desc: 'No OTP in 15 mins? Your wallet is refunded automatically.' },
  { icon: Globe, title: 'Global Coverage', desc: 'US, UK, Europe, Asia, Africa and more.' },
  { icon: CheckCircle2, title: '98% Success Rate', desc: 'Tested, reliable numbers for the platforms you use.' },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      <LandingHeader />
      <main>
        <Hero />
        <TrustBar />
        <ServicesSection />
        <FeaturesSection />
        <HowItWorks />
        <FinalCTA />
      </main>
      <LandingFooter />
    </div>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden pt-16 pb-20 px-4 sm:px-6 lg:px-8">
      {/* Subtle glow */}
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,rgba(37,99,235,0.15),transparent_60%)]" />

      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
        {/* Left copy */}
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-950/60 border border-blue-900 text-blue-400 text-xs font-medium mb-6">
            <Zap className="h-3.5 w-3.5" />
            Instant Delivery · 98% Success Rate
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-tight text-white">
            Your Digital
            <br />
            <span className="text-blue-500">Utility Hub.</span>
          </h1>

          <p className="mt-6 text-lg text-slate-400 max-w-xl">
            OTP numbers, foreign SIM rentals, VPNs, Social Media Accounts, and
            Boosting. Everything you need to operate and scale in the digital
            economy. Pay in Naira.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row gap-3">
            <Link href="/signup">
              <Button size="lg" className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white font-semibold">
                Get Started
              </Button>
            </Link>
            <Link href="/login">
              <Button size="lg" variant="outline" className="w-full sm:w-auto bg-white text-slate-900 hover:bg-slate-200 border-none font-semibold">
                Sign In
              </Button>
            </Link>
          </div>

          {/* Ratings */}
          <div className="mt-8 flex items-center gap-3">
            <div className="flex text-amber-400">
              <Star className="h-4 w-4 fill-current" />
              <Star className="h-4 w-4 fill-current" />
              <Star className="h-4 w-4 fill-current" />
              <Star className="h-4 w-4 fill-current" />
              <Star className="h-4 w-4 fill-current opacity-50" />
            </div>
            <p className="text-xs text-slate-400">
              <span className="text-white font-semibold">4.6/5</span> from 13+ verified users
            </p>
          </div>
        </div>

        {/* Right mockup */}
        <div className="relative">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 backdrop-blur p-4 shadow-2xl">
            {/* Browser chrome */}
            <div className="flex items-center gap-2 pb-3 border-b border-slate-800">
              <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
              <span className="h-2.5 w-2.5 rounded-full bg-green-500" />
              <div className="ml-3 flex-1 bg-slate-950 rounded-md px-3 py-1 text-xs text-slate-500 border border-slate-800">
                otp360.store/dashboard
              </div>
            </div>

            {/* Mini dashboard grid */}
            <div className="grid grid-cols-2 gap-3 pt-4">
              <MiniCard icon={Phone} title="OTP Numbers" sub="Instant delivery" color="text-blue-400" />
              <MiniCard icon={Calendar} title="Personal Foreign SIM rental" sub="Monthly rentals" color="text-teal-400" />
              <MiniCard icon={Shield} title="VPNs" sub="Secure browsing" color="text-green-400" />
              <MiniCard icon={Users} title="Social Logs" sub="Aged accounts" color="text-purple-400" />
              <MiniCard icon={TrendingUp} title="Boosting" sub="Real growth" color="text-amber-400" />
              <MiniCard icon={Gift} title="Gifts & Delivery" sub="Worldwide" color="text-pink-400" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function MiniCard({
  icon: Icon,
  title,
  sub,
  color,
}: {
  icon: any;
  title: string;
  sub: string;
  color: string;
}) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
      <Icon className={`h-5 w-5 ${color} mb-2`} />
      <p className="text-sm font-bold text-white">{title}</p>
      <p className="text-xs text-slate-500">{sub}</p>
    </div>
  );
}

function TrustBar() {
  return (
    <section className="border-y border-slate-800 bg-slate-900/40 py-6 px-4">
      <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-center gap-8 text-xs text-slate-400">
        <span className="flex items-center gap-2"><Shield className="h-4 w-4 text-green-400" /> Secure Payments</span>
        <span className="flex items-center gap-2"><Zap className="h-4 w-4 text-blue-400" /> Instant Delivery</span>
        <span className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-teal-400" /> 98% Success Rate</span>
        <span className="flex items-center gap-2"><Globe className="h-4 w-4 text-purple-400" /> 24+ Countries</span>
      </div>
    </section>
  );
}

function ServicesSection() {
  return (
    <section className="py-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Everything You Need
          </h2>
          <p className="mt-3 text-slate-400">
            One platform. Multiple services. All in Naira.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {SERVICES.map((s) => {
            const Icon = s.icon;
            return (
              <Card key={s.title} className={`bg-slate-900 border ${s.border} hover:border-slate-600 transition-colors`}>
                <CardContent className="p-6">
                  <div className={`inline-flex items-center justify-center w-10 h-10 rounded-lg mb-4 ${s.bg} ${s.color} border ${s.border}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-lg font-bold text-white mb-2">{s.title}</h3>
                  <p className="text-sm text-slate-400 mb-4">{s.desc}</p>
                  <Link href={s.href} className="text-sm font-semibold text-blue-400 hover:text-blue-300">
                    Explore →
                  </Link>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function FeaturesSection() {
  return (
    <section className="py-20 px-4 sm:px-6 lg:px-8 bg-slate-900/40 border-y border-slate-800">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Built for reliability
          </h2>
          <p className="mt-3 text-slate-400">
            We sweat the details so your verifications just work.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="text-center">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-blue-950/50 text-blue-400 border border-blue-900 mb-4">
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="text-base font-bold text-white mb-1">{f.title}</h3>
                <p className="text-sm text-slate-400">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  const steps = [
    { icon: Sparkles, title: 'Create an account', body: 'Sign up in seconds. Choose your currency (NGN, USD, or EUR).' },
    { icon: Phone, title: 'Fund your wallet', body: 'Top up via Paystack, Flutterwave, or crypto — whichever works for you.' },
    { icon: CheckCircle2, title: 'Pick a service', body: 'Rent a number, buy a VPN, grab a social log, boost your page, or send a gift.' },
    { icon: Zap, title: 'Get it delivered', body: 'Most orders deliver instantly. OTP sessions show the code live in your dashboard.' },
  ];

  return (
    <section className="py-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
            How it works
          </h2>
          <p className="mt-3 text-slate-400">
            From signup to delivered — four simple steps.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {steps.map((step, i) => {
            const Icon = step.icon;
            return (
              <div key={step.title} className="text-center">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-blue-600 text-white font-bold mb-4">
                  {i + 1}
                </div>
                <h3 className="text-base font-bold text-white mb-1 flex items-center justify-center gap-1">
                  <Icon className="h-4 w-4 text-blue-400" />
                  {step.title}
                </h3>
                <p className="text-sm text-slate-400">{step.body}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function FinalCTA() {
  return (
    <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-blue-950 to-slate-950 border-t border-slate-800">
      <div className="max-w-3xl mx-auto text-center">
        <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-white">
          Ready to scale in the digital economy?
        </h2>
        <p className="mt-4 text-slate-300 text-lg">
          Join thousands of Nigerians using OTP360 every day.
        </p>
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link href="/signup">
            <Button size="lg" className="bg-blue-600 hover:bg-blue-700 text-white font-semibold w-full sm:w-auto">
              Get Started — Free
            </Button>
          </Link>
          <Link href="/help">
            <Button size="lg" variant="outline" className="border-slate-700 text-white hover:bg-slate-800 w-full sm:w-auto">
              See FAQ
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
}

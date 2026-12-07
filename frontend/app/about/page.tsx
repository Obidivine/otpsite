// frontend/app/about/page.tsx
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Shield, Zap, Heart, ArrowRight, CheckCircle2 } from 'lucide-react';
import { LandingHeader } from '@/components/LandingHeader';
import { LandingFooter } from '@/components/LandingFooter';

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-slate-950">
      <LandingHeader />
      
      <main className="pt-32 pb-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          
          {/* Hero Section */}
          <div className="text-center mb-20">
            <h1 className="text-4xl sm:text-5xl font-black text-white mb-6 tracking-tight">
              We are building the digital bridge for <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-blue-600">Nigerian businesses.</span>
            </h1>
            <p className="text-lg text-slate-400 max-w-2xl mx-auto leading-relaxed">
              OTP360 was born out of a simple frustration: why is it so hard for Nigerians to access the global digital economy? We exist to make digital verification fast, affordable, and completely seamless.
            </p>
          </div>

          {/* The Story */}
          <div className="space-y-12 mb-20">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 sm:p-12">
              <h2 className="text-2xl font-bold text-white mb-4">Our Mission</h2>
              <p className="text-slate-400 leading-relaxed mb-4">
                Starting an online business, creating a new social media account, or verifying a foreign financial app shouldn't require a US SIM card or a local bank account. 
              </p>
              <p className="text-slate-400 leading-relaxed">
                We built OTP360 to remove that barrier. Whether you are a content creator scaling on TikTok, a dropshipper verifying a PayPal account, or a developer testing a new platform, we provide the virtual numbers and digital utilities you need to succeed globally from right here in Nigeria.
              </p>
            </div>

            {/* Why Trust Us */}
            <div>
              <h2 className="text-2xl font-bold text-white mb-8 text-center">Why thousands trust OTP360</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 text-center">
                  <div className="mx-auto w-12 h-12 bg-blue-950 text-blue-500 rounded-full flex items-center justify-center mb-4 border border-blue-900">
                    <Zap className="h-6 w-6" />
                  </div>
                  <h3 className="font-bold text-white mb-2">Instant Delivery</h3>
                  <p className="text-sm text-slate-400">Your number is generated and ready to use in under 10 seconds. No waiting, no manual approvals.</p>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 text-center">
                  <div className="mx-auto w-12 h-12 bg-green-950 text-green-500 rounded-full flex items-center justify-center mb-4 border border-green-900">
                    <Shield className="h-6 w-6" />
                  </div>
                  <h3 className="font-bold text-white mb-2">100% Refund Policy</h3>
                  <p className="text-sm text-slate-400">If a code doesn't arrive within 15 minutes, our system automatically refunds your wallet. No questions asked.</p>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 text-center">
                  <div className="mx-auto w-12 h-12 bg-purple-950 text-purple-500 rounded-full flex items-center justify-center mb-4 border border-purple-900">
                    <Heart className="h-6 w-6" />
                  </div>
                  <h3 className="font-bold text-white mb-2">Human Support</h3>
                  <p className="text-sm text-slate-400">We are not a faceless bot. Our live agents are on WhatsApp ready to help you solve any issue.</p>
                </div>

              </div>
            </div>

            {/* CTA */}
            <div className="text-center bg-blue-950/30 border border-blue-900/50 rounded-2xl p-10 mt-12">
              <h2 className="text-2xl font-bold text-white mb-4">Ready to get started?</h2>
              <p className="text-slate-400 mb-6">Join the platform that is powering the next generation of Nigerian digital entrepreneurs.</p>
              <Link href="/signup">
                <Button size="lg" className="bg-blue-600 hover:bg-blue-700 text-white font-bold h-12 px-8">
                  Create a Free Account <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>

        </div>
      </main>

      <LandingFooter />
    </div>
  );
}
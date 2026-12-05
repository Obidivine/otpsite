// frontend/components/LandingHeader.tsx
'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';

export function LandingHeader() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-800 bg-slate-950/80 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        
        {/* LOGO UPDATE HERE */}
        <Link href="/" className="text-xl font-black tracking-tight text-white">
          OTP360<span className="text-blue-500">.store</span>
        </Link>

        <div className="flex items-center gap-4">
          <Link href="/login" className="text-sm font-medium text-slate-300 hover:text-white transition-colors">
            Sign In
          </Link>
          <Link href="/signup">
            <Button className="bg-blue-600 hover:bg-blue-700 text-white font-semibold">
              Get Started
            </Button>
          </Link>
        </div>
        
      </div>
    </header>
  );
}
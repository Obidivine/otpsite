// frontend/components/LandingFooter.tsx
import Link from 'next/link';
import { SupportLinks } from '@/components/SupportLinks';

export function LandingFooter() {
  return (
    <footer className="bg-slate-950 border-t border-slate-800 py-12 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          
          {/* Column 1: Brand */}
          <div className="col-span-1 md:col-span-2">
            <Link href="/" className="text-2xl font-black text-white tracking-tight">
              OTP360<span className="text-blue-500">.store</span>
            </Link>
            <p className="text-slate-400 text-sm mt-4 max-w-xs">
              Get temporary foreign phone numbers for OTP verification. Pay in Naira, receive codes instantly.
            </p>
          </div>

          {/* Column 2: Company Links (NEW) */}
          <div>
            <h3 className="text-white font-semibold mb-4">Company</h3>
            <ul className="space-y-3 text-sm text-slate-400">
              <li><Link href="/about" className="hover:text-white transition-colors">About Us</Link></li>
              <li><Link href="/blog" className="hover:text-white transition-colors">Blog</Link></li>
               <li><Link href="/reviews" className="hover:text-white transition-colors">Reviews</Link></li>
              <li><Link href="/dashboard/help" className="hover:text-white transition-colors">Help Center</Link></li>
              <li><Link href="/login" className="hover:text-white transition-colors">Sign In</Link></li>
            </ul>
          </div>

          {/* Column 3: Support */}
          <div>
            <h3 className="text-white font-semibold mb-4">Need help?</h3>
            <p className="text-slate-400 text-sm mb-4">Contact our live support team.</p>
            <SupportLinks className="[&>a]:text-slate-400 [&>a:hover]:text-white" />
          </div>

        </div>

        {/* Bottom Bar */}
        <div className="border-t border-slate-800 pt-8 flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-slate-500">
          <p>© 2026 OTP360.store. All rights reserved.</p>
          <div className="flex gap-4">
            <span className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-green-500"></div> Systems Operational</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

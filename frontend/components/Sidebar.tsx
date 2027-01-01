// frontend/components/Sidebar.tsx
'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import {
  Phone,
  History,
  User,
  Info,
  MessageCircle,
  LogOut,
  PlusCircle,
  Gift,
  Shield,
  Users,
  TrendingUp,
  Calendar,
  Sparkles,
  HelpCircle,
  Settings,
} from 'lucide-react';

export function Sidebar({ onClose }: { onClose?: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  const initials = user?.email ? user.email.substring(0, 2).toUpperCase() : 'U';

  const navItems = [
    { name: 'Dashboard', href: '/dashboard', icon: User },
    { name: 'OTP Numbers', href: '/dashboard/rent', icon: Phone },
    { name: 'Long-Term Rentals', href: '/dashboard/rentals', icon: Calendar },
    { name: 'VPN Accounts', href: '/dashboard/vpn', icon: Shield },
    { name: 'Social Accounts', href: '/dashboard/socials', icon: Users },
    { name: 'Boosting', href: '/dashboard/boost', icon: TrendingUp },
    { name: 'Gifts & Delivery', href: '/dashboard/gifts', icon: Gift },
    { name: 'Top Up Wallet', href: '/dashboard/wallet', icon: PlusCircle },
    { name: 'Session History', href: '/dashboard/history', icon: History },
    { name: 'Refer & Earn', href: '/dashboard/refer', icon: Sparkles },
	{ name: 'Settings', href: '/dashboard/settings', icon: Settings },
  ];

  const bottomItems = [
    { name: 'Help Center', href: 'dashboard/help', icon: HelpCircle },
    { name: 'About Us', href: '/about', icon: Info },
    { name: 'Contact Support', href: 'https://wa.me/2347040763069', icon: MessageCircle, external: true },
  ];

  return (
    <div className="flex flex-col h-full bg-slate-900 border-r border-slate-800">
      <div className="p-6 border-b border-slate-800 flex items-center gap-3">
        <div className="h-10 w-10 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-sm">
          {initials}
        </div>
        <div className="overflow-hidden">
          <p className="text-sm font-semibold text-white truncate">{user?.email}</p>
          <p className="text-xs text-slate-500">Account</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
        {navItems.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== '/dashboard' && pathname.startsWith(item.href + '/'));
          const Icon = item.icon;
          return (
            <Link
              key={item.name}
              href={item.href}
              onClick={onClose}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:bg-slate-800/50 hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.name}
            </Link>
          );
        })}
      </div>

      <div className="p-4 border-t border-slate-800 space-y-1">
        {bottomItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.name}
              href={item.href}
              target={item.external ? '_blank' : undefined}
              onClick={onClose}
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-400 hover:bg-slate-800/50 hover:text-white transition-colors"
            >
              <Icon className="h-4 w-4" />
              {item.name}
            </Link>
          );
        })}
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-red-400 hover:bg-red-950/30 hover:text-red-300 transition-colors"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </div>
  );
}
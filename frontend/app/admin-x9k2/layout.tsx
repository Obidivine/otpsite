// frontend/app/admin-x9k2/layout.tsx
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Shield,
  LayoutDashboard,
  Package,
  LogOut,
  History,
  Phone,
  Wallet,
  Gift,
  TrendingUp,
  Users,
  ShoppingBag,
  UserCheck,
  Megaphone,
} from 'lucide-react';

function isTokenExpired(token: string): boolean {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    if (!payload.exp) return false;
    return payload.exp * 1000 < Date.now();
  } catch {
    return true; // malformed → treat as expired
  }
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('admin_token');
    if (!token) {
      if (pathname !== '/admin-x9k2') router.replace('/admin-x9k2');
      setChecking(false);
      return;
    }
    if (isTokenExpired(token)) {
      localStorage.removeItem('admin_token');
      localStorage.removeItem('admin_email');
      if (pathname !== '/admin-x9k2') router.replace('/admin-x9k2');
      setChecking(false);
      return;
    }
    setAuthorized(true);
    setChecking(false);
  }, [pathname, router]);

  if (pathname === '/admin-x9k2') {
    return <>{children}</>;
  }

  if (checking) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400">
        Checking admin session...
      </div>
    );
  }

  if (!authorized) return null;

  const navItems = [
    { name: 'Overview', href: '/admin-x9k2/dashboard', icon: LayoutDashboard },
    { name: 'Orders', href: '/admin-x9k2/orders', icon: Package },
    { name: 'OTP Sessions', href: '/admin-x9k2/sessions', icon: Phone },
    { name: 'Transactions', href: '/admin-x9k2/transactions', icon: Wallet },
    { name: 'Audit Log', href: '/admin-x9k2/audit', icon: History },
    { name: 'Gifts', href: '/admin-x9k2/gifts', icon: Gift },
    { name: 'Boost Services', href: '/admin-x9k2/boost', icon: TrendingUp },
    { name: 'Users', href: '/admin-x9k2/users', icon: Users },
    { name: 'Products', href: '/admin-x9k2/products', icon: ShoppingBag },
    { name: 'Social Logs', href: '/admin-x9k2/socials', icon: UserCheck },
    { name: 'OTP Numbers', href: '/admin-x9k2/otp', icon: Phone },
    { name: 'Announcements', href: '/admin-x9k2/announcements', icon: Megaphone },
  ];

  function handleLogout() {
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_email');
    router.replace('/admin-x9k2');
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      <div className="flex flex-col md:flex-row min-h-screen">
        <aside className="md:w-56 bg-slate-900 border-b md:border-b-0 md:border-r border-slate-800 p-4 space-y-2 md:min-h-screen">
          <div className="flex items-center gap-2 mb-6">
            <Shield className="h-5 w-5 text-blue-500" />
            <span className="font-black">Admin</span>
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.name}
                href={item.href}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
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
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-red-400 hover:bg-red-950/30 mt-6"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </aside>

        <main className="flex-1 p-4 md:p-8">{children}</main>
      </div>
    </div>
  );
}
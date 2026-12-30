// frontend/components/Header.tsx
'use client';

import Link from 'next/link';
import { useAuthStore } from '@/lib/store';
import { useBalance, useNotifications, useMarkNotificationRead } from '@/lib/queries';
import { Menu, Bell } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useState } from 'react';
import { formatMoney } from '@/lib/currency';

export function Header({ onMenuClick }: { onMenuClick?: () => void }) {
  const user = useAuthStore((s) => s.user);
  const hasHydrated = useAuthStore((s) => s._hasHydrated);
  const token = useAuthStore((s) => s.token);

  const { data: balanceData } = useBalance({ enabled: hasHydrated && !!token });
  const { data: notifData } = useNotifications();
  const markRead = useMarkNotificationRead();
  
  const [isNotifOpen, setIsNotifOpen] = useState(false);

    const currency = (user?.wallet_currency || 'NGN') as 'NGN' | 'USD' | 'EUR';
  const balanceDisplay = balanceData
    ? formatMoney(balanceData.balanceCents, currency)
    : '—';

  const initials = user?.email ? user.email.substring(0, 2).toUpperCase() : 'U';
  const unreadCount = notifData?.unreadCount || 0;
  const notifications = notifData?.notifications || [];

  return (
    <header className="bg-slate-900 border-b border-slate-800 h-16 flex items-center justify-between px-4 sm:px-6 sticky top-0 z-50">
      
      {/* Left side: Mobile Menu Button & Brand Name */}
      <div className="flex items-center gap-3">
        <button 
          onClick={onMenuClick} 
          className="p-2 -ml-2 text-slate-400 hover:bg-slate-800 rounded-lg md:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>
        
        <div>
          <Link href="/dashboard" className="text-lg md:text-xl font-black text-white tracking-tight hover:opacity-80 transition-opacity">
            OTP360<span className="text-blue-500">.store</span>
          </Link>
        </div>
      </div>

      {/* Right side: Balance, Notifications & Profile */}
      <div className="flex items-center gap-3 sm:gap-4">
        
        {/* Balance */}
        <Link
          href="/dashboard/wallet"
          className="hidden sm:flex text-sm font-medium text-slate-300 hover:text-white items-center gap-1.5 bg-slate-950 px-3 py-1.5 rounded-full border border-slate-800 transition-colors"
        >
          <span className="text-slate-400">Balance:</span>{' '}
          {balanceData ? (
            <span className="text-white font-bold">{balanceDisplay}</span>
          ) : (
            <Skeleton className="h-4 w-12 inline-block bg-slate-800" />
          )}
        </Link>

        {/* NOTIFICATION BELL */}
        <div className="relative">
          <button 
            onClick={() => setIsNotifOpen(!isNotifOpen)}
            className="p-2 text-slate-400 hover:bg-slate-800 rounded-full transition-colors relative"
          >
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border border-slate-900"></span>
            )}
          </button>

          {/* Notification Dropdown */}
          {isNotifOpen && (
            <>
              {/* Invisible backdrop to close on click outside */}
              <div className="fixed inset-0 z-40" onClick={() => setIsNotifOpen(false)}></div>
              
              <div className="absolute right-0 mt-2 w-80 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl z-50 overflow-hidden">
                <div className="p-4 border-b border-slate-800 flex justify-between items-center bg-slate-950">
                  <h3 className="font-bold text-white">Notifications</h3>
                  <span className="text-xs text-slate-400">{unreadCount} new</span>
                </div>
                
                <div className="max-h-80 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="p-6 text-center text-sm text-slate-500">
                      No notifications yet.
                    </div>
                  ) : (
                    notifications.map((notif: any) => (
                      <div 
                        key={notif.id} 
                        className={`p-4 border-b border-slate-800/50 transition-colors hover:bg-slate-800/50 ${notif.isNew ? 'bg-blue-950/20' : ''}`}
                      >
                        <div className="flex justify-between items-start mb-1">
                          <h4 className={`text-sm font-semibold ${notif.isNew ? 'text-blue-400' : 'text-slate-300'}`}>
                            {notif.title}
                          </h4>
                          {notif.isNew && <span className="w-2 h-2 rounded-full bg-blue-500 mt-1 shrink-0"></span>}
                        </div>
                        <p className="text-xs text-slate-400 leading-relaxed mb-2">{notif.message}</p>
                        
                        <div className="flex items-center justify-between mt-3">
                          <p className="text-[10px] text-slate-600">
                            {new Date(notif.created_at).toLocaleDateString('en-NG', { 
                              month: 'short', 
                              day: 'numeric', 
                              hour: '2-digit', 
                              minute: '2-digit' 
                            })}
                          </p>
                          
                          {/* VIEW BUTTON */}
                          {notif.link ? (
                            <Link 
                              href={notif.link} 
                              onClick={() => {
                                if (notif.isNew) markRead.mutate(notif.id);
                                setIsNotifOpen(false); // Close the dropdown
                              }}
                              className="text-xs font-semibold text-blue-400 hover:text-blue-300 hover:underline flex items-center gap-1"
                            >
                              View Update →
                            </Link>
                          ) : (
                            <button 
                              onClick={() => { if (notif.isNew) markRead.mutate(notif.id); }}
                              className="text-xs text-slate-500 hover:text-slate-300"
                            >
                              Mark as read
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Avatar */}
        <div className="flex items-center gap-3 pl-3 border-l border-slate-800">
          <div className="h-9 w-9 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-xs">
            {initials}
          </div>
        </div>
      </div>
    </header>
  );
}

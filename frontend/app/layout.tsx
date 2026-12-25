// frontend/app/layout.tsx
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers"; 
import { Toaster } from "@/components/ui/sonner"; 
import { ServiceWorkerRegister } from '@/components/ServiceWorkerRegister';
import { OneSignalInit } from '@/components/OneSignalInit';
import { FloatingCommunity } from '@/components/FloatingCommunity';

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL('https://www.otp360.store'),
  title: 'OTP360 | Your Digital Utility Hub',
  description: 'Foreign OTP numbers, Long-Term Rentals, VPNs, Social Media Logs, and Boosting. Pay in Naira. Instant delivery.',
  
  verification: {
    google: 'DFZakQNabXhXqZl3PLlTcBorRKWt6-RosNLEbVIyaqA',
    other: {
      'msvalidate.01': 'E4802F8828F01C2180201DE02A5E9D81',
    },
  },
  
  openGraph: {
    title: 'OTP360 | Your Digital Utility Hub',
    description: 'OTP verification numbers, Foreign SIM Rentals, VPNs, Social Logs, and Boosting. Pay in Naira. Instant delivery.',
    url: 'https://www.otp360.store',
    siteName: 'OTP360.store',
    locale: 'en_NG',
    type: 'website',
    images: [
      {
        url: '/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'OTP360 - Your Digital Utility Hub',
      },
    ],
  },
  
  twitter: {
    card: 'summary_large_image',
    title: 'OTP360 | Your Digital Utility Hub',
    description: 'OTP numbers, Long-Term Rentals, VPNs, Social Logs, and Boosting. Pay in Naira. Instant delivery.',
    images: ['/opengraph-image'],
  },
  
  manifest: "/manifest.ts",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "OTP360",
  },
};

export const viewport: Viewport = {
  themeColor: "#2563eb", // <--- ADDED THIS
};


  {/* FLOATING COMMUNITY BUTTON */}
      <FloatingCommunity />
	  
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} min-h-screen flex flex-col bg-slate-950 text-slate-50 text-base antialiased`}>
        <Providers>
          <ServiceWorkerRegister />
          <OneSignalInit />
          {children}
        </Providers>
        <FloatingCommunity />
        <Toaster position="top-center" theme="light" />
      </body>
    </html>
  );
}

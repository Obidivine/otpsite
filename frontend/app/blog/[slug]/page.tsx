// frontend/app/blog/[slug]/page.tsx
import Link from 'next/link';
import { LandingHeader } from '@/components/LandingHeader';
import { LandingFooter } from '@/components/LandingFooter';
import { ArrowLeft, Calendar, User } from 'lucide-react';



// 1. The Database of your blog posts (You can edit this anytime)
const POSTS: Record<string, any> = {
  'how-to-get-us-whatsapp-number-nigeria': {
    title: 'How to get a US WhatsApp Number from Nigeria (2026 Guide)',
    date: 'December 7, 2026',
    category: 'Tutorial',
    content: `
      <p>Getting a US WhatsApp number from Nigeria used to be an impossible task. You either needed a physical US SIM card or a friend living abroad to receive the SMS verification code for you.</p>
      <p>But in 2026, the game has changed. With virtual numbers, you can verify a US WhatsApp account from the comfort of your room in Lagos.</p>
      <h3>Step 1: Choose a reliable virtual number provider</h3>
      <p>Most free apps don't work because WhatsApp actively blocks them. You need a premium provider like OTP360 that gives you a real mobile-grade number.</p>
      <h3>Step 2: Turn on your VPN</h3>
      <p>Before you even open WhatsApp, make sure your VPN is set to the United States. WhatsApp checks your IP address; if you are on a Nigerian IP trying to verify a US number, they will block you.</p>
      <h3>Step 3: Rent the number and verify</h3>
      <p>Go to the OTP360 dashboard, select WhatsApp, select the US, and rent the number. Copy that number and paste it into the WhatsApp login screen. Your code will appear on your dashboard in seconds.</p>
    `
  },
  'why-your-otp-is-not-arriving': {
    title: 'Why your OTP is not arriving (And how to fix it)',
    date: 'December 6, 2026',
    category: 'Troubleshooting',
    content: `
      <p>It is the most frustrating feeling: you paid for a number, you entered it on the app, and the code never arrives. Here are the 3 most common reasons this happens.</p>
      <h3>1. Your VPN doesn't match the number</h3>
      <p>If you rent a UK number but your VPN is set to Brazil, the app's anti-fraud system will flag the request and drop the SMS. Always match the VPN to the country of the number.</p>
      <h3>2. You are using the wrong app version</h3>
      <p>WhatsApp Business often rejects virtual numbers. Always use the standard WhatsApp app. Also, ensure your app is updated to the latest version from the App Store or Play Store.</p>
      <h3>3. The platform has blacklisted the number</h3>
      <p>Sometimes, the platform (like TikTok or Instagram) has already blacklisted the carrier. If your code doesn't arrive within 15 minutes, the system will automatically refund you. Just try a different country.</p>
    `
  },
  'best-vpns-for-nigerians-2026': {
    title: 'The Best VPNs for Nigerians in 2026',
    date: 'December 5, 2026',
    category: 'Review',
    content: `
      <p>Whether you are trying to bypass geo-restrictions or protect your data on public WiFi, you need a good VPN. We tested the top providers to see which ones offer the best value for Nigerians.</p>
      <h3>1. NordVPN</h3>
      <p>Fast, secure, and with servers in almost every country. It is the best all-rounder, especially for streaming and verifying virtual numbers.</p>
      <h3>2. ExpressVPN</h3>
      <p>Premium price, but premium service. ExpressVPN has the most reliable connections, making it perfect for heavy downloaders.</p>
      <h3>3. PIA VPN</h3>
      <p>If you are on a budget, Private Internet Access is the way to go. It is affordable and allows up to 10 devices on a single account.</p>
    `
  }
};

// Tell Next.js to statically generate these specific blog posts
export function generateStaticParams() {
  return Object.keys(POSTS).map((slug) => ({ slug }));
}

export default function BlogPost({ params }: { params: { slug: string } }) {
  const post = POSTS[params.slug];

  if (!post) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-white">
        <div className="text-center">
          <h1 className="text-4xl font-bold mb-4">404 - Article Not Found</h1>
          <Link href="/blog" className="text-blue-500 hover:underline">Back to Blog</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950">
      <LandingHeader />
      
      <main className="pt-32 pb-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto">
          
          <Link href="/blog" className="inline-flex items-center text-sm text-slate-400 hover:text-white mb-8 transition-colors">
            <ArrowLeft className="h-4 w-4 mr-2" /> Back to all articles
          </Link>

          <div className="mb-10">
            <div className="flex items-center gap-4 text-xs text-slate-500 mb-4">
              <span className="px-3 py-1 rounded-full bg-blue-950 text-blue-400 border border-blue-900">{post.category}</span>
              <span className="flex items-center gap-1"><Calendar className="h-3 w-3" /> {post.date}</span>
              <span className="flex items-center gap-1"><User className="h-3 w-3" /> OTP360 Team</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-black text-white leading-tight mb-4">
              {post.title}
            </h1>
          </div>

          {/* The Blog Content */}
          <div 
            className="prose prose-invert prose-slate max-w-none prose-headings:text-white prose-h3:text-xl prose-h3:font-bold prose-h3:mt-8 prose-h3:mb-4 prose-p:text-slate-400 prose-p:leading-relaxed prose-p:mb-6" 
            dangerouslySetInnerHTML={{ __html: post.content }} 
          />

        </div>
      </main>

      <LandingFooter />
    </div>
  );
}
// frontend/app/blog/page.tsx
import Link from 'next/link';
import { LandingHeader } from '@/components/LandingHeader';
import { LandingFooter } from '@/components/LandingFooter';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Calendar, ArrowRight } from 'lucide-react';

const POSTS = [
  {
    slug: 'how-to-get-us-whatsapp-number-nigeria',
    title: 'How to get a US WhatsApp Number from Nigeria (2026 Guide)',
    excerpt: 'Learn how to bypass the SIM card barrier and verify a US WhatsApp account safely using virtual numbers.',
    date: 'December 7, 2026',
    category: 'Tutorial',
  },
  {
    slug: 'why-your-otp-is-not-arriving',
    title: 'Why your OTP is not arriving (And how to fix it)',
    excerpt: 'A deep dive into the most common reasons OTPs fail, including VPN mismatches, app updates, and carrier bans.',
    date: 'December 6, 2026',
    category: 'Troubleshooting',
  },
  {
    slug: 'best-vpns-for-nigerians-2026',
    title: 'The Best VPNs for Nigerians in 2026',
    excerpt: 'We tested NordVPN, ExpressVPN, and PIA to find out which one provides the best value and speed for Nigerian users.',
    date: 'December 5, 2026',
    category: 'Review',
  }
];

export default function BlogPage() {
  return (
    <div className="min-h-screen bg-slate-950">
      <LandingHeader />
      
      <main className="pt-32 pb-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          
          <div className="text-center mb-16">
            <h1 className="text-4xl font-black text-white mb-4">The OTP360 Blog</h1>
            <p className="text-slate-400">Guides, tutorials, and insights for the digital hustler.</p>
          </div>

          <div className="space-y-6">
            {POSTS.map((post) => (
              <Card key={post.slug} className="bg-slate-900 border-slate-800 shadow-none hover:border-slate-700 transition-colors group">
                <CardContent className="p-6 sm:p-8">
                  <div className="flex items-center gap-4 text-xs text-slate-500 mb-3">
                    <span className="flex items-center gap-1"><Calendar className="h-3 w-3" /> {post.date}</span>
                    <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">{post.category}</span>
                  </div>
                  <CardTitle className="text-xl sm:text-2xl font-bold text-white mb-2 group-hover:text-blue-500 transition-colors">
                    {post.title}
                  </CardTitle>
                  <CardDescription className="text-slate-400 text-sm sm:text-base mb-4">
                    {post.excerpt}
                  </CardDescription>
                  <Link href={`/blog/${post.slug}`} className="text-blue-500 text-sm font-semibold flex items-center gap-1 hover:text-blue-400">
                    Read Article <ArrowRight className="h-4 w-4" />
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>

        </div>
      </main>

      <LandingFooter />
    </div>
  );
}
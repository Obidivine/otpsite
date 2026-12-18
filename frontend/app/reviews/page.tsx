// frontend/app/reviews/page.tsx
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { LandingHeader } from '@/components/LandingHeader';
import { LandingFooter } from '@/components/LandingFooter';
import { Star, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

export default function ReviewsPage() {
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchReviews() {
      try {
        // Use your ngrok URL here, or NEXT_PUBLIC_API_URL from env
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'https://tobie-graybearded-louis.ngrok-free.dev';
        const res = await fetch(`${apiUrl}/api/v1/public/reviews`);
        if (res.ok) {
          const json = await res.json();
          setData(json);
        }
      } catch (err) {
        console.error('Failed to fetch reviews:', err);
      } finally {
        setIsLoading(false);
      }
    }
    fetchReviews();
  }, []);

  const averageRating = data?.average_rating || "5.0";
  const totalReviews = data?.total_reviews || 0;
  const reviews = data?.reviews || [];

  return (
    <div className="min-h-screen bg-slate-950">
      <LandingHeader />
      
      <main className="pt-32 pb-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-green-950/50 border border-green-900 text-green-400 text-xs font-semibold mb-6">
              <ShieldCheck className="h-3.5 w-3.5" />
              Verified Testimonials
            </div>
            <h1 className="text-4xl sm:text-5xl font-black text-white mb-6 tracking-tight">
              Trusted by thousands of <span className="text-blue-500">Nigerians.</span>
            </h1>
            <p className="text-lg text-slate-400 max-w-2xl mx-auto">
              We don't fake reviews. Here is what real users who successfully received their OTP codes have to say about OTP360.
            </p>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center mb-12 shadow-2xl">
            {isLoading ? (
              <Skeleton className="h-16 w-24 mx-auto bg-slate-800" />
            ) : (
              <>
                <div className="text-6xl font-black text-white mb-4">{averageRating}</div>
                <div className="flex justify-center gap-1 text-yellow-500 mb-4">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star key={s} className={`h-6 w-6 ${s <= Math.round(Number(averageRating)) ? 'fill-current' : 'text-slate-700'}`} />
                  ))}
                </div>
                <p className="text-slate-400 font-medium">
                  Based on {totalReviews} verified session ratings
                </p>
              </>
            )}
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-40 rounded-xl bg-slate-800" />)}
            </div>
          ) : reviews.length === 0 ? (
            <div className="text-center p-12 bg-slate-900 rounded-xl border border-slate-800 text-slate-500">
              No reviews yet. Be the first to rate a session!
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {reviews.map((review: any, i: number) => (
                <div key={i} className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-sm">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex gap-1 text-yellow-500">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star key={s} className={`h-4 w-4 ${s <= review.rating ? 'fill-current' : 'text-slate-700'}`} />
                      ))}
                    </div>
                    <CheckCircle2 className="h-5 w-5 text-green-500" />
                  </div>
                  <p className="text-slate-300 text-sm leading-relaxed mb-4">
                    "{review.feedback}"
                  </p>
                  <div className="flex items-center gap-3 pt-4 border-t border-slate-800">
                    <div className="h-8 w-8 rounded-full bg-blue-950 text-blue-400 flex items-center justify-center font-bold text-xs">
                      {review.email.substring(0, 1).toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-white">{review.email}</p>
                      <p className="text-xs text-slate-500">{new Date(review.date).toLocaleDateString()}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="mt-16 text-center">
            <h2 className="text-2xl font-bold text-white mb-4">Ready to join them?</h2>
            <Link 
              href="/signup" 
              className="inline-flex items-center justify-center h-12 px-8 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition-colors"
            >
              Create Your Free Account
            </Link>
          </div>

        </div>
      </main>

      <LandingFooter />
    </div>
  );
}

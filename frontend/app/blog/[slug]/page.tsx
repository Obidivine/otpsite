// frontend/app/blog/[slug]/page.tsx
import { Suspense } from 'react';
import BlogPostContent from './BlogPostContent';

export default function BlogPostPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400">
          Loading post...
        </div>
      }
    >
      <BlogPostContent />
    </Suspense>
  );
}
// frontend/app/blog/[slug]/page.tsx
import { Suspense } from 'react';
import { connection } from 'next/server';
import BlogContent from './BlogContent';

export function generateStaticParams() {
  return [
    { slug: 'how-to-get-us-whatsapp-number-nigeria' },
    { slug: 'why-your-otp-is-not-arriving' },
    { slug: 'best-vpns-for-nigerians-2026' }
  ];
}

async function DynamicMarker() {
  await connection();
  return null;
}

export default async function BlogPost({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = await params;
  
  return (
    <>
      <Suspense fallback={null}>
        <DynamicMarker />
      </Suspense>
      <BlogContent slug={resolvedParams.slug} />
    </>
  );
}
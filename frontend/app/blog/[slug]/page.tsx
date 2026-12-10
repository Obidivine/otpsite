// frontend/app/blog/[slug]/page.tsx
import BlogPostContent from './BlogPostContent';

export const instant = false;

export default function BlogPostPage() {
  return <BlogPostContent />;
}
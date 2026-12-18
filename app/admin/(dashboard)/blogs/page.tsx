import React from 'react';
import { listBlogPosts, listLanguages } from '@/lib/cms-store';
import { BlogManagerClient } from '@/components/admin/BlogManagerClient';

export const dynamic = 'force-dynamic';

export default async function AdminBlogsPage() {
  const [posts, languages] = await Promise.all([listBlogPosts(), listLanguages()]);

  return <BlogManagerClient initialPosts={posts} languages={languages} />;
}

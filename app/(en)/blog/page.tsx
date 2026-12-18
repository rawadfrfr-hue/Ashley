import React from 'react';
import type { Metadata } from 'next';
import {
  getActiveLanguagesCached,
  getGlobalSettingsCached,
  getPublishedBlogPostsCached,
} from '@/lib/cms-store';
import { generateBlogIndexMetadata } from '@/lib/blog-seo';
import { BlogListClient } from '@/components/blog/BlogListClient';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  return generateBlogIndexMetadata('en');
}

export default async function EnBlogIndexPage() {
  const [allPublished, activeLanguages, globalSettings] = await Promise.all([
    getPublishedBlogPostsCached(),
    getActiveLanguagesCached(),
    getGlobalSettingsCached(),
  ]);

  const enPosts = allPublished.filter((p) => p.languageCode.toLowerCase() === 'en');
  const otherLanguagePosts = allPublished.filter((p) => p.languageCode.toLowerCase() !== 'en');

  return (
    <BlogListClient
      locale="en"
      posts={enPosts}
      otherLanguagePosts={otherLanguagePosts}
      activeLanguages={activeLanguages}
      siteName={globalSettings.siteName || 'Save Vibe'}
    />
  );
}

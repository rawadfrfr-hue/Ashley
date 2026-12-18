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
  return generateBlogIndexMetadata('bn');
}

export default async function BnBlogIndexPage() {
  const [allPublished, activeLanguages, globalSettings] = await Promise.all([
    getPublishedBlogPostsCached(),
    getActiveLanguagesCached(),
    getGlobalSettingsCached(),
  ]);

  const bnPosts = allPublished.filter((p) => p.languageCode.toLowerCase() === 'bn');
  const otherLanguagePosts = allPublished.filter((p) => p.languageCode.toLowerCase() !== 'bn');

  return (
    <BlogListClient
      locale="bn"
      posts={bnPosts}
      otherLanguagePosts={otherLanguagePosts}
      activeLanguages={activeLanguages}
      siteName={globalSettings.siteName || 'Save Vibe'}
    />
  );
}

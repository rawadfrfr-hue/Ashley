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

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  return generateBlogIndexMetadata(lang.toLowerCase());
}

export default async function DynamicLangBlogIndexPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const code = lang.toLowerCase();

  const [allPublished, activeLanguages, globalSettings] = await Promise.all([
    getPublishedBlogPostsCached(),
    getActiveLanguagesCached(),
    getGlobalSettingsCached(),
  ]);

  const langPosts = allPublished.filter((p) => p.languageCode.toLowerCase() === code);
  const otherLanguagePosts = allPublished.filter((p) => p.languageCode.toLowerCase() !== code);

  return (
    <BlogListClient
      locale={code}
      posts={langPosts}
      otherLanguagePosts={otherLanguagePosts}
      activeLanguages={activeLanguages}
      siteName={globalSettings.siteName || 'Save Vibe'}
    />
  );
}

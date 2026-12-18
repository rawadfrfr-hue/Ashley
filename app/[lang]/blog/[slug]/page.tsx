import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  getActiveLanguagesCached,
  getBlogPostBySlug,
  getGlobalSettingsCached,
  getPublishedBlogPostsCached,
} from '@/lib/cms-store';
import { buildBlogPostJsonLd, generateBlogPostMetadata } from '@/lib/blog-seo';
import { BlogArticleView } from '@/components/blog/BlogArticleView';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}): Promise<Metadata> {
  const { lang, slug } = await params;
  return generateBlogPostMetadata(lang.toLowerCase(), slug);
}

export default async function DynamicLangBlogArticlePage({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}) {
  const { lang, slug } = await params;
  const code = lang.toLowerCase();

  const [post, allLangPosts, activeLanguages, globalSettings] = await Promise.all([
    getBlogPostBySlug(code, slug, { publishedOnly: true }),
    getPublishedBlogPostsCached(code),
    getActiveLanguagesCached(),
    getGlobalSettingsCached(),
  ]);

  if (!post) {
    notFound();
  }

  const siteName = globalSettings.siteName || 'Save Vibe';
  const relatedPosts = allLangPosts.filter((p) => p.id !== post.id).slice(0, 2);
  const schemas = buildBlogPostJsonLd(post, siteName);

  return (
    <>
      {schemas.map((schema, idx) => (
        <script
          key={idx}
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(schema).replace(/</g, '\\u003c'),
          }}
        />
      ))}
      <BlogArticleView
        locale={code}
        post={post}
        relatedPosts={relatedPosts}
        activeLanguages={activeLanguages}
        siteName={siteName}
      />
    </>
  );
}

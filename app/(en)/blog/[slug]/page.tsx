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
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  return generateBlogPostMetadata('en', slug);
}

export default async function EnBlogArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [post, allEnPosts, activeLanguages, globalSettings] = await Promise.all([
    getBlogPostBySlug('en', slug, { publishedOnly: true }),
    getPublishedBlogPostsCached('en'),
    getActiveLanguagesCached(),
    getGlobalSettingsCached(),
  ]);

  if (!post) {
    notFound();
  }

  const siteName = globalSettings.siteName || 'Save Vibe';
  const relatedPosts = allEnPosts.filter((p) => p.id !== post.id).slice(0, 2);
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
        locale="en"
        post={post}
        relatedPosts={relatedPosts}
        activeLanguages={activeLanguages}
        siteName={siteName}
      />
    </>
  );
}

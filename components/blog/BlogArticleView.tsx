'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, BookOpen } from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { MarkdownRenderer } from '@/components/blog/MarkdownRenderer';
import type { CmsBlogPostRecord, CmsLanguageRecord } from '@/lib/cms-types';
import { isSafeHttpOrRelativeUrl } from '@/lib/cms-types';
import { getLocalizedPath } from '@/lib/i18n';

interface BlogArticleViewProps {
  locale: string;
  post: CmsBlogPostRecord;
  relatedPosts: CmsBlogPostRecord[];
  activeLanguages: CmsLanguageRecord[];
  siteName: string;
}

function getBlogIndexHref(locale: string): string {
  return locale.toLowerCase() === 'en' ? '/blog' : `/${locale.toLowerCase()}/blog`;
}

function getPostHref(languageCode: string, slug: string): string {
  const lang = languageCode.toLowerCase();
  return lang === 'en' ? `/blog/${slug}` : `/${lang}/blog/${slug}`;
}

function estimateReadingMinutes(content: string): number {
  const words = content
    .replace(/[#*_`>\-\[\]()]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

function formatPublishedDate(iso: string, locale: string): string {
  try {
    return new Date(iso).toLocaleDateString(locale === 'bn' ? 'bn-BD' : 'en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  } catch {
    return iso.slice(0, 10);
  }
}

function getCategoryDownloaderCta(category: string, locale: string) {
  const isBn = locale === 'bn';
  const cat = category.toLowerCase();
  if (cat === 'facebook') {
    return {
      href: getLocalizedPath('/facebook', locale),
      title: isBn ? 'ফেসবুক ভিডিও ডাউনলোডার ব্যবহার করুন' : 'Try the Facebook Video Downloader',
      desc: isBn
        ? 'যেকোনো পাবলিক ফেসবুক রিলস বা ভিডিও লিংক পেস্ট করে ফুল HD MP4 ডাউনলোড করুন।'
        : 'Paste any public Facebook Reel or Watch URL to download crisp 1080p MP4 or MP3 audio.',
      cta: isBn ? 'ফেসবুক ডাউনলোডার খুলুন' : 'Open Facebook Downloader',
    };
  }
  if (cat === 'instagram') {
    return {
      href: getLocalizedPath('/instagram', locale),
      title: isBn ? 'ইনস্টাগ্রাম রিলস ডাউনলোডার ব্যবহার করুন' : 'Try the Instagram Reels Downloader',
      desc: isBn
        ? 'কোনো লগইন ছাড়াই ইনস্টাগ্রাম রিলস ও ভিডিও সরাসরি গ্যালারিতে সেভ করুন।'
        : 'Save public Instagram Reels and video posts directly in HD without logging in.',
      cta: isBn ? 'ইনস্টাগ্রাম ডাউনলোডার খুলুন' : 'Open Instagram Downloader',
    };
  }
  if (cat === 'tiktok') {
    return {
      href: getLocalizedPath('/tiktok', locale),
      title: isBn ? 'টিকটক ভিডিও ডাউনলোডার ব্যবহার করুন' : 'Try the TikTok Video Downloader',
      desc: isBn
        ? 'ওয়াটারমার্ক ছাড়াই টিকটক ভিডিও HD ফরম্যাটে ডাউনলোড করুন।'
        : 'Download public TikTok clips cleanly in HD MP4 or extract MP3 audio.',
      cta: isBn ? 'টিকটক ডাউনলোডার খুলুন' : 'Open TikTok Downloader',
    };
  }
  if (cat === 'reddit') {
    return {
      href: getLocalizedPath('/reddit', locale),
      title: isBn ? 'রেডিট ভিডিও ডাউনলোডার ব্যবহার করুন' : 'Try the Reddit Video Downloader',
      desc: isBn
        ? 'অডিওসহ রেডিট ভিডিও সরাসরি MP4 ফরম্যাটে সেভ করুন।'
        : 'Download Reddit videos with audio merged into a single clean MP4 file.',
      cta: isBn ? 'রেডিট ডাউনলোডার খুলুন' : 'Open Reddit Downloader',
    };
  }
  return {
    href: getLocalizedPath('/', locale),
    title: isBn ? 'Save Vibe ফ্রি ভিডিও ডাউনলোডার' : 'Try Save Vibe Video Downloader',
    desc: isBn
      ? 'ফেসবুক, ইনস্টাগ্রাম, টিকটক ও রেডিট থেকে দ্রুত এবং নিরাপদে ভিডিও ডাউনলোড করুন।'
      : 'Save public videos from Facebook, Instagram, TikTok, and Reddit in HD directly in your browser.',
    cta: isBn ? 'ডাউনলোডার ব্যবহার করুন' : 'Go to Downloader',
  };
}

export function BlogArticleView({
  locale,
  post,
  relatedPosts,
  activeLanguages,
  siteName,
}: BlogArticleViewProps) {
  const isBn = locale === 'bn';
  const [coverFailed, setCoverFailed] = useState(false);

  const blogIndexHref = getBlogIndexHref(locale);
  const readMins = estimateReadingMinutes(post.content);
  const hasValidCover =
    Boolean(post.coverImageUrl?.trim()) &&
    isSafeHttpOrRelativeUrl(post.coverImageUrl.trim()) &&
    !coverFailed;

  const ctaInfo = getCategoryDownloaderCta(post.category, locale);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900">
      <Header locale={locale} activeLanguages={activeLanguages} siteName={siteName} />

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-10">
        {/* Back link & breadcrumb */}
        <div className="flex items-center justify-between gap-4">
          <Link
            href={blogIndexHref}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{isBn ? 'সব ব্লগ পোস্টে ফিরুন' : 'Back to Blog'}</span>
          </Link>

          <span className="text-xs text-slate-500">
            {post.category}
          </span>
        </div>

        {/* Article Container */}
        <article className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden">
          {hasValidCover ? (
            <div className="aspect-video w-full overflow-hidden bg-slate-100 border-b border-slate-100">
              <img
                src={post.coverImageUrl.trim()}
                alt={post.title}
                referrerPolicy="no-referrer"
                onError={() => setCoverFailed(true)}
                className="w-full h-full object-cover"
              />
            </div>
          ) : post.coverImageUrl?.trim() ? (
            <div className="aspect-video w-full bg-gradient-to-br from-slate-900 via-slate-800 to-[#1877F2]/90 border-b border-slate-100 flex flex-col items-center justify-center p-6 text-white/90">
              <BookOpen className="w-9 h-9 mb-2 opacity-80" />
              <span className="text-xs font-semibold">{post.category}</span>
            </div>
          ) : null}

          <div className="p-6 sm:p-10 space-y-6">
            <header className="space-y-4 border-b border-slate-100 pb-6">
              <div className="flex items-center flex-wrap gap-2 text-xs text-slate-500">
                <span className="font-semibold text-[#1877F2]">{post.category}</span>
                <span aria-hidden="true">·</span>
                <time dateTime={post.publishedAt}>
                  {formatPublishedDate(post.publishedAt, locale)}
                </time>
                <span aria-hidden="true">·</span>
                <span>{isBn ? `${readMins} মিনিট পাঠ` : `${readMins} min read`}</span>
              </div>

              <h1 className="text-2xl sm:text-4xl font-bold text-slate-900 tracking-tight leading-tight text-balance">
                {post.title}
              </h1>

              {post.metaDescription && (
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  {post.metaDescription}
                </p>
              )}
            </header>

            <MarkdownRenderer content={post.content} />
          </div>
        </article>

        {/* Contextual Downloader CTA */}
        <section className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="space-y-1.5 max-w-lg">
            <h2 className="text-base sm:text-lg font-bold text-slate-900">{ctaInfo.title}</h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{ctaInfo.desc}</p>
          </div>
          <Link
            href={ctaInfo.href}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#1877F2] hover:bg-[#166fe5] rounded-xl transition-colors whitespace-nowrap shrink-0"
          >
            <span>{ctaInfo.cta}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </section>

        {/* Related Articles */}
        {relatedPosts.length > 0 && (
          <section className="space-y-4 pt-2">
            <h2 className="text-base font-bold text-slate-900">
              {isBn ? 'আরও পড়ুন' : 'More from Save Vibe Blog'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {relatedPosts.map((item) => (
                <Link
                  key={item.id}
                  href={getPostHref(item.languageCode, item.slug)}
                  className="group bg-white border border-slate-200/90 hover:border-slate-300 rounded-xl p-5 space-y-2 transition-colors"
                >
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-[#1877F2]">{item.category}</span>
                    <span aria-hidden="true">·</span>
                    <time dateTime={item.publishedAt}>
                      {formatPublishedDate(item.publishedAt, item.languageCode)}
                    </time>
                  </div>
                  <p className="text-sm font-bold text-slate-900 group-hover:text-[#1877F2] transition-colors line-clamp-2">
                    {item.title}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

      <Footer locale={locale} siteName={siteName} />
    </div>
  );
}

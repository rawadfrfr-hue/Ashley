'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen, Search } from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import type { CmsBlogPostRecord, CmsLanguageRecord } from '@/lib/cms-types';
import { isSafeHttpOrRelativeUrl } from '@/lib/cms-types';

interface BlogListClientProps {
  locale: string;
  posts: CmsBlogPostRecord[];
  otherLanguagePosts?: CmsBlogPostRecord[];
  activeLanguages: CmsLanguageRecord[];
  siteName: string;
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
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return iso.slice(0, 10);
  }
}

function BlogCoverThumb({ src, alt, category }: { src: string; alt: string; category: string }) {
  const [failed, setFailed] = useState(false);
  const validSrc = src.trim() && isSafeHttpOrRelativeUrl(src.trim()) && !failed;

  if (validSrc) {
    return (
      <div className="aspect-video w-full overflow-hidden bg-slate-100 border-b border-slate-100">
        <img
          src={src.trim()}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  return (
    <div className="aspect-video w-full bg-gradient-to-br from-slate-900 via-slate-800 to-[#1877F2]/90 border-b border-slate-100 flex flex-col items-center justify-center p-6 text-white/90">
      <BookOpen className="w-8 h-8 mb-2 opacity-80" />
      <span className="text-xs font-semibold tracking-wide opacity-90">{category}</span>
    </div>
  );
}

export function BlogListClient({
  locale,
  posts,
  otherLanguagePosts = [],
  activeLanguages,
  siteName,
}: BlogListClientProps) {
  const isBn = locale === 'bn';
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [query, setQuery] = useState('');

  // If the current language has no posts yet (e.g., a newly added locale), display available posts smoothly
  const usingFallbackPosts = posts.length === 0 && otherLanguagePosts.length > 0;
  const primaryList = usingFallbackPosts ? otherLanguagePosts : posts;

  const categories = useMemo(() => {
    const unique = new Set<string>();
    for (const post of primaryList) {
      if (post.category) unique.add(post.category);
    }
    return Array.from(unique);
  }, [primaryList]);

  const filteredPosts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return primaryList.filter((post) => {
      if (
        selectedCategory !== 'all' &&
        post.category.toLowerCase() !== selectedCategory.toLowerCase()
      ) {
        return false;
      }
      if (q) {
        const hay = `${post.title} ${post.metaDescription} ${post.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [primaryList, selectedCategory, query]);

  const langNameMap = useMemo(
    () => new Map(activeLanguages.map((l) => [l.code.toLowerCase(), l.nativeName])),
    [activeLanguages]
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900 relative">
      <div className="hero-top-fade theme-default" aria-hidden="true" />
      <Header locale={locale} activeLanguages={activeLanguages} siteName={siteName} />

      <main className="relative z-10 flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-10">
        {/* Editorial Hero Header */}
        <section className="space-y-4 max-w-2xl">
          <p className="text-xs font-semibold text-[#1877F2]">
            {isBn ? `${siteName} ব্লগ` : `${siteName} Blog`}
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight text-balance">
            {isBn
              ? 'ভিডিও ডাউনলোড গাইড, টিপস ও টিউটোরিয়াল'
              : 'Video Downloading Guides, Tips & Tutorials'}
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            {isBn
              ? 'ফেসবুক, ইনস্টাগ্রাম, টিকটক ও রেডিট থেকে নিরাপদে এবং ফুল HD কোয়ালিটিতে ভিডিও সেভ করার সহজ গাইড ও আপডেট পড়ুন।'
              : 'Practical tutorials for saving public Reels, Watch clips, Shorts, and audio tracks in crisp HD quality—fast, private, and browser-native.'}
          </p>
        </section>

        {/* Interactive Category Filter & Search Controls */}
        <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div
            role="tablist"
            aria-label={isBn ? 'ক্যাটাগরি ফিল্টার' : 'Filter articles by category'}
            className="flex items-center gap-1.5 flex-wrap"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedCategory === 'all'}
              onClick={() => setSelectedCategory('all')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                selectedCategory === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-600 border border-slate-200 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              {isBn ? 'সব পোস্ট' : 'All Posts'}
            </button>
            {categories.map((cat) => {
              const active = selectedCategory.toLowerCase() === cat.toLowerCase();
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-slate-900 text-white'
                      : 'bg-white text-slate-600 border border-slate-200 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-64 shrink-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={isBn ? 'আর্টিকেল খুঁজুন...' : 'Search articles...'}
              className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#1877F2]"
            />
          </div>
        </section>

        {usingFallbackPosts && (
          <p className="text-xs text-slate-500">
            Showing published articles from our global blog library while localized posts for this language are being added.
          </p>
        )}

        {/* Primary Blog Cards Grid */}
        {filteredPosts.length === 0 ? (
          <section className="bg-white border border-slate-200 rounded-2xl p-12 text-center space-y-3">
            <p className="text-base font-semibold text-slate-900">
              {isBn ? 'কোনো ব্লগ পোস্ট পাওয়া যায়নি' : 'No matching articles found'}
            </p>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              {isBn
                ? 'অন্য ক্যাটাগরি বেছে নিন অথবা সার্চ ফিল্টার রিসেট করুন।'
                : 'Try selecting another category or clearing your search query.'}
            </p>
            {(selectedCategory !== 'all' || query) && (
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('all');
                  setQuery('');
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#1877F2] hover:bg-[#166fe5] rounded-lg transition-colors cursor-pointer"
              >
                {isBn ? 'ফিল্টার রিসেট করুন' : 'Reset Filters'}
              </button>
            )}
          </section>
        ) : (
          <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredPosts.map((post) => {
              const postHref = getPostHref(post.languageCode, post.slug);
              const readMins = estimateReadingMinutes(post.content);
              return (
                <article
                  key={post.id}
                  className="group bg-white border border-slate-200/90 rounded-2xl overflow-hidden flex flex-col transition-colors hover:border-slate-300"
                >
                  <Link href={postHref} className="block focus:outline-none">
                    <BlogCoverThumb
                      src={post.coverImageUrl}
                      alt={post.title}
                      category={post.category}
                    />
                  </Link>

                  <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-2.5">
                      <div className="flex items-center flex-wrap gap-2 text-xs text-slate-500">
                        <span className="font-semibold text-[#1877F2]">{post.category}</span>
                        <span aria-hidden="true">·</span>
                        <time dateTime={post.publishedAt}>
                          {formatPublishedDate(post.publishedAt, post.languageCode)}
                        </time>
                        <span aria-hidden="true">·</span>
                        <span>{isBn ? `${readMins} মিনিট পাঠ` : `${readMins} min read`}</span>
                      </div>

                      <h2 className="text-lg sm:text-xl font-bold text-slate-900 leading-snug tracking-tight group-hover:text-[#1877F2] transition-colors">
                        <Link href={postHref} className="focus:outline-none">
                          {post.title}
                        </Link>
                      </h2>

                      <p className="text-sm text-slate-600 leading-relaxed line-clamp-3">
                        {post.metaDescription ||
                          post.content.replace(/[#*_`>\[\]()]/g, '').slice(0, 160)}
                      </p>
                    </div>

                    <div className="pt-2">
                      <Link
                        href={postHref}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 hover:text-[#1877F2] transition-colors"
                      >
                        <span>{isBn ? 'পুরো আর্টিকেল পড়ুন' : 'Read article'}</span>
                        <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        )}

        {/* Secondary Cross-Language Discovery Row */}
        {!usingFallbackPosts && otherLanguagePosts.length > 0 && (
          <section className="pt-6 border-t border-slate-200 space-y-4">
            <h2 className="text-base font-bold text-slate-900">
              {isBn ? 'অন্যান্য ভাষায় প্রকাশিত গাইড' : 'Guides in Other Languages'}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {otherLanguagePosts.slice(0, 4).map((post) => {
                const postHref = getPostHref(post.languageCode, post.slug);
                const nativeLang =
                  langNameMap.get(post.languageCode.toLowerCase()) || post.languageCode.toUpperCase();
                return (
                  <Link
                    key={post.id}
                    href={postHref}
                    className="group bg-white border border-slate-200/80 hover:border-slate-300 rounded-xl p-4 flex items-center justify-between gap-4 transition-colors"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="font-semibold text-slate-700">{nativeLang}</span>
                        <span aria-hidden="true">·</span>
                        <span>{post.category}</span>
                      </div>
                      <p className="text-sm font-semibold text-slate-900 group-hover:text-[#1877F2] transition-colors truncate">
                        {post.title}
                      </p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-[#1877F2] shrink-0" />
                  </Link>
                );
              })}
            </div>
          </section>
        )}
      </main>

      <Footer locale={locale} siteName={siteName} />
    </div>
  );
}

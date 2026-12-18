'use client';

import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Eye,
  FileText,
  ArrowLeft,
  Save,
  Bold,
  Italic,
  Heading2,
  Heading3,
  Link2,
  List,
  ListOrdered,
  Quote,
  Code,
  ImageIcon,
  PauseCircle,
} from 'lucide-react';
import {
  BLOG_CATEGORIES,
  CmsBlogPostRecord,
  CmsLanguageRecord,
  isSafeHttpOrRelativeUrl,
  sanitizeBlogSlug,
} from '@/lib/cms-types';
import { MarkdownRenderer } from '@/components/blog/MarkdownRenderer';

interface BlogManagerClientProps {
  initialPosts: CmsBlogPostRecord[];
  languages: CmsLanguageRecord[];
}

interface EditorFormState {
  id: string | null;
  title: string;
  slug: string;
  category: string;
  customCategory: string;
  languageCode: string;
  metaDescription: string;
  coverImageUrl: string;
  content: string;
  isPublished: boolean;
}

function buildEmptyForm(defaultLang: string): EditorFormState {
  return {
    id: null,
    title: '',
    slug: '',
    category: 'Facebook',
    customCategory: '',
    languageCode: defaultLang,
    metaDescription: '',
    coverImageUrl: '',
    content: '',
    isPublished: true,
  };
}

function getPublicPostHref(languageCode: string, slug: string): string {
  const lang = languageCode.toLowerCase();
  return lang === 'en' ? `/blog/${slug}` : `/${lang}/blog/${slug}`;
}

function formatDateShort(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return iso;
  }
}

export function BlogManagerClient({ initialPosts, languages }: BlogManagerClientProps) {
  const defaultLang = languages.find((l) => l.isDefault)?.code || languages[0]?.code || 'en';
  const [posts, setPosts] = useState<CmsBlogPostRecord[]>(initialPosts);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [langFilter, setLangFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');

  // Editor state
  const [editorOpen, setEditorOpen] = useState(false);
  const [form, setForm] = useState<EditorFormState>(() => buildEmptyForm(defaultLang));
  const [slugTouched, setSlugTouched] = useState(false);
  const [editorTab, setEditorTab] = useState<'write' | 'preview'>('write');
  const [coverImageError, setCoverImageError] = useState(false);
  const [saving, setSaving] = useState(false);

  // Inline delete confirm state (no window.confirm)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Feedback banners
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const allCategories = useMemo(() => {
    const set = new Set<string>(BLOG_CATEGORIES);
    for (const p of posts) {
      if (p.category) set.add(p.category);
    }
    return Array.from(set);
  }, [posts]);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return posts.filter((post) => {
      if (langFilter !== 'all' && post.languageCode.toLowerCase() !== langFilter) return false;
      if (categoryFilter !== 'all' && post.category.toLowerCase() !== categoryFilter.toLowerCase()) {
        return false;
      }
      if (statusFilter === 'published' && !post.isPublished) return false;
      if (statusFilter === 'draft' && post.isPublished) return false;
      if (q) {
        const hay = `${post.title} ${post.slug} ${post.category} ${post.metaDescription}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [posts, searchQuery, langFilter, categoryFilter, statusFilter]);

  const refreshPosts = async () => {
    const res = await fetch('/api/admin/blogs', { cache: 'no-store' });
    const json = await res.json();
    if (res.ok && json.success) {
      setPosts(json.data);
    }
  };

  const openCreateEditor = () => {
    setErrorMessage('');
    setStatusMessage('');
    setForm(buildEmptyForm(langFilter !== 'all' ? langFilter : defaultLang));
    setSlugTouched(false);
    setEditorTab('write');
    setCoverImageError(false);
    setEditorOpen(true);
  };

  const openEditEditor = (post: CmsBlogPostRecord) => {
    setErrorMessage('');
    setStatusMessage('');
    const isPresetCategory = (BLOG_CATEGORIES as readonly string[]).includes(post.category);
    setForm({
      id: post.id,
      title: post.title,
      slug: post.slug,
      category: isPresetCategory ? post.category : '__custom__',
      customCategory: isPresetCategory ? '' : post.category,
      languageCode: post.languageCode,
      metaDescription: post.metaDescription,
      coverImageUrl: post.coverImageUrl,
      content: post.content,
      isPublished: post.isPublished,
    });
    setSlugTouched(true);
    setEditorTab('write');
    setCoverImageError(false);
    setEditorOpen(true);
  };

  const handleTitleChange = (value: string) => {
    setForm((prev) => {
      const next = { ...prev, title: value };
      if (!slugTouched && !prev.id) {
        const generated = sanitizeBlogSlug(value);
        if (generated) {
          next.slug = generated;
        }
      }
      return next;
    });
  };

  const insertMarkdown = (before: string, after = '', placeholder = 'text') => {
    const el = textareaRef.current;
    if (!el) {
      setForm((prev) => ({ ...prev, content: `${prev.content}${before}${placeholder}${after}` }));
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = form.content.slice(start, end) || placeholder;
    const nextValue =
      form.content.slice(0, start) + before + selected + after + form.content.slice(end);
    setForm((prev) => ({ ...prev, content: nextValue }));
    requestAnimationFrame(() => {
      el.focus();
      const cursorStart = start + before.length;
      const cursorEnd = cursorStart + selected.length;
      el.setSelectionRange(cursorStart, cursorEnd);
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setStatusMessage('');

    const finalCategory =
      form.category === '__custom__' ? form.customCategory.trim() : form.category.trim();
    if (!finalCategory) {
      setErrorMessage('Please enter or select a category.');
      return;
    }

    const cleanSlug = sanitizeBlogSlug(form.slug);
    if (!cleanSlug) {
      setErrorMessage('Please provide a valid URL slug using lowercase letters, numbers, and hyphens.');
      return;
    }

    if (form.coverImageUrl.trim() && !isSafeHttpOrRelativeUrl(form.coverImageUrl.trim())) {
      setErrorMessage('Cover Image URL must start with https://, http://, or /.');
      return;
    }

    setSaving(true);
    try {
      const isEditing = Boolean(form.id);
      const payload = {
        ...(isEditing ? { id: form.id } : {}),
        title: form.title.trim(),
        slug: cleanSlug,
        category: finalCategory,
        languageCode: form.languageCode,
        metaDescription: form.metaDescription.trim(),
        coverImageUrl: form.coverImageUrl.trim(),
        content: form.content.trim(),
        isPublished: form.isPublished,
      };

      const res = await fetch('/api/admin/blogs', {
        method: isEditing ? 'PATCH' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Failed to save blog post.');
      }

      await refreshPosts();
      setEditorOpen(false);
      const livePath = getPublicPostHref(json.data.languageCode, json.data.slug);
      setStatusMessage(
        isEditing
          ? `Updated "${json.data.title}" (${livePath}) and refreshed sitemap.xml.`
          : `Published "${json.data.title}" (${livePath}) and added to sitemap.xml.`
      );
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to save blog post.');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublished = async (post: CmsBlogPostRecord) => {
    setErrorMessage('');
    setStatusMessage('');
    try {
      const res = await fetch('/api/admin/blogs', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: JSON.stringify({
          id: post.id,
          isPublished: !post.isPublished,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Failed to change publish status.');
      }
      await refreshPosts();
      setStatusMessage(
        `"${post.title}" is now ${!post.isPublished ? 'Published (visible & in sitemap.xml)' : 'Draft (hidden from public & sitemap.xml)'}.`
      );
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to update status.');
    }
  };

  const handleDelete = async (post: CmsBlogPostRecord) => {
    setErrorMessage('');
    setStatusMessage('');
    setDeletingId(post.id);
    try {
      const res = await fetch(`/api/admin/blogs?id=${encodeURIComponent(post.id)}`, {
        method: 'DELETE',
        headers: { 'X-Requested-With': 'XMLHttpRequest' },
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Failed to delete blog post.');
      }
      setConfirmDeleteId(null);
      await refreshPosts();
      setStatusMessage(`Deleted "${post.title}" and updated sitemap.xml.`);
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to delete blog post.');
    } finally {
      setDeletingId(null);
    }
  };

  const previewUrl = getPublicPostHref(
    form.languageCode,
    sanitizeBlogSlug(form.slug) || 'your-article-slug'
  );

  // Editor View
  if (editorOpen) {
    const canPreviewCover =
      form.coverImageUrl.trim().length > 0 &&
      isSafeHttpOrRelativeUrl(form.coverImageUrl.trim()) &&
      !coverImageError;

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => {
                setEditorOpen(false);
                setErrorMessage('');
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to All Blog Posts</span>
            </button>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              {form.id ? 'Edit Blog Post' : 'Create New Blog Post'}
            </h1>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setEditorOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="blog-post-editor-form"
              disabled={saving}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#1877F2] hover:bg-[#166fe5] rounded-lg transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5" />
              <span>
                {saving
                  ? 'Saving...'
                  : form.id
                    ? 'Update Post'
                    : form.isPublished
                      ? 'Publish Post'
                      : 'Save Draft'}
              </span>
            </button>
          </div>
        </div>

        {errorMessage && (
          <div className="flex items-center gap-2 text-xs font-medium text-rose-800 bg-rose-50 border border-rose-200 rounded-lg px-4 py-3">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form id="blog-post-editor-form" onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Primary Content Column */}
          <div className="lg:col-span-2 space-y-6">
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="space-y-1.5">
                <label htmlFor="blog-title" className="block text-xs font-semibold text-slate-700">
                  Article Title
                </label>
                <input
                  id="blog-title"
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  placeholder="e.g., How to Download Facebook Reels in 1080p HD"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#1877F2]"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="blog-slug" className="block text-xs font-semibold text-slate-700">
                    URL Slug
                  </label>
                  <span className="text-[11px] font-mono text-slate-500 truncate">
                    savevibe.bond{previewUrl}
                  </span>
                </div>
                <input
                  id="blog-slug"
                  type="text"
                  required
                  value={form.slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setForm((prev) => ({ ...prev, slug: e.target.value }));
                  }}
                  onBlur={() =>
                    setForm((prev) => ({
                      ...prev,
                      slug: sanitizeBlogSlug(prev.slug),
                    }))
                  }
                  placeholder="how-to-download-facebook-reels-hd"
                  className="w-full px-3.5 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-[#1877F2]"
                />
                <p className="text-[11px] text-slate-500">
                  Use lowercase Latin letters, numbers, and hyphens (for Bengali posts too, e.g., <code className="font-mono">instagram-reels-guide-bn</code>).
                </p>
              </div>

              {/* Markdown / Rich Text Editor */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="blog-content" className="block text-xs font-semibold text-slate-700">
                    Content (Markdown / Rich Formatting)
                  </label>
                  <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setEditorTab('write')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                        editorTab === 'write'
                          ? 'bg-white text-slate-900 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Write</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditorTab('preview')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                        editorTab === 'preview'
                          ? 'bg-white text-slate-900 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Live Preview</span>
                    </button>
                  </div>
                </div>

                {editorTab === 'write' ? (
                  <div className="border border-slate-200 rounded-xl overflow-hidden focus-within:border-[#1877F2]">
                    {/* Formatting Toolbar */}
                    <div className="flex flex-wrap items-center gap-1 px-2.5 py-2 bg-slate-50 border-b border-slate-200">
                      <button
                        type="button"
                        onClick={() => insertMarkdown('\n## ', '\n', 'Section Heading')}
                        title="Heading 2"
                        className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 rounded-md transition-colors cursor-pointer"
                      >
                        <Heading2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => insertMarkdown('\n### ', '\n', 'Subheading')}
                        title="Heading 3"
                        className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 rounded-md transition-colors cursor-pointer"
                      >
                        <Heading3 className="w-4 h-4" />
                      </button>
                      <span className="w-px h-4 bg-slate-200 mx-1" aria-hidden="true" />
                      <button
                        type="button"
                        onClick={() => insertMarkdown('**', '**', 'bold text')}
                        title="Bold"
                        className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 rounded-md transition-colors cursor-pointer"
                      >
                        <Bold className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => insertMarkdown('*', '*', 'italic text')}
                        title="Italic"
                        className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 rounded-md transition-colors cursor-pointer"
                      >
                        <Italic className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => insertMarkdown('[', '](/facebook)', 'Link label')}
                        title="Insert Link"
                        className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 rounded-md transition-colors cursor-pointer"
                      >
                        <Link2 className="w-4 h-4" />
                      </button>
                      <span className="w-px h-4 bg-slate-200 mx-1" aria-hidden="true" />
                      <button
                        type="button"
                        onClick={() => insertMarkdown('\n- ', '', 'List item')}
                        title="Bullet List"
                        className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 rounded-md transition-colors cursor-pointer"
                      >
                        <List className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => insertMarkdown('\n1. ', '', 'Step one')}
                        title="Numbered List"
                        className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 rounded-md transition-colors cursor-pointer"
                      >
                        <ListOrdered className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => insertMarkdown('\n> ', '\n', 'Important note or tip')}
                        title="Quote / Callout"
                        className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 rounded-md transition-colors cursor-pointer"
                      >
                        <Quote className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => insertMarkdown('`', '`', 'code')}
                        title="Inline Code"
                        className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 rounded-md transition-colors cursor-pointer"
                      >
                        <Code className="w-4 h-4" />
                      </button>
                    </div>

                    <textarea
                      ref={textareaRef}
                      id="blog-content"
                      required
                      rows={18}
                      value={form.content}
                      onChange={(e) => setForm((prev) => ({ ...prev, content: e.target.value }))}
                      placeholder="Write your article in Markdown... Use ## for headings, **bold**, - lists, 1. numbered steps, and [links](/facebook)."
                      className="w-full p-4 text-sm font-mono leading-relaxed text-slate-800 focus:outline-none resize-y"
                    />
                  </div>
                ) : (
                  <div className="min-h-[380px] p-6 border border-slate-200 rounded-xl bg-white">
                    {form.content.trim() ? (
                      <MarkdownRenderer content={form.content} />
                    ) : (
                      <p className="text-sm text-slate-400">
                        Start writing in the Write tab to preview formatted headings, lists, links, and quotes here.
                      </p>
                    )}
                  </div>
                )}
              </div>
            </section>
          </div>

          {/* Metadata & Publishing Sidebar */}
          <div className="space-y-6">
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <h2 className="text-sm font-bold text-slate-900">Publishing & Taxonomy</h2>

              <div className="space-y-1.5">
                <label htmlFor="blog-language" className="block text-xs font-semibold text-slate-700">
                  Language
                </label>
                <select
                  id="blog-language"
                  value={form.languageCode}
                  onChange={(e) => setForm((prev) => ({ ...prev, languageCode: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#1877F2]"
                >
                  {languages.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.nativeName} ({lang.name} · {lang.code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="blog-category" className="block text-xs font-semibold text-slate-700">
                  Category / Tag
                </label>
                <select
                  id="blog-category"
                  value={form.category}
                  onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#1877F2]"
                >
                  {BLOG_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                  <option value="__custom__">Custom Category...</option>
                </select>

                {form.category === '__custom__' && (
                  <input
                    type="text"
                    required
                    value={form.customCategory}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, customCategory: e.target.value }))
                    }
                    placeholder="Enter custom category (e.g., Guides)"
                    className="w-full mt-2 px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#1877F2]"
                  />
                )}
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-slate-900">Publish Immediately</p>
                  <p className="text-[11px] text-slate-500">
                    Visible on public blog & auto-added to sitemap.xml
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={form.isPublished}
                  onChange={(e) => setForm((prev) => ({ ...prev, isPublished: e.target.checked }))}
                  className="w-4 h-4 accent-[#1877F2] rounded cursor-pointer"
                  aria-label="Publish Immediately"
                />
              </div>
            </section>

            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <h2 className="text-sm font-bold text-slate-900">SEO & Cover Media</h2>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="blog-meta" className="block text-xs font-semibold text-slate-700">
                    Meta Description
                  </label>
                  <span
                    className={`text-[11px] font-mono tabular-nums ${
                      form.metaDescription.length > 160 ? 'text-amber-600' : 'text-slate-400'
                    }`}
                  >
                    {form.metaDescription.length}/160
                  </span>
                </div>
                <textarea
                  id="blog-meta"
                  rows={3}
                  maxLength={320}
                  value={form.metaDescription}
                  onChange={(e) => setForm((prev) => ({ ...prev, metaDescription: e.target.value }))}
                  placeholder="Concise SEO summary shown in Google Search and blog cards..."
                  className="w-full px-3 py-2 text-xs leading-relaxed border border-slate-200 rounded-lg focus:outline-none focus:border-[#1877F2]"
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="blog-cover" className="block text-xs font-semibold text-slate-700">
                  Cover Image URL
                </label>
                <input
                  id="blog-cover"
                  type="text"
                  value={form.coverImageUrl}
                  onChange={(e) => {
                    setCoverImageError(false);
                    setForm((prev) => ({ ...prev, coverImageUrl: e.target.value }));
                  }}
                  placeholder="/images/blog/facebook-hd-guide.jpg or https://..."
                  className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-[#1877F2]"
                />
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setCoverImageError(false);
                      setForm((prev) => ({
                        ...prev,
                        coverImageUrl: '/images/blog/facebook-hd-guide.jpg',
                      }));
                    }}
                    className="px-2 py-1 text-[11px] font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded cursor-pointer"
                  >
                    Use Cover 1
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCoverImageError(false);
                      setForm((prev) => ({
                        ...prev,
                        coverImageUrl: '/images/blog/instagram-reels-guide.jpg',
                      }));
                    }}
                    className="px-2 py-1 text-[11px] font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded cursor-pointer"
                  >
                    Use Cover 2
                  </button>
                </div>

                {/* Resilient Cover Preview */}
                <div className="mt-2 aspect-video w-full rounded-lg border border-slate-200 overflow-hidden bg-slate-50 flex items-center justify-center">
                  {canPreviewCover ? (
                    <img
                      src={form.coverImageUrl.trim()}
                      alt={form.title || 'Blog cover preview'}
                      referrerPolicy="no-referrer"
                      onError={() => setCoverImageError(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-1.5 text-slate-400 px-4 text-center">
                      <ImageIcon className="w-5 h-5" />
                      <span className="text-[11px]">
                        {coverImageError
                          ? 'Could not load image preview — check URL'
                          : 'Optional 16:9 cover image preview'}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </section>
          </div>
        </form>
      </div>
    );
  }

  // Posts List View
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight text-balance">
            Blog Posts Management
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Publish, edit, or delete articles across all active languages. Published posts appear immediately on <code className="font-mono text-slate-800">/blog</code> and <code className="font-mono text-slate-800">sitemap.xml</code>.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateEditor}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#1877F2] hover:bg-[#166fe5] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>New Blog Post</span>
        </button>
      </div>

      {statusMessage && (
        <div className="flex items-center gap-2 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-3">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="flex items-center gap-2 text-xs font-medium text-rose-800 bg-rose-50 border border-rose-200 rounded-lg px-4 py-3">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Filter & Search Bar */}
      <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by title, slug, or description..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#1877F2]"
            />
          </div>

          <select
            value={langFilter}
            onChange={(e) => setLangFilter(e.target.value)}
            aria-label="Filter by language"
            className="px-3 py-2 text-xs font-semibold text-slate-700 border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#1877F2]"
          >
            <option value="all">All Languages</option>
            {languages.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.nativeName} ({lang.code})
              </option>
            ))}
          </select>

          <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg self-start">
            {(['all', 'published', 'draft'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors capitalize cursor-pointer whitespace-nowrap ${
                  statusFilter === st
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-1.5 flex-wrap pt-1">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              categoryFilter === 'all'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
            }`}
          >
            All Categories
          </button>
          {allCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                categoryFilter.toLowerCase() === cat.toLowerCase()
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      {/* Blog Posts Directory Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <h2 className="text-base font-bold text-slate-900">Articles</h2>
          <span className="text-xs text-slate-500 font-mono tabular-nums">
            {filteredPosts.length} shown · {posts.filter((p) => p.isPublished).length} published / {posts.length} total
          </span>
        </div>

        {filteredPosts.length === 0 ? (
          <div className="px-6 py-14 text-center space-y-3">
            <p className="text-sm font-semibold text-slate-900">No blog posts match your filters</p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Publish SEO tutorials, downloader guides, and platform updates directly from this panel without touching code.
            </p>
            <button
              type="button"
              onClick={openCreateEditor}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#1877F2] hover:bg-[#166fe5] rounded-lg transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Write First Blog Post</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/60 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-6">Article</th>
                  <th className="py-3 px-4">Category & Language</th>
                  <th className="py-3 px-4">Updated</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filteredPosts.map((post) => {
                  const liveHref = getPublicPostHref(post.languageCode, post.slug);
                  const langInfo = languages.find((l) => l.code === post.languageCode);
                  const isConfirmingDelete = confirmDeleteId === post.id;

                  return (
                    <tr key={post.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-4 px-6 max-w-md">
                        <div className="space-y-1">
                          <p className="font-semibold text-slate-900 leading-snug line-clamp-1">
                            {post.title}
                          </p>
                          <div className="flex items-center gap-2 text-xs text-slate-500">
                            <Link
                              href={liveHref}
                              target="_blank"
                              className="inline-flex items-center gap-1 font-mono text-[#1877F2] hover:underline truncate max-w-[260px]"
                            >
                              <span className="truncate">{liveHref}</span>
                              <ExternalLink className="w-3 h-3 shrink-0" />
                            </Link>
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2 text-xs text-slate-600">
                          <span className="font-semibold text-slate-800">{post.category}</span>
                          <span aria-hidden="true" className="text-slate-300">
                            ·
                          </span>
                          <span className="font-mono">
                            {langInfo ? `${langInfo.nativeName} (${post.languageCode})` : post.languageCode}
                          </span>
                        </div>
                      </td>

                      <td className="py-4 px-4 text-xs text-slate-500 font-mono tabular-nums whitespace-nowrap">
                        {formatDateShort(post.updatedAt)}
                      </td>

                      <td className="py-4 px-4 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleTogglePublished(post)}
                          className={`inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer ${
                            post.isPublished ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {post.isPublished ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Published</span>
                            </>
                          ) : (
                            <>
                              <PauseCircle className="w-3.5 h-3.5" />
                              <span>Draft</span>
                            </>
                          )}
                        </button>
                      </td>

                      <td className="py-4 px-6 text-right whitespace-nowrap">
                        {isConfirmingDelete ? (
                          <div className="inline-flex items-center gap-2">
                            <span className="text-xs text-rose-700 font-medium">Delete?</span>
                            <button
                              type="button"
                              disabled={deletingId === post.id}
                              onClick={() => handleDelete(post)}
                              className="px-2.5 py-1 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-md cursor-pointer disabled:opacity-60"
                            >
                              {deletingId === post.id ? 'Deleting...' : 'Confirm'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2.5 py-1 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditEditor(post)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(post.id)}
                              className="p-1.5 text-slate-400 hover:text-rose-700 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
                              title="Delete post"
                              aria-label={`Delete ${post.title}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

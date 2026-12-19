'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { RichTextEditor } from '@/components/RichTextEditor';
import { AdminPaginationBar } from '@/components/AdminPaginationBar';
import { AdminSubHeader } from '@/components/AdminSubHeader';

interface AdminArticleRecord {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  summary: string;
  content: string;
  coverImageUrl: string;
  categoryId: string;
  brandId: string;
  authorId: string;
  isFeatured: boolean;
  isPublished: boolean;
  publishedAt: string | null;
  createdAt: string;
}

const INPUT_CLASS =
  'mt-1 w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2 text-sm font-medium text-[#0F172A] placeholder:text-slate-400 dark:border-white/15 dark:bg-[#090D16] dark:text-[#F8FAFC] dark:placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20';

async function uploadArticleImage(file: File): Promise<string | null> {
  const body = new FormData();
  body.append('file', file);
  body.append('folder', 'articles');
  const res = await fetch('/api/admin/upload', { method: 'POST', body });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.url) {
    window.alert(data?.error || 'Failed to upload image');
    return null;
  }
  return String(data.url);
}

const EMPTY_FORM = {
  title: '',
  slug: '',
  excerpt: '',
  summary: '',
  content: '',
  coverImageUrl: '',
  categoryId: '',
  brandId: '',
  authorId: '',
  isFeatured: false,
  isPublished: true,
};

export default function AdminArticlesPage() {
  const params = useParams();
  const locale = typeof params?.locale === 'string' ? params.locale : 'en';

  const [unlocked, setUnlocked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);
  const [articles, setArticles] = useState<AdminArticleRecord[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formState, setFormState] = useState({ ...EMPTY_FORM });
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const resetForm = () => {
    setEditingId(null);
    setFormState({ ...EMPTY_FORM });
  };

  const loadArticles = useCallback(async () => {
    setLoading(true);
    setStatusMsg(null);
    setIsError(false);
    try {
      const res = await fetch('/api/admin/articles', {
        credentials: 'same-origin',
        cache: 'no-store',
      });
      const data = await res.json();
      if (!res.ok) {
        setIsError(true);
        setStatusMsg(data.error || 'Admin session expired. Sign in on the Admin Hub.');
        setUnlocked(false);
        return;
      }
      setArticles(Array.isArray(data.articles) ? data.articles : []);
      setUnlocked(true);
    } catch {
      setIsError(true);
      setStatusMsg('Failed to connect to Articles Admin API.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetch('/api/admin/auth/session', { credentials: 'same-origin', cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.authenticated) {
          setUnlocked(true);
          void loadArticles();
        }
      })
      .catch(() => {});
  }, [loadArticles]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setStatusMsg(null);
    setIsError(false);
    try {
      const res = await fetch('/api/admin/articles', {
        method: editingId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(editingId ? { id: editingId } : {}),
          data: formState,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setIsError(true);
        setStatusMsg(data.error || 'Failed to save article.');
        return;
      }
      setArticles(Array.isArray(data.articles) ? data.articles : []);
      setStatusMsg(editingId ? 'Article updated!' : 'Article published!');
      resetForm();
    } catch {
      setIsError(true);
      setStatusMsg('Network error saving article.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string, title: string) => {
    if (!window.confirm(`Delete "${title}" permanently?`)) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/articles?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
        credentials: 'same-origin',
        cache: 'no-store',
      });
      const data = await res.json();
      if (res.ok) {
        setArticles(Array.isArray(data.articles) ? data.articles : []);
        if (editingId === id) resetForm();
        setStatusMsg(`Deleted "${title}".`);
        setIsError(false);
      }
    } finally {
      setLoading(false);
    }
  };

  const q = searchQuery.trim().toLowerCase();
  const filtered = q
    ? articles.filter((a) =>
        [a.title, a.slug, a.excerpt, a.summary, a.categoryId]
          .filter(Boolean)
          .some((v) => v.toLowerCase().includes(q))
      )
    : articles;

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <AdminSubHeader locale={locale} currentSection="articles" publicHref={`/${locale}/articles`} />

      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 text-[#0F172A] shadow-xs dark:border-white/10 dark:bg-[#111827] dark:text-[#F8FAFC]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-extrabold">Articles &amp; Editorial CMS</h1>
            <p className="mt-0.5 text-xs text-[#475569] dark:text-[#94A3B8]">
              Create, edit, and publish guides and travel articles in public.articles.
            </p>
          </div>
          <Link
            href={`/${locale}/articles`}
            target="_blank"
            className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-xs font-bold hover:bg-slate-100 dark:border-white/15 dark:bg-[#090D16] dark:hover:bg-[#1E293B]"
          >
            View Live Articles &rarr;
          </Link>
        </div>

        {!unlocked ? (
          <div className="mt-5 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 text-center dark:border-white/10 dark:bg-[#090D16]">
            <h2 className="text-base font-extrabold">Articles CMS Requires Admin Session</h2>
            <p className="mt-1.5 text-xs text-[#475569] dark:text-[#94A3B8]">
              Sign in on the main Admin Hub to manage articles.
            </p>
            <div className="mt-4 flex justify-center gap-3">
              <Link
                href={`/${locale}/admin`}
                className="rounded-xl bg-[#0F172A] px-4 py-2 text-xs font-bold text-white dark:bg-[#3B82F6]"
              >
                Go to Admin Sign-In
              </Link>
              <button
                type="button"
                disabled={loading}
                onClick={() => void loadArticles()}
                className="rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-bold dark:border-white/15 dark:bg-[#111827]"
              >
                {loading ? 'Checking...' : 'Retry Session Check'}
              </button>
            </div>
          </div>
        ) : (
          <>
            <form
              onSubmit={handleSave}
              className="mt-5 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 dark:border-white/10 dark:bg-[#090D16]"
            >
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-extrabold">
                  {editingId ? 'Edit Article' : 'Publish New Article'}
                </h2>
                {editingId && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="text-xs font-bold text-orange-600 hover:underline"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">
                    Article Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={formState.title}
                    onChange={(e) => setFormState((p) => ({ ...p, title: e.target.value }))}
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">
                    URL Slug (auto-generated if blank)
                  </label>
                  <input
                    type="text"
                    placeholder="best-lounge-credit-cards-india"
                    value={formState.slug}
                    onChange={(e) => setFormState((p) => ({ ...p, slug: e.target.value }))}
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">
                    Excerpt
                  </label>
                  <input
                    type="text"
                    value={formState.excerpt}
                    onChange={(e) => setFormState((p) => ({ ...p, excerpt: e.target.value }))}
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">
                    Summary
                  </label>
                  <input
                    type="text"
                    value={formState.summary}
                    onChange={(e) => setFormState((p) => ({ ...p, summary: e.target.value }))}
                    className={INPUT_CLASS}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">
                    Article Content *
                  </label>
                  <RichTextEditor
                    value={formState.content}
                    onChange={(html) => setFormState((p) => ({ ...p, content: html }))}
                    onUploadFile={uploadArticleImage}
                    placeholder="Write and format your article..."
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">
                    Cover Image URL
                  </label>
                  <div className="mt-1 flex items-center gap-2">
                    <input
                      type="url"
                      value={formState.coverImageUrl}
                      onChange={(e) =>
                        setFormState((p) => ({ ...p, coverImageUrl: e.target.value }))
                      }
                      className={INPUT_CLASS.replace('mt-1 ', '')}
                    />
                    <label className="cursor-pointer whitespace-nowrap rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-500/30 dark:bg-indigo-950/50 dark:text-indigo-300">
                      Upload
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          e.target.value = '';
                          if (!f) return;
                          const uploaded = await uploadArticleImage(f);
                          if (uploaded) {
                            setFormState((p) => ({ ...p, coverImageUrl: uploaded }));
                          }
                        }}
                      />
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">
                    Category ID (UUID, optional)
                  </label>
                  <input
                    type="text"
                    placeholder="optional uuid"
                    value={formState.categoryId}
                    onChange={(e) => setFormState((p) => ({ ...p, categoryId: e.target.value }))}
                    className={INPUT_CLASS}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">
                      Brand ID (optional)
                    </label>
                    <input
                      type="text"
                      placeholder="optional uuid"
                      value={formState.brandId}
                      onChange={(e) => setFormState((p) => ({ ...p, brandId: e.target.value }))}
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334155] dark:text-slate-300">
                      Author ID (optional)
                    </label>
                    <input
                      type="text"
                      placeholder="optional uuid"
                      value={formState.authorId}
                      onChange={(e) => setFormState((p) => ({ ...p, authorId: e.target.value }))}
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-6 sm:col-span-2">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold">
                    <input
                      type="checkbox"
                      checked={formState.isPublished}
                      onChange={(e) =>
                        setFormState((p) => ({ ...p, isPublished: e.target.checked }))
                      }
                    />
                    Published (visible on /articles)
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold">
                    <input
                      type="checkbox"
                      checked={formState.isFeatured}
                      onChange={(e) =>
                        setFormState((p) => ({ ...p, isFeatured: e.target.checked }))
                      }
                    />
                    Featured Article
                  </label>
                </div>
              </div>

              <div className="mt-4 flex justify-end">
                <button
                  type="submit"
                  disabled={loading}
                  className="rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {loading ? 'Saving...' : editingId ? 'Save Changes' : 'Publish Article'}
                </button>
              </div>
            </form>

            {statusMsg && (
              <div
                className={`mt-4 rounded-xl border px-4 py-3 text-xs font-semibold ${
                  isError
                    ? 'border-rose-200 bg-rose-50 text-rose-800'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                }`}
              >
                {statusMsg}
              </div>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search articles..."
                className="w-full max-w-sm rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-medium dark:border-white/15 dark:bg-[#090D16]"
              />
              <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
                {filtered.length} article{filtered.length === 1 ? '' : 's'}
              </span>
            </div>

            <div className="mt-4 overflow-x-auto rounded-xl border border-[#E2E8F0] dark:border-white/10">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-bold uppercase text-[#475569] dark:border-white/10 dark:bg-[#090D16] dark:text-[#94A3B8]">
                    <th className="px-4 py-3">Title &amp; Slug</th>
                    <th className="px-4 py-3">Excerpt / Summary</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] dark:divide-white/10">
                  {paged.map((item) => (
                    <tr key={item.id} className="hover:bg-[#F8FAFC]/70 dark:hover:bg-[#1E293B]/50">
                      <td className="px-4 py-3">
                        <div className="font-bold">{item.title}</div>
                        <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                          /{item.slug}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-[#475569] dark:text-slate-300">
                        {item.excerpt || item.summary || '—'}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                            item.isPublished
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                              : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          {item.isPublished ? 'Published' : 'Draft'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(item.id);
                              setFormState({
                                title: item.title,
                                slug: item.slug,
                                excerpt: item.excerpt,
                                summary: item.summary,
                                content: item.content,
                                coverImageUrl: item.coverImageUrl,
                                categoryId: item.categoryId,
                                brandId: item.brandId,
                                authorId: item.authorId,
                                isFeatured: item.isFeatured,
                                isPublished: item.isPublished,
                              });
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px] font-bold text-[#1D4ED8] hover:bg-blue-50 dark:border-white/15 dark:bg-[#111827] dark:text-[#60A5FA]"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(item.id, item.title)}
                            className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-950/50 dark:text-rose-300"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <AdminPaginationBar
              totalItems={filtered.length}
              page={safePage}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              onPageSizeChange={setPageSize}
            />
          </>
        )}
      </div>
    </main>
  );
}
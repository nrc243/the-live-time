'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, ExternalLink, Plus, RefreshCw, Trash2 } from 'lucide-react';

interface XPostRecord {
  id: string;
  handle: string;
  tag: string;
  time_label: string;
  post_text: string;
  post_url: string;
  is_active: boolean;
  sort_order: number;
}

export default function AdminXPostsPage() {
  const params = useParams();
  const locale = typeof params?.locale === 'string' ? params.locale : 'en';

  const [posts, setPosts] = useState<XPostRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [handle, setHandle] = useState('@the_live_time');
  const [tag, setTag] = useState('CREDIT CARDS');
  const [timeLabel, setTimeLabel] = useState('Highlighted');
  const [postUrl, setPostUrl] = useState('https://x.com/the_live_time');
  const [postText, setPostText] = useState('');
  const [sortOrder, setSortOrder] = useState(0);
  const [isActive, setIsActive] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);

  const loadPosts = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/x-posts', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok && Array.isArray(data.posts)) {
        setPosts(data.posts);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
        window.setTimeout(() => {
      void loadPosts();
    }, 0);
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setHandle('@the_live_time');
    setTag('CREDIT CARDS');
    setTimeLabel('Highlighted');
    setPostUrl('https://x.com/the_live_time');
    setPostText('');
    setSortOrder(0);
    setIsActive(true);
  };

  const handleEdit = (item: XPostRecord) => {
    setEditingId(item.id);
    setHandle(item.handle || '@the_live_time');
    setTag(item.tag || 'HIGHLIGHT');
    setTimeLabel(item.time_label || 'Highlighted');
    setPostUrl(item.post_url || 'https://x.com/the_live_time');
    setPostText(item.post_text || '');
    setSortOrder(item.sort_order ?? 0);
    setIsActive(Boolean(item.is_active));
    setFeedback(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!postText.trim()) return;
    setSaving(true);
    setFeedback(null);
    setIsError(false);

    try {
      const res = await fetch('/api/admin/x-posts', {
        method: editingId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(editingId ? { id: editingId } : {}),
          handle: handle.trim() || '@the_live_time',
          tag: tag.trim().toUpperCase() || 'HIGHLIGHT',
          time_label: timeLabel.trim() || 'Highlighted',
          post_url: postUrl.trim() || 'https://x.com/the_live_time',
          post_text: postText.trim(),
          sort_order: Number(sortOrder) || 0,
          is_active: isActive,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setIsError(true);
        setFeedback(data.error || 'Could not save X post.');
      } else {
        setFeedback(editingId ? 'Highlighted X post updated.' : 'Highlighted X post added.');
        resetForm();
        await loadPosts();
      }
    } catch {
      setIsError(true);
      setFeedback('Network error while saving X post.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (item: XPostRecord) => {
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/x-posts', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: item.id, is_active: !item.is_active }),
      });
      if (res.ok) {
        await loadPosts();
      }
    } catch {
      // ignore
    }
  };

  const handleDelete = async (id: string) => {
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/x-posts?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setFeedback('X post removed.');
        if (editingId === id) resetForm();
        await loadPosts();
      }
    } catch {
      // ignore
    }
  };

  return (
    <main className="min-h-screen bg-[#F8FAFC] px-4 py-8 text-[#0F172A] dark:bg-[#090D16] dark:text-[#F8FAFC] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href={`/${locale}/admin`}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1D4ED8] hover:underline dark:text-[#60A5FA]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Admin Hub</span>
          </Link>

          <button
            type="button"
            onClick={() => void loadPosts()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-bold text-[#0F172A] dark:border-white/15 dark:bg-[#111827] dark:text-[#F8FAFC]"
          >
            <RefreshCw className={loading ? 'h-3.5 w-3.5 animate-spin' : 'h-3.5 w-3.5'} />
            <span>Refresh</span>
          </button>
        </div>

        <div className="rounded-3xl border border-[#E2E8F0] bg-white p-6 shadow-xs dark:border-white/10 dark:bg-[#111827]">
          <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">
            Highlighted X Posts (@the_live_time)
          </h1>
          <p className="mt-1 text-xs text-[#475569] dark:text-[#94A3B8] sm:text-sm">
            Choose which X posts appear in the landing page spotlight grid. Active posts ordered lowest first appear on the home page.
          </p>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <div>
                <label className="block text-xs font-bold">Handle</label>
                <input
                  type="text"
                  value={handle}
                  onChange={(e) => setHandle(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-semibold dark:border-white/15 dark:bg-[#090D16]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold">Topic Tag</label>
                <input
                  type="text"
                  value={tag}
                  onChange={(e) => setTag(e.target.value)}
                  placeholder="CREDIT CARDS / AVIATION"
                  className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-semibold dark:border-white/15 dark:bg-[#090D16]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold">Badge / Time</label>
                <input
                  type="text"
                  value={timeLabel}
                  onChange={(e) => setTimeLabel(e.target.value)}
                  placeholder="Pinned / 2h"
                  className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-semibold dark:border-white/15 dark:bg-[#090D16]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold">Sort Order</label>
                <input
                  type="number"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-semibold dark:border-white/15 dark:bg-[#090D16]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold">X Post URL</label>
              <input
                type="url"
                value={postUrl}
                onChange={(e) => setPostUrl(e.target.value)}
                placeholder="https://x.com/the_live_time/status/..."
                className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-medium dark:border-white/15 dark:bg-[#090D16]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold">Post Copy to Highlight</label>
              <textarea
                rows={3}
                required
                value={postText}
                onChange={(e) => setPostText(e.target.value)}
                placeholder="Paste or write the X post excerpt you want highlighted on the landing page..."
                className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs leading-relaxed dark:border-white/15 dark:bg-[#090D16] sm:text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-xs font-bold">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300"
                />
                <span>Show on Landing Page</span>
              </label>

              <div className="flex items-center gap-2">
                {editingId ? (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="rounded-xl border border-[#E2E8F0] px-4 py-2 text-xs font-bold dark:border-white/15"
                  >
                    Cancel Edit
                  </button>
                ) : null}
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#1D4ED8] px-4 py-2 text-xs font-bold text-white hover:bg-[#1E40AF] disabled:opacity-60 dark:bg-[#3B82F6]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{saving ? 'Saving...' : editingId ? 'Update Highlight' : 'Add Highlight'}</span>
                </button>
              </div>
            </div>

            {feedback ? (
              <p
                className={
                  isError
                    ? 'text-xs font-bold text-rose-600 dark:text-rose-400'
                    : 'text-xs font-bold text-emerald-700 dark:text-emerald-300'
                }
              >
                {feedback}
              </p>
            ) : null}
          </form>
        </div>

        <div className="space-y-3">
          {posts.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-2xs dark:border-white/10 dark:bg-[#111827] sm:flex-row sm:items-center"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                  <span className="rounded bg-blue-500/15 px-2 py-0.5 text-[#1D4ED8] dark:text-[#60A5FA]">
                    {item.tag}
                  </span>
                  <span className="text-[#475569] dark:text-[#94A3B8]">
                    {item.handle} &bull; Order #{item.sort_order} &bull; {item.time_label}
                  </span>
                  <span
                    className={
                      item.is_active
                        ? 'rounded bg-emerald-500/15 px-2 py-0.5 text-emerald-700 dark:text-emerald-300'
                        : 'rounded bg-slate-500/15 px-2 py-0.5 text-slate-600 dark:text-slate-400'
                    }
                  >
                    {item.is_active ? 'Active' : 'Hidden'}
                  </span>
                </div>
                <p className="text-xs leading-relaxed sm:text-sm">{item.post_text}</p>
                <a
                  href={item.post_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1D4ED8] hover:underline dark:text-[#60A5FA]"
                >
                  <span>{item.post_url}</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleEdit(item)}
                  className="rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-xs font-bold hover:bg-slate-100 dark:hover:bg-[#1E293B] dark:border-white/15 dark:hover:bg-slate-800"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => void handleToggleActive(item)}
                  className="rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-xs font-bold hover:bg-slate-100 dark:hover:bg-[#1E293B] dark:border-white/15 dark:hover:bg-slate-800"
                >
                  {item.is_active ? 'Hide' : 'Show'}
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(item.id)}
                  aria-label="Delete post"
                  className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-700 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-950/50 dark:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}


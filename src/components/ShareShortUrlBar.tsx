'use client';

import { useEffect, useState } from 'react';
import { Check, Copy, Link2, Share2 } from 'lucide-react';
import type { ShortEntityType } from '@/lib/short-urls';

interface ShareShortUrlBarProps {
  title: string;
  shortUrl: string;
  canonicalPath?: string;
  entityType?: ShortEntityType;
  slug?: string;
}

export function ShareShortUrlBar({
  title,
  shortUrl,
  canonicalPath,
  entityType,
  slug,
}: ShareShortUrlBarProps) {
  const [copiedShortIcon, setCopiedShortIcon] = useState(false);
  const [copiedUrlBtn, setCopiedUrlBtn] = useState(false);
  const [resolvedShortUrl, setResolvedShortUrl] = useState<string | null>(null);

  const initialShortUrl = shortUrl.startsWith('http')
    ? shortUrl
    : `https://${shortUrl}`;

  const isActualShortUrl = /\/(?:a|b|c|r)\d+$/i.test(initialShortUrl);

  useEffect(() => {
    if (isActualShortUrl || resolvedShortUrl || !entityType || !slug) {
      return;
    }

    let active = true;
    fetch(
      `/api/short-url?type=${encodeURIComponent(entityType)}&slug=${encodeURIComponent(slug)}`
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { shortUrl?: string | null } | null) => {
        if (active && data?.shortUrl) {
          setResolvedShortUrl(data.shortUrl);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [entityType, slug, isActualShortUrl, resolvedShortUrl]);

  const activeShortUrl =
    resolvedShortUrl ||
    (isActualShortUrl
      ? initialShortUrl
      : typeof window !== 'undefined' && canonicalPath
        ? `${window.location.origin}${canonicalPath}`
        : initialShortUrl);

  const resolveShortLinkIfNeeded = async (): Promise<string> => {
    if (resolvedShortUrl) return resolvedShortUrl;
    if (isActualShortUrl) return initialShortUrl;

    if (entityType && slug && typeof fetch !== 'undefined') {
      try {
        const res = await fetch(
          `/api/short-url?type=${encodeURIComponent(entityType)}&slug=${encodeURIComponent(slug)}`
        );
        if (res.ok) {
          const data = (await res.json()) as { shortUrl?: string | null };
          if (data.shortUrl) {
            setResolvedShortUrl(data.shortUrl);
            return data.shortUrl;
          }
        }
      } catch {
        // Fallback to activeShortUrl
      }
    }

    return activeShortUrl;
  };

  const writeClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Clipboard blocked fallback
    }
  };

  const handleCopyShortIcon = async () => {
    const urlToCopy = await resolveShortLinkIfNeeded();
    await writeClipboard(urlToCopy);
    setCopiedShortIcon(true);
    setTimeout(() => setCopiedShortIcon(false), 2000);
  };

  const handleCopyUrlButton = async () => {
    const urlToCopy = await resolveShortLinkIfNeeded();
    await writeClipboard(urlToCopy);
    setCopiedUrlBtn(true);
    setTimeout(() => setCopiedUrlBtn(false), 2000);
  };

  const handleNativeShare = async () => {
    const urlToShare = await resolveShortLinkIfNeeded();
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title,
          text: title,
          url: urlToShare,
        });
        return;
      } catch {
        // Cancelled
      }
    }
    await writeClipboard(urlToShare);
    setCopiedUrlBtn(true);
    setTimeout(() => setCopiedUrlBtn(false), 2000);
  };

  const encodedText = encodeURIComponent(`${title} — ${activeShortUrl}`);
  const encodedUrl = encodeURIComponent(activeShortUrl);
  const encodedTitle = encodeURIComponent(title);

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        onClick={handleCopyShortIcon}
        aria-label={`Copy short URL (${activeShortUrl})`}
        title={
          copiedShortIcon
            ? `Copied ${activeShortUrl}`
            : `Copy short URL (${activeShortUrl})`
        }
        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-orange-200 bg-orange-50 text-orange-700 transition hover:bg-orange-600 hover:text-white"
      >
        {copiedShortIcon ? (
          <Check className="h-3.5 w-3.5 text-emerald-600" />
        ) : (
          <Link2 className="h-3.5 w-3.5" />
        )}
      </button>

      <button
        type="button"
        onClick={handleCopyUrlButton}
        title={`Copy short URL (${activeShortUrl})`}
        className="inline-flex h-7 items-center gap-1.5 rounded-lg bg-slate-900 px-2.5 text-[11px] font-bold text-white transition hover:bg-orange-600"
      >
        {copiedUrlBtn ? (
          <>
            <Check className="h-3 w-3 text-emerald-400" />
            <span>Copied</span>
          </>
        ) : (
          <>
            <Copy className="h-3 w-3" />
            <span>Copy URL</span>
          </>
        )}
      </button>

      {/* X (Twitter) */}
      <a
        href={`https://twitter.com/intent/tweet?text=${encodedText}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Share on X"
        title="Share on X"
        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-800 transition hover:border-slate-900 hover:bg-slate-900 hover:text-white"
      >
        <svg viewBox="0 0 24 24" className="h-3 w-3 fill-current" aria-hidden="true">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      </a>

      {/* WhatsApp */}
      <a
        href={`https://wa.me/?text=${encodedText}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Share on WhatsApp"
        title="Share on WhatsApp"
        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 transition hover:bg-emerald-600 hover:text-white"
      >
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current" aria-hidden="true">
          <path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.5 0 .16 5.34.16 11.9c0 2.1.55 4.14 1.59 5.95L0 24l6.33-1.66a11.87 11.87 0 0 0 5.73 1.46h.01c6.56 0 11.9-5.34 11.9-11.9 0-3.18-1.24-6.17-3.45-8.42zM12.07 21.8h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.76.99 1-3.66-.24-.38a9.85 9.85 0 0 1-1.51-5.26c0-5.45 4.44-9.89 9.9-9.89 2.64 0 5.13 1.03 7 2.9a9.83 9.83 0 0 1 2.9 7c0 5.46-4.44 9.89-9.89 9.89zm5.43-7.41c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.07.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35z" />
        </svg>
      </a>

      {/* Telegram */}
      <a
        href={`https://t.me/share/url?url=${encodedUrl}&text=${encodedTitle}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Share on Telegram"
        title="Share on Telegram"
        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-sky-200 bg-sky-50 text-sky-700 transition hover:bg-sky-600 hover:text-white"
      >
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current" aria-hidden="true">
          <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
        </svg>
      </a>

      {/* LinkedIn */}
      <a
        href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Share on LinkedIn"
        title="Share on LinkedIn"
        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-blue-200 bg-blue-50 text-blue-700 transition hover:bg-blue-700 hover:text-white"
      >
        <svg viewBox="0 0 24 24" className="h-3 w-3 fill-current" aria-hidden="true">
          <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
        </svg>
      </a>

      {/* Facebook */}
      <a
        href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Share on Facebook"
        title="Share on Facebook"
        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-700 transition hover:bg-indigo-600 hover:text-white"
      >
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current" aria-hidden="true">
          <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c5.05-.5 9-4.76 9-9.95z" />
        </svg>
      </a>

      {/* Mobile Native Share */}
      <button
        type="button"
        onClick={handleNativeShare}
        aria-label="More share options"
        title="More share options"
        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-orange-200 bg-orange-50 text-orange-700 transition hover:bg-orange-600 hover:text-white sm:hidden"
      >
        <Share2 className="h-3 w-3" />
      </button>
    </div>
  );
}
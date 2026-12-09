'use client';

import { useState } from 'react';
import {
  Check,
  Copy,
  Link2,
  MessageCircle,
  Send,
  Share2,
} from 'lucide-react';

interface ShareShortUrlBarProps {
  title: string;
  shortUrl: string;
  canonicalPath?: string;
}

export function ShareShortUrlBar({
  title,
  shortUrl,
  canonicalPath,
}: ShareShortUrlBarProps) {
  const [copiedShort, setCopiedShort] = useState(false);
  const [copiedFull, setCopiedFull] = useState(false);

  const fullShortHref = shortUrl.startsWith('http')
    ? shortUrl
    : `https://${shortUrl}`;

  const fullCanonicalUrl =
    typeof window !== 'undefined' && canonicalPath
      ? `${window.location.origin}${canonicalPath}`
      : fullShortHref;

  const shareText = `${title} — ${fullShortHref}`;
  const encodedText = encodeURIComponent(shareText);
  const encodedUrl = encodeURIComponent(fullShortHref);

  const copyToClipboard = async (text: string, which: 'short' | 'full') => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback ignored if clipboard permissions are blocked
    }
    if (which === 'short') {
      setCopiedShort(true);
      setTimeout(() => setCopiedShort(false), 2000);
    } else {
      setCopiedFull(true);
      setTimeout(() => setCopiedFull(false), 2000);
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title,
          text: title,
          url: fullShortHref,
        });
      } catch {
        // User cancelled native share sheet
      }
    } else {
      copyToClipboard(fullShortHref, 'short');
    }
  };

  return (
    <div className="mt-4 flex flex-col gap-2.5 rounded-2xl border border-slate-200/90 bg-slate-50/75 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-mono text-xs font-bold text-slate-800">
          <Link2 className="h-3.5 w-3.5 text-orange-600" />
          <span>{shortUrl}</span>
        </span>

        <button
          type="button"
          onClick={() => copyToClipboard(fullShortHref, 'short')}
          className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-bold text-white transition hover:bg-orange-600"
        >
          {copiedShort ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-400" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>Copy Short Link</span>
            </>
          )}
        </button>

        {canonicalPath && (
          <button
            type="button"
            onClick={() => copyToClipboard(fullCanonicalUrl, 'full')}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
          >
            <span>{copiedFull ? 'Full URL Copied' : 'Copy Full URL'}</span>
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <a
          href={`https://twitter.com/intent/tweet?text=${encodedText}`}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-bold text-slate-800 transition hover:border-slate-300 hover:bg-slate-100"
        >
          X
        </a>
        <a
          href={`https://wa.me/?text=${encodedText}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-bold text-emerald-800 transition hover:bg-emerald-100"
        >
          <MessageCircle className="h-3 w-3" />
          <span>WhatsApp</span>
        </a>
        <a
          href={`https://t.me/share/url?url=${encodedUrl}&text=${encodeURIComponent(title)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 font-bold text-sky-800 transition hover:bg-sky-100"
        >
          <Send className="h-3 w-3" />
          <span>Telegram</span>
        </a>
        <a
          href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 font-bold text-blue-800 transition hover:bg-blue-100"
        >
          LinkedIn
        </a>
        <a
          href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-bold text-slate-700 transition hover:bg-slate-100"
        >
          Facebook
        </a>
        <button
          type="button"
          onClick={handleNativeShare}
          className="inline-flex items-center gap-1 rounded-lg border border-orange-200 bg-orange-50 px-2.5 py-1 font-bold text-orange-800 transition hover:bg-orange-100 sm:hidden"
        >
          <Share2 className="h-3 w-3" />
          <span>Share</span>
        </button>
      </div>
    </div>
  );
}
'use client';

import React, { useCallback, useSyncExternalStore } from 'react';

export type VoteEntityType =
  | 'article'
  | 'credit-card'
  | 'attraction'
  | 'banking'
  | 'aircraft'
  | 'airline'
  | 'lounge'
  | 'affiliate-pick'
  | 'hotel-loyalty'
  | 'airline-loyalty';

export type VoteChoice = 'like' | 'dislike' | null;

interface DetailVoteButtonsProps {
  entityType: VoteEntityType;
  slug: string;
  initialLikes?: number;
  initialDislikes?: number;
  compact?: boolean;
  onVoteChange?: (choice: VoteChoice, likes: number, dislikes: number) => void;
}

const VOTE_EVENT_NAME = 'tlt:vote-change';

function parseVote(raw: string | null): VoteChoice {
  return raw === 'like' || raw === 'dislike' ? raw : null;
}

function readVoteFromStorage(storageKey: string): VoteChoice {
  if (typeof window === 'undefined') return null;
  try {
    return parseVote(window.localStorage.getItem(storageKey));
  } catch {
    return null;
  }
}

function subscribeVoteStore(onStoreChange: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handleChange = () => onStoreChange();
  window.addEventListener('storage', handleChange);
  window.addEventListener(VOTE_EVENT_NAME, handleChange);
  return () => {
    window.removeEventListener('storage', handleChange);
    window.removeEventListener(VOTE_EVENT_NAME, handleChange);
  };
}

export function DetailVoteButtons({
  entityType,
  slug,
  initialLikes = 0,
  initialDislikes = 0,
  compact = false,
  onVoteChange,
}: DetailVoteButtonsProps) {
  const storageKey = 'tlt_vote_v1:' + entityType + ':' + slug;

  const getSnapshot = useCallback(() => readVoteFromStorage(storageKey), [storageKey]);
  const getServerSnapshot = useCallback((): VoteChoice => null, []);

  const userVote = useSyncExternalStore(subscribeVoteStore, getSnapshot, getServerSnapshot);

  const likesCount = Math.max(0, initialLikes + (userVote === 'like' ? 1 : 0));
  const dislikesCount = Math.max(0, initialDislikes + (userVote === 'dislike' ? 1 : 0));

  const applyVote = (nextChoice: Exclude<VoteChoice, null>) => {
    const resolvedChoice: VoteChoice = userVote === nextChoice ? null : nextChoice;

    try {
      if (resolvedChoice) {
        window.localStorage.setItem(storageKey, resolvedChoice);
      } else {
        window.localStorage.removeItem(storageKey);
      }
      window.dispatchEvent(new Event(VOTE_EVENT_NAME));
    } catch {
      // Ignore storage quota or private-mode errors
    }

    const nextLikes = Math.max(0, initialLikes + (resolvedChoice === 'like' ? 1 : 0));
    const nextDislikes = Math.max(0, initialDislikes + (resolvedChoice === 'dislike' ? 1 : 0));
    if (onVoteChange) {
      onVoteChange(resolvedChoice, nextLikes, nextDislikes);
    }
  };

  const buttonBase = compact
    ? 'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition'
    : 'inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-semibold transition';

  const likeActive =
    'border-indigo-600 bg-indigo-600 text-white dark:border-indigo-400 dark:bg-indigo-500 dark:text-slate-950';
  const likeIdle =
    'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/60 dark:border-white/10 dark:bg-slate-900/70 dark:text-slate-200 dark:hover:border-indigo-400/40 dark:hover:bg-indigo-950/40';

  const dislikeActive =
    'border-rose-600 bg-rose-600 text-white dark:border-rose-400 dark:bg-rose-500 dark:text-slate-950';
  const dislikeIdle =
    'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-white/10 dark:bg-slate-900/70 dark:text-slate-200 dark:hover:border-white/20 dark:hover:bg-slate-800/70';

  const likeClassName = [buttonBase, userVote === 'like' ? likeActive : likeIdle].join(' ');
  const dislikeClassName = [buttonBase, userVote === 'dislike' ? dislikeActive : dislikeIdle].join(' ');
  const groupLabel = 'Rate ' + entityType + ' ' + slug;

  return (
    <div
      className="inline-flex items-center gap-2"
      role="group"
      aria-label={groupLabel}
    >
      <button
        type="button"
        onClick={() => applyVote('like')}
        aria-pressed={userVote === 'like'}
        className={likeClassName}
      >
        <span>Like</span>
        <span className="tabular-nums opacity-90">{likesCount}</span>
      </button>

      <button
        type="button"
        onClick={() => applyVote('dislike')}
        aria-pressed={userVote === 'dislike'}
        className={dislikeClassName}
      >
        <span>Dislike</span>
        <span className="tabular-nums opacity-90">{dislikesCount}</span>
      </button>
    </div>
  );
}

export default DetailVoteButtons;
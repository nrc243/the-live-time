'use client';

import { useState } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';

const PROVIDERS = [
    { value: '', label: 'Auto (Round-Robin)' },
    { value: 'feedico', label: 'feedico' },
    { value: 'cuelinks_cat', label: 'cuelinks_cat' },
    { value: 'cuelinks_search', label: 'cuelinks_search' },
    { value: 'linkmydeals', label: 'linkmydeals' },
    { value: 'viator', label: 'viator' },
];

export function ManualDealsSyncCard() {
    const [provider, setProvider] = useState('');
    const [loading, setLoading] = useState(false);
    const [status, setStatus] = useState<{
        ok: boolean;
        message: string;
    } | null>(null);

    const handleSync = async () => {
        setLoading(true);
        setStatus(null);

        try {
            const res = await fetch('/api/admin/sync-deals', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ provider }),
            });

            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                setStatus({
                    ok: false,
                    message: data?.error || `Sync failed (HTTP ${res.status})`,
                });
            } else {
                setStatus({
                    ok: true,
                    message: `Sync completed for ${data.provider || 'round-robin'} (HTTP ${data.status}).`,
                });
            }
        } catch (err) {
            setStatus({
                ok: false,
                message: err instanceof Error ? err.message : 'Network error.',
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-2xs dark:border-white/10 dark:bg-[#111827]">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h3 className="text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                        Affiliate &amp; Deals Sync
                    </h3>
                    <p className="mt-0.5 text-xs text-[#475569] dark:text-[#94A3B8]">
                        Manually trigger a sync slice (replaces the removed 2-hour cron).
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <select
                        value={provider}
                        onChange={(e) => setProvider(e.target.value)}
                        disabled={loading}
                        aria-label="Select sync provider"
                        className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none dark:border-white/15 dark:bg-[#090D16] dark:text-[#F8FAFC]"
                    >
                        {PROVIDERS.map((p) => (
                            <option key={p.value || 'auto'} value={p.value}>
                                {p.label}
                            </option>
                        ))}
                    </select>

                    <button
                        type="button"
                        onClick={handleSync}
                        disabled={loading}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#1D4ED8] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#1E40AF] disabled:opacity-60 dark:bg-[#3B82F6] dark:hover:bg-[#2563EB]"
                    >
                        {loading ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                            <RefreshCw className="h-3.5 w-3.5" />
                        )}
                        <span>{loading ? 'Syncing...' : 'Sync Deals Now'}</span>
                    </button>
                </div>
            </div>

            {status && (
                <p
                    className={`mt-3 rounded-lg px-3 py-2 text-xs font-semibold ${status.ok
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                        }`}
                >
                    {status.message}
                </p>
            )}
        </div>
    );
}
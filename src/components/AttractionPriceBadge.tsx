'use client';

const USD_DIVISORS: Record<string, number> = {
  USD: 1,
  INR: 84,
  SGD: 1.34,
  AED: 3.67,
  EUR: 0.92,
  GBP: 0.79,
  THB: 35,
  JPY: 150,
  VND: 25400,
};

interface AttractionPriceBadgeProps {
  price: number | null;
  currency: string;
  showViatorCaption?: boolean;
  updatedAtLabel?: string | null;
}
function formatPrice(amount: number, currency = 'INR'): string {
  const code = (currency || 'INR').toUpperCase();
  try {
    return new Intl.NumberFormat(code === 'INR' ? 'en-IN' : 'en-US', {
      style: 'currency',
      currency: code,
      maximumFractionDigits: code === 'JPY' || code === 'VND' ? 0 : 2,
    }).format(amount);
  } catch {
    return `${code} ${amount.toLocaleString('en-IN')}`;
  }
}
export function AttractionPriceBadge({
  price,
  currency,
  showViatorCaption = false,
  updatedAtLabel = null,
}: AttractionPriceBadgeProps) {

  if (typeof price !== 'number' || Number.isNaN(price) || price <= 0) {
    return null;
  }

  const normalizedCurrency = (currency || 'INR').toUpperCase();
  const rawUsd =
    normalizedCurrency === 'USD'
      ? price
      : price / (USD_DIVISORS[normalizedCurrency] ?? 1);

  return (
    <div className="flex shrink-0 flex-col items-end gap-1">
      <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/80 px-3 py-2 text-right">
        <div className="text-base font-black text-slate-900 dark:text-[#F8FAFC] tabular-nums sm:text-lg">
          {formatPrice(price, normalizedCurrency)}
        </div>
        {Number.isFinite(rawUsd) && rawUsd > 0 && (
          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-300 tabular-nums">
            ${rawUsd.toFixed(2)} USD
          </div>
        )}
        {showViatorCaption && (
          <div className="mt-0.5 text-[10px] font-medium text-slate-500 dark:text-slate-300">
            Viator benchmark
          </div>
        )}
      </div>

      {updatedAtLabel && (
        <span
          suppressHydrationWarning
          className="text-[11px] font-medium text-slate-500 dark:text-slate-300"
        >
          Updated at: {updatedAtLabel}
        </span>
      )}
    </div>
  );
}
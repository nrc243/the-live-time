'use client';

export function PartnerLogo({
  slug,
  name,
  size = 'md',
}: {
  slug: string;
  name: string;
  size?: 'sm' | 'md';
}) {
  const key = `${slug}${name}`.toLowerCase();
  const dimensions = size === 'sm' ? 'h-5 w-5 rounded-md' : 'h-8 w-8 rounded-xl';

  // Klook — signature orange pinwheel mark
  if (key.includes('klook')) {
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center bg-[#FF5B00] text-white shadow-2xs ${dimensions}`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className="h-4/6 w-4/6" fill="currentColor">
          <path d="M12 2.5 14.4 8.6 20.8 7.2 16.5 12.2 20.8 17.2 14.4 15.8 12 21.5 9.6 15.8 3.2 17.2 7.5 12.2 3.2 7.2 9.6 8.6Z" />
          <circle cx="12" cy="12" r="2.6" fill="#FF5B00" />
        </svg>
      </span>
    );
  }

  // Tiqets — signature deep-violet ticket stub mark
  // KKday - signature turquoise-teal mark
  if (key.includes('kkday')) {
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center bg-[#00B5C8] font-black tracking-tighter text-white shadow-2xs ${
          size === 'sm' ? 'h-5 w-5 rounded-md text-[9px]' : 'h-8 w-8 rounded-xl text-xs'
        }`}
        aria-hidden="true"
      >
        KK
      </span>
    );
  }

  if (key.includes('tiqets')) {
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center bg-[#5B21B6] text-white shadow-2xs ${dimensions}`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className="h-4/6 w-4/6" fill="none" stroke="currentColor" strokeWidth="2.3">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M4 8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2a2 2 0 1 0 0 4v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2a2 2 0 1 0 0-4V8Z"
          />
          <path strokeLinecap="round" d="M9 10h6M12 10v5" />
        </svg>
      </span>
    );
  }

  // Viator — signature emerald-teal V ribbon mark
  if (key.includes('viator')) {
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center bg-[#00875A] text-white shadow-2xs ${dimensions}`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className="h-4/6 w-4/6" fill="none" stroke="currentColor" strokeWidth="2.8">
          <path strokeLinecap="round" strokeLinejoin="round" d="M5.5 6.5 12 18l6.5-11.5" />
          <circle cx="18.5" cy="6.5" r="1.5" fill="#FACC15" stroke="none" />
        </svg>
      </span>
    );
  }

  // GetYourGuide — coral-red GYG mark
  if (key.includes('getyourguide') || key.includes('gyg')) {
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center bg-[#FF5533] text-white shadow-2xs ${dimensions}`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className="h-4/6 w-4/6" fill="none" stroke="currentColor" strokeWidth="2.4">
          <circle cx="12" cy="11" r="6.5" />
          <path strokeLinecap="round" d="M12 11h4.5v4.5" />
        </svg>
      </span>
    );
  }

  // Headout — vibrant purple H mark
  if (key.includes('headout')) {
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center bg-[#7C3AED] text-white shadow-2xs ${dimensions}`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className="h-4/6 w-4/6" fill="none" stroke="currentColor" strokeWidth="2.8">
          <path strokeLinecap="round" d="M7 5.5v13M17 5.5v13M7 12h10" />
        </svg>
      </span>
    );
  }

  // MakeMyTrip — signature red & navy MMT badge
  if (key.includes('makemytrip') || key.includes('mmt')) {
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center bg-gradient-to-br from-[#E73C3E] to-[#1E3A8A] font-black tracking-tighter text-white shadow-2xs ${
          size === 'sm' ? 'h-5 w-5 rounded-md text-[9px]' : 'h-8 w-8 rounded-xl text-[11px]'
        }`}
        aria-hidden="true"
      >
        MMT
      </span>
    );
  }

  // EaseMyTrip — signature sky-blue EMT badge
  if (key.includes('easemytrip') || key.includes('emt')) {
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center bg-[#00A0E3] font-black tracking-tighter text-white shadow-2xs ${
          size === 'sm' ? 'h-5 w-5 rounded-md text-[9px]' : 'h-8 w-8 rounded-xl text-[11px]'
        }`}
        aria-hidden="true"
      >
        EMT
      </span>
    );
  }

  // Yatra — signature crimson Yatra mark
  if (key.includes('yatra')) {
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center bg-[#EA2330] text-white shadow-2xs ${dimensions}`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className="h-4/6 w-4/6" fill="none" stroke="currentColor" strokeWidth="2.8">
          <path strokeLinecap="round" strokeLinejoin="round" d="m6 6 6 6.5L18 6M12 12.5V19" />
        </svg>
      </span>
    );
  }

  // Fallback gradient monogram for any other affiliate partner
  const initials = name
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center bg-gradient-to-br from-slate-700 to-slate-900 font-extrabold text-white shadow-2xs ${
        size === 'sm' ? 'h-5 w-5 rounded-md text-[10px]' : 'h-8 w-8 rounded-xl text-xs'
      }`}
      aria-hidden="true"
    >
      {initials || 'GO'}
    </span>
  );
}
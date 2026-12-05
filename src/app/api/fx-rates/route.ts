import { NextResponse } from 'next/server';

const FALLBACK_RATES: Record<string, number> = {
  USD: 1,
  INR: 93.0,
  EUR: 0.94,
  GBP: 0.79,
  SGD: 1.35,
  AED: 3.67,
  JPY: 155,
  VND: 25450,
  THB: 34.5,
  MYR: 4.45,
};

export async function GET() {
  try {
    const res = await fetch('https://open.er-api.com/v6/latest/USD', {
      next: { revalidate: 43200 },
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.rates?.INR && data?.rates?.SGD) {
        return NextResponse.json({
          rates: { ...FALLBACK_RATES, ...data.rates },
        });
      }
    }
  } catch {
    // Use fallback rates if upstream FX endpoint is unreachable
  }

  return NextResponse.json({ rates: FALLBACK_RATES });
}
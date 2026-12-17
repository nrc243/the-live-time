'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';

export type SupportedCurrency =
  | 'INR'
  | 'USD'
  | 'EUR'
  | 'GBP'
  | 'SGD'
  | 'AED'
  | 'JPY'
  | 'VND';

export interface CountryOption {
  code: string;
  name: string;
  currency: SupportedCurrency;
  flag: string;
}

export const SUPPORTED_COUNTRIES: CountryOption[] = [
  { code: 'IN', name: 'India', currency: 'INR', flag: 'ðŸ‡®ðŸ‡³' },
  { code: 'US', name: 'United States', currency: 'USD', flag: 'ðŸ‡ºðŸ‡¸' },
  { code: 'AE', name: 'United Arab Emirates', currency: 'AED', flag: 'ðŸ‡¦ðŸ‡ª' },
  { code: 'SG', name: 'Singapore', currency: 'SGD', flag: 'ðŸ‡¸ðŸ‡¬' },
  { code: 'GB', name: 'United Kingdom', currency: 'GBP', flag: 'ðŸ‡¬ðŸ‡§' },
  { code: 'EU', name: 'Europe', currency: 'EUR', flag: 'ðŸ‡ªðŸ‡º' },
  { code: 'JP', name: 'Japan', currency: 'JPY', flag: 'ðŸ‡¯ðŸ‡µ' },
  { code: 'VN', name: 'Vietnam', currency: 'VND', flag: 'ðŸ‡»ðŸ‡³' },
];

export const CURRENCY_OPTIONS: Array<{
  code: SupportedCurrency;
  label: string;
  symbol: string;
}> = [
  { code: 'INR', label: 'INR (â‚¹)', symbol: 'â‚¹' },
  { code: 'USD', label: 'USD ($)', symbol: '$' },
  { code: 'EUR', label: 'EUR (â‚¬)', symbol: 'â‚¬' },
  { code: 'GBP', label: 'GBP (Â£)', symbol: 'Â£' },
  { code: 'SGD', label: 'SGD (S$)', symbol: 'S$' },
  { code: 'AED', label: 'AED', symbol: 'AED ' },
  { code: 'JPY', label: 'JPY (Â¥)', symbol: 'Â¥' },
  { code: 'VND', label: 'VND (â‚«)', symbol: 'â‚«' },
];

const USD_RATES: Record<string, number> = {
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

export interface ConvertedPriceResult {
  formatted: string;
  isConverted: boolean;
  amount: number;
  currency: SupportedCurrency;
}

export interface CurrencyContextValue {
  currency: SupportedCurrency;
  setCurrency: (next: SupportedCurrency) => void;
  country: CountryOption;
  setCountryCode: (countryCode: string) => void;
  formatPrice: (amount: number | string, fromCurrency?: string) => string;
  formatConvertedPrice: (
    amount: number | string,
    fromCurrency?: string
  ) => ConvertedPriceResult;
}

const CurrencyContext = createContext<CurrencyContextValue | null>(null);

function computeConversion(
  amount: number | string,
  fromCurrency: string,
  targetCurrency: SupportedCurrency,
  rates: Record<string, number>
): ConvertedPriceResult {
  const numericAmount =
    typeof amount === 'string' ? parseFloat(amount) : Number(amount);
  const safeAmount = Number.isFinite(numericAmount) ? numericAmount : 0;

  const source = fromCurrency.toUpperCase();
  const sourceRate = rates[source] ?? 1;
  const targetRate = rates[targetCurrency] ?? 93.0;

  const amountInUsd = safeAmount / sourceRate;
  const converted = amountInUsd * targetRate;

  const zeroDecimal =
    targetCurrency === 'INR' ||
    targetCurrency === 'JPY' ||
    targetCurrency === 'VND';
  const localeTag = targetCurrency === 'INR' ? 'en-IN' : 'en-US';
  const roundedValue = zeroDecimal ? Math.round(converted) : converted;

  const formatted = new Intl.NumberFormat(localeTag, {
    style: 'currency',
    currency: targetCurrency,
    minimumFractionDigits: zeroDecimal ? 0 : 2,
    maximumFractionDigits: zeroDecimal ? 0 : 2,
  }).format(roundedValue);

  return {
    formatted,
    isConverted: source !== targetCurrency,
    amount: roundedValue,
    currency: targetCurrency,
  };
}

export function CurrencyProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [currency, setCurrencyState] = useState<SupportedCurrency>('INR');
  const [countryCode, setCountryCodeState] = useState<string>('IN');
  const [rates, setRates] = useState<Record<string, number>>(USD_RATES);

  useEffect(() => {
    window.setTimeout(() => {
      try {
        const savedCurrency = window.localStorage.getItem(
          'tlt_currency'
        ) as SupportedCurrency | null;
        if (
          savedCurrency &&
          CURRENCY_OPTIONS.some((c) => c.code === savedCurrency)
        ) {
          setCurrencyState(savedCurrency);
        }
    
        const savedCountry = window.localStorage.getItem('tlt_country');
        if (
          savedCountry &&
          SUPPORTED_COUNTRIES.some((c) => c.code === savedCountry)
        ) {
          setCountryCodeState(savedCountry);
        }
      } catch {
        // ignore storage errors
      }
    }, 0);

    fetch('/api/fx-rates')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.rates) {
          setRates((prev) => ({ ...prev, ...data.rates }));
        }
      })
      .catch(() => {});
  }, []);

  const setCurrency = useCallback((next: SupportedCurrency) => {
    setCurrencyState(next);
    window.localStorage.setItem('tlt_currency', next);
    const matchingCountry = SUPPORTED_COUNTRIES.find((c) => c.currency === next);
    if (matchingCountry) {
      setCountryCodeState(matchingCountry.code);
      window.localStorage.setItem('tlt_country', matchingCountry.code);
    }
  }, []);

  const setCountryCode = useCallback((nextCode: string) => {
    const found = SUPPORTED_COUNTRIES.find(
      (c) => c.code.toUpperCase() === nextCode.toUpperCase()
    );
    if (!found) return;
    setCountryCodeState(found.code);
    window.localStorage.setItem('tlt_country', found.code);
    setCurrencyState(found.currency);
    window.localStorage.setItem('tlt_currency', found.currency);
  }, []);

  const formatConvertedPrice = useCallback(
    (amount: number | string, fromCurrency = 'USD'): ConvertedPriceResult =>
      computeConversion(amount, fromCurrency, currency, rates),
    [currency, rates]
  );

  const formatPrice = useCallback(
    (amount: number | string, fromCurrency = 'USD'): string =>
      computeConversion(amount, fromCurrency, currency, rates).formatted,
    [currency, rates]
  );

  const country =
    SUPPORTED_COUNTRIES.find((c) => c.code === countryCode) ??
    SUPPORTED_COUNTRIES[0];

  return (
    <CurrencyContext.Provider
      value={{
        currency,
        setCurrency,
        country,
        setCountryCode,
        formatPrice,
        formatConvertedPrice,
      }}
    >
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency(): CurrencyContextValue {
  const ctx = useContext(CurrencyContext);
  if (!ctx) {
    return {
      currency: 'INR',
      setCurrency: () => {},
      country: SUPPORTED_COUNTRIES[0],
      setCountryCode: () => {},
      formatPrice: (amount, fromCurrency = 'USD') =>
        computeConversion(amount, fromCurrency, 'INR', USD_RATES).formatted,
      formatConvertedPrice: (amount, fromCurrency = 'USD') =>
        computeConversion(amount, fromCurrency, 'INR', USD_RATES),
    };
  }
  return ctx;
}


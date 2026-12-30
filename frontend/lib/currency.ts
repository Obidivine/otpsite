export type Currency = 'NGN' | 'USD' | 'EUR';

export function getCurrencySymbol(currency?: string): string {
  switch ((currency || 'NGN').toUpperCase()) {
    case 'USD': return '$';
    case 'EUR': return '€';
    default: return '₦';
  }
}

export function formatMoney(amountCents: number, currency?: string): string {
  const symbol = getCurrencySymbol(currency);
  const value = (amountCents / 100).toLocaleString(
    currency === 'NGN' ? 'en-NG' : 'en-US',
    { minimumFractionDigits: 2, maximumFractionDigits: 2 }
  );
  return `${symbol}${value}`;
}
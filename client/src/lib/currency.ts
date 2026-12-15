export type CurrencyCode = "TND" | "USD" | "EUR" | string;

export function getCurrencySymbol(currency: CurrencyCode): string {
  switch (currency) {
    case "USD":
      return "$";
    case "EUR":
      return "€";
    default:
      return "TND";
  }
}

export function convertPrice(
  amountInTnd: number,
  currency: CurrencyCode,
  exchangeRates: Record<string, number>
): string {
  const rate = exchangeRates[currency] || 1;
  return (amountInTnd * rate).toFixed(2);
}

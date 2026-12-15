"use client";

import { createContext, useState, useEffect } from "react";

export const CurrencyContext = createContext({
  currency: "TND",
  setCurrency: (_currency: string) => {},
  exchangeRates: { TND: 1, USD: 0, EUR: 0 } as Record<string, number>,
});

export const CurrencyProvider = ({ children }: { children: React.ReactNode }) => {
  const [currency, setCurrency] = useState("TND");
  const [exchangeRates, setExchangeRates] = useState<Record<string, number>>({
    TND: 1,
    USD: 0,
    EUR: 0,
  });

  useEffect(() => {
    const fetchExchangeRates = async () => {
      try {
        const response = await fetch(
          "https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/tnd.json"
        );
        if (!response.ok) {
          throw new Error(`HTTP error! Status: ${response.status}`);
        }
        const data = await response.json();
        setExchangeRates({
          TND: 1,
          USD: data.tnd.usd,
          EUR: data.tnd.eur,
        });
      } catch (error) {
        console.error("Error fetching exchange rates:", error);
      }
    };
    fetchExchangeRates();
  }, []);

  return (
    <CurrencyContext.Provider value={{ currency, setCurrency, exchangeRates }}>
      {children}
    </CurrencyContext.Provider>
  );
};

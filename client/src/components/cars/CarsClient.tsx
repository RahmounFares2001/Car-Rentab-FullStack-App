"use client";

import { useState, useMemo, useContext } from "react";
import { Search, Filter, ArrowUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Car } from "@/types";
import { useGetCars } from "@/hooks/apiCalls/useCar";
import { useTranslation } from "react-i18next";
import { CurrencyContext } from "@/components/currency/CurrencyContext";
import { getCurrencySymbol } from "@/lib/currency";
import CarCard from "@/components/cars/CarCard";

export default function CarsClient() {
  const { t } = useTranslation();
  const { currency, exchangeRates } = useContext(CurrencyContext);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedType, setSelectedType] = useState("all");
  const [priceRange, setPriceRange] = useState("all");
  const [sortBy, setSortBy] = useState("name");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageInput, setPageInput] = useState("");

  const { cars, total, loading, error } = useGetCars({
    type: selectedType === "all" ? undefined : selectedType,
    search: searchTerm || undefined,
    page: currentPage,
    limit: 16,
  });

  const priceRangesInCurrency = useMemo(() => {
    const rate = exchangeRates[currency] || 1;
    return {
      "0-100": { min: 0, max: 100 * rate },
      "101-200": { min: 101 * rate, max: 200 * rate },
      "201-300": { min: 201 * rate, max: 300 * rate },
      "300+": { min: 300 * rate },
    } as Record<string, { min?: number; max?: number }>;
  }, [currency, exchangeRates]);

  const filteredAndSortedCars = useMemo(() => {
    const rate = exchangeRates[currency] || 1;
    const filtered = cars.filter((car: Car) => {
      if (priceRange === "all") return true;
      const price = car.pricePerDay * rate;
      const range = priceRangesInCurrency[priceRange];
      if (!range) return true;
      if (range.min !== undefined && range.max !== undefined) {
        return price >= range.min && price <= range.max;
      }
      if (range.min !== undefined) return price > range.min;
      return true;
    });

    return [...filtered].sort((a: Car, b: Car) => {
      switch (sortBy) {
        case "name":
          return `${a.brand} ${a.model}`.localeCompare(`${b.brand} ${b.model}`);
        case "price-asc":
          return a.pricePerDay - b.pricePerDay;
        case "price-desc":
          return b.pricePerDay - a.pricePerDay;
        default:
          return 0;
      }
    });
  }, [cars, priceRange, sortBy, currency, exchangeRates, priceRangesInCurrency]);

  const totalPages = Math.max(1, Math.ceil(total / 16));
  const rate = exchangeRates[currency] || 1;
  const symbol = getCurrencySymbol(currency);

  const handlePageSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(pageInput, 10);
    if (!isNaN(parsed) && parsed >= 1 && parsed <= totalPages) {
      setCurrentPage(parsed);
      setPageInput("");
    }
  };

  return (
    <div className="min-h-screen pt-28 pb-16 bg-gray-50">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h1 className="text-3xl md:text-5xl font-bold text-slate-900 mb-4">{t("our_fleet")}</h1>
          <p className="text-lg text-slate-600">{t("fleet_desc")}</p>
        </div>

        <div className="bg-white rounded-xl shadow-md p-6 mb-10">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <Input
                placeholder={t("search_placeholder") || "Rechercher une voiture..."}
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                className="pl-9"
              />
            </div>

            <Select
              value={selectedType}
              onValueChange={(val) => {
                setSelectedType(val);
                setCurrentPage(1);
              }}
            >
              <SelectTrigger>
                <Filter className="h-4 w-4 mr-2 text-slate-500" />
                <SelectValue placeholder={t("type") || "Type"} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("all_types") || "Tous les types"}</SelectItem>
                <SelectItem value="economique">{t("economical")}</SelectItem>
                <SelectItem value="SUV">SUV</SelectItem>
                <SelectItem value="luxe">{t("luxury")}</SelectItem>
              </SelectContent>
            </Select>

            <Select value={priceRange} onValueChange={setPriceRange}>
              <SelectTrigger>
                <SelectValue placeholder={t("price_range") || "Prix"} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("all_prices") || "Tous les prix"}</SelectItem>
                <SelectItem value="0-100">0 - {(100 * rate).toFixed(0)} {symbol}</SelectItem>
                <SelectItem value="101-200">{(101 * rate).toFixed(0)} - {(200 * rate).toFixed(0)} {symbol}</SelectItem>
                <SelectItem value="201-300">{(201 * rate).toFixed(0)} - {(300 * rate).toFixed(0)} {symbol}</SelectItem>
                <SelectItem value="300+">&gt; {(300 * rate).toFixed(0)} {symbol}</SelectItem>
              </SelectContent>
            </Select>

            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger>
                <ArrowUpDown className="h-4 w-4 mr-2 text-slate-500" />
                <SelectValue placeholder={t("sort_by") || "Trier par"} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="name">{t("sort_name") || "Nom (A-Z)"}</SelectItem>
                <SelectItem value="price-asc">{t("price_asc") || "Prix croissant"}</SelectItem>
                <SelectItem value="price-desc">{t("price_desc") || "Prix décroissant"}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {loading && <p className="text-center text-slate-600 py-12">{t("loading")}</p>}
        {error && <p className="text-center text-red-600 py-12">{error}</p>}

        {!loading && !error && filteredAndSortedCars.length === 0 && (
          <div className="text-center py-12 text-slate-600">
            {t("no_cars_found") || "Aucune voiture trouvée."}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {filteredAndSortedCars.map((car: Car) => (
            <CarCard key={car._id} car={car} currency={currency} exchangeRates={exchangeRates} />
          ))}
        </div>

        {totalPages > 1 && (
          <div className="flex flex-wrap items-center justify-center gap-3 mt-12">
            <Button
              variant="outline"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            >
              {t("previous") || "Précédent"}
            </Button>
            <span className="text-sm text-slate-600">
              {currentPage} / {totalPages}
            </span>
            <Button
              variant="outline"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            >
              {t("next") || "Suivant"}
            </Button>
            <form onSubmit={handlePageSubmit} className="flex items-center gap-2 ml-2">
              <Input
                type="number"
                min={1}
                max={totalPages}
                value={pageInput}
                onChange={(e) => setPageInput(e.target.value)}
                placeholder="Page"
                className="w-20"
              />
              <Button type="submit" size="sm" variant="secondary">
                OK
              </Button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}

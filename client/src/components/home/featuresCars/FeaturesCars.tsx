"use client";

import React, { useContext } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Car } from "@/types";
import { useGetCars } from "@/hooks/apiCalls/useCar";
import { useTranslation } from "react-i18next";
import { CurrencyContext } from "@/components/currency/CurrencyContext";
import CarCard from "@/components/cars/CarCard";

export default function FeaturedCars() {
  const { t } = useTranslation();
  const { currency, exchangeRates } = useContext(CurrencyContext);

  const { cars, loading, error } = useGetCars({
    type: "luxe",
    limit: 4,
  });

  return (
    <section className="py-20 bg-gray-50">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold text-slate-900 mb-4">{t("our_fleet")}</h2>
          <p className="text-xl text-slate-600">{t("fleet_desc")}</p>
        </div>

        {loading && <p className="text-center text-slate-600">{t("loading")}</p>}
        {error && <p className="text-center text-red-600">{error}</p>}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-12">
          {cars.map((car: Car) => (
            <CarCard key={car._id} car={car} currency={currency} exchangeRates={exchangeRates} />
          ))}
        </div>

        <div className="text-center">
          <Button asChild size="lg" variant="outline" className="px-8 py-4 text-lg">
            <Link href="/cars">
              {t("see_all_cars")}
              <ArrowRight className="ml-2 h-5 w-5" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}

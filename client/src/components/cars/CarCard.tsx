"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Fuel, Users, Cog, Calendar } from "lucide-react";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Car } from "@/types";
import { PUBLIC_BASE } from "@/lib/api";
import { convertPrice, getCurrencySymbol } from "@/lib/currency";
import { useTranslation } from "react-i18next";

interface CarCardProps {
  car: Car;
  currency: string;
  exchangeRates: Record<string, number>;
}

export default function CarCard({ car, currency, exchangeRates }: CarCardProps) {
  const { t } = useTranslation();
  const [currentImage, setCurrentImage] = useState(0);
  const [isHovered, setIsHovered] = useState(false);

  const isAvailable =
    !car.matriculations ||
    car.matriculations.length === 0 ||
    !car.matriculations.every((m) => m.status === "maintenance");

  const getTypeColor = (type: string) => {
    switch (type) {
      case "luxe":
        return "bg-yellow-100 text-yellow-800";
      case "SUV":
      case "suv":
        return "bg-blue-100 text-blue-800";
      case "economique":
        return "bg-green-100 text-green-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const handleImageChange = (direction: "next" | "prev") => {
    const count = car.imageUrls?.length || 1;
    setCurrentImage((prev) => {
      if (direction === "next") return prev + 1 >= count ? 0 : prev + 1;
      return prev - 1 < 0 ? count - 1 : prev - 1;
    });
  };

  const activeImagePath = isHovered
    ? car.imageUrls?.[currentImage] || car.imageUrls?.[0] || ""
    : car.imageUrls?.[0] || "";

  return (
    <Card
      className="group hover:shadow-xl transition-all duration-300 hover:-translate-y-2 flex flex-col h-full"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="relative overflow-hidden">
        <img
          src={`${PUBLIC_BASE}${activeImagePath}`}
          alt={`${car.brand} ${car.model}`}
          className="w-full h-48 object-cover group-hover:scale-110 transition-transform duration-300"
        />

        {car.imageUrls && car.imageUrls.length > 1 && (
          <div className="absolute inset-0 flex items-center justify-between md:opacity-0 md:group-hover:opacity-100 transition-opacity duration-300">
            <Button
              variant="ghost"
              size="icon"
              className="bg-black/50 text-white hover:bg-black/70 ml-2 rounded-full"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                handleImageChange("prev");
              }}
            >
              <ChevronLeft className="h-5 w-5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="bg-black/50 text-white hover:bg-black/70 mr-2 rounded-full"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                handleImageChange("next");
              }}
            >
              <ChevronRight className="h-5 w-5" />
            </Button>
          </div>
        )}

        <Badge className={`absolute top-4 left-4 ${getTypeColor(car.type)}`}>
          {car.type === "economique"
            ? t("economical")
            : car.type === "luxe"
              ? t("luxury")
              : "SUV"}
        </Badge>

        {!isAvailable && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
            <Badge variant="destructive">{t("unavailable")}</Badge>
          </div>
        )}
      </div>

      <CardContent className="p-6 flex-grow">
        <h3 className="text-xl font-semibold text-slate-900 mb-2">
          {car.brand} {car.model}
        </h3>
        <div className="flex items-center justify-between mb-4">
          <div className="text-2xl font-bold text-green-700">
            {convertPrice(car.pricePerDay, currency, exchangeRates)} {getCurrencySymbol(currency)}
            <span className="text-sm font-normal text-slate-600">{t("per_day")}</span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 text-sm text-slate-600 mb-4">
          <div className="flex items-center">
            <Fuel className="h-4 w-4 mr-2" />
            {car.fuel}
          </div>
          <div className="flex items-center">
            <Users className="h-4 w-4 mr-2" />
            {car.seats} {t("places")}
          </div>
          <div className="flex items-center">
            <Cog className="h-4 w-4 mr-2" />
            {car.transmission}
          </div>
          <div className="flex items-center">
            <Calendar className="h-4 w-4 mr-2" />
            {car.year}
          </div>
        </div>
      </CardContent>

      <CardFooter className="p-6 pt-0 mt-auto">
        <Button asChild className="w-full bg-green-700 hover:bg-green-800" disabled={!isAvailable}>
          <Link href={`/reservation/${car._id}`}>
            {isAvailable ? t("book_now") : t("unavailable")}
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}

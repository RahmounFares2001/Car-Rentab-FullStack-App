import type { Metadata } from "next";
import CarsClient from "@/components/cars/CarsClient";

export const metadata: Metadata = {
  title: "Nos Voitures - Rent A Car Algérie",
  description:
    "Découvrez notre flotte de voitures à louer en Algérie : économiques, SUV et véhicules de luxe aux meilleurs tarifs.",
};

export default function CarsPage() {
  return <CarsClient />;
}

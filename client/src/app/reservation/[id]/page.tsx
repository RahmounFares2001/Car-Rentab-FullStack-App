import type { Metadata } from "next";
import ReservationClient from "@/components/booking/ReservationClient";

export const metadata: Metadata = {
  title: "Réservation - Rent A Car",
  description: "Réservez votre véhicule en ligne avec Rent A Car Algérie.",
};

export default function ReservationPage() {
  return <ReservationClient />;
}

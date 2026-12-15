import type { Metadata } from "next";
import ProlongationClient from "@/components/booking/ProlongationClient";

export const metadata: Metadata = {
  title: "Prolongation de location - Rent A Car",
  description: "Prolongez facilement votre location de voiture en cours avec Rent A Car.",
};

export default function ProlongationPage() {
  return <ProlongationClient />;
}

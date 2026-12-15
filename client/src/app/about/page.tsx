import type { Metadata } from "next";
import AboutClient from "@/components/about/AboutClient";

export const metadata: Metadata = {
  title: "À propos - Rent A Car Algérie",
  description:
    "Découvrez Rent A Car, votre agence de location de voitures en Algérie. Service fiable, voitures de qualité et satisfaction garantie.",
  keywords:
    "à propos Rent A Car, location voiture Algérie, agence location Alger, voitures à louer, service location Algérie",
};

export default function AboutPage() {
  return <AboutClient />;
}

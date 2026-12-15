import type { Metadata } from "next";
import Hero from "@/components/home/hero/Hero";
import Services from "@/components/home/servicesPremuim/Services";
import StateSection from "@/components/home/stateSection/StateSection";
import FeaturesCars from "@/components/home/featuresCars/FeaturesCars";
import Testimonials from "@/components/home/testimonials/Testimonials";
import CTASection from "@/components/home/CTA/CTASection";

export const metadata: Metadata = {
  title: "Location de voitures en Algérie - Rent A Car",
  description:
    "Louez une voiture en Algérie avec Rent A Car. Voitures fiables, prix compétitifs et service client exceptionnel pour vos déplacements.",
  keywords:
    "location voiture Algérie, Rent A Car, louer voiture Alger, location voiture pas cher, location véhicule Algérie",
};

export default function HomePage() {
  return (
    <div className="min-h-screen">
      <Hero />
      <Services />
      <StateSection />
      <FeaturesCars />
      <Testimonials />
      <CTASection />
    </div>
  );
}

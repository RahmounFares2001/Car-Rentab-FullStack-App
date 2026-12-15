import type { Metadata } from "next";
import ContactClient from "@/components/contact/ContactClient";

export const metadata: Metadata = {
  title: "Contactez-nous - Rent A Car Algérie | Service Client 24/7",
  description:
    "Besoin d'aide pour votre location de voiture en Algérie ? Contactez Rent A Car. Service client 24/7, support téléphonique, assistance complète.",
  keywords:
    "contact Rent A Car, téléphone location voiture Algérie, adresse agence Alger, service client location auto, assistance location voiture",
};

export default function ContactPage() {
  return <ContactClient />;
}

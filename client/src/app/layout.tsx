import type { Metadata } from "next";
import "./globals.css";
import ClientProviders from "@/components/providers/ClientProviders";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import WhatsAppButton from "@/components/WhatsAppButton";

export const metadata: Metadata = {
  title: "Rent A Car - Location de Voitures en Algérie",
  description:
    "Louez une voiture en Algérie avec Rent A Car. Plus de 150 véhicules, service 24/7, livraison gratuite. Louez en confiance, roulez en liberté !",
  keywords:
    "location voiture Algérie, Rent A Car, louer voiture Alger, location voiture pas cher, location véhicule Algérie",
  authors: [{ name: "Rent A Car" }],
  robots: "index, follow",
  openGraph: {
    type: "website",
    siteName: "Rent A Car",
    title: "Rent A Car - Location de Voitures en Algérie",
    description:
      "Louez une voiture en Algérie avec Rent A Car. Plus de 150 véhicules, service 24/7, livraison gratuite.",
    locale: "fr_DZ",
  },
  twitter: {
    card: "summary_large_image",
    title: "Rent A Car - Location de Voitures en Algérie",
    description:
      "Louez une voiture en Algérie avec Rent A Car. Plus de 150 véhicules, service 24/7, livraison gratuite.",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const schemaOrg = {
    "@context": "https://schema.org",
    "@type": "CarRental",
    name: "Rent A Car",
    description:
      "Louez une voiture en Algérie avec Rent A Car. Plus de 150 véhicules, service 24/7, livraison gratuite.",
    address: {
      "@type": "PostalAddress",
      addressCountry: "DZ",
      addressRegion: "Algérie",
    },
    contactPoint: {
      "@type": "ContactPoint",
      telephone: "+213000000000",
      contactType: "Service Client",
    },
  };

  return (
    <html lang="fr">
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaOrg) }}
        />
        <ClientProviders>
          <div className="min-h-screen flex flex-col">
            <Header />
            <main className="flex-1">{children}</main>
            <WhatsAppButton />
            <Footer />
          </div>
        </ClientProviders>
      </body>
    </html>
  );
}

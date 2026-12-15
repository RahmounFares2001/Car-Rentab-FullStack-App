"use client";

import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import React from "react";
import Link from "next/link";
import { useTranslation } from "react-i18next";

export default function CTASection() {
  const { t } = useTranslation();

  return (
    <section className="py-20 bg-gradient-to-r from-green-600 to-green-800 text-white">
      <div className="container mx-auto px-4 text-center">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-6">{t("ready_to_book")}</h2>
        <p className="text-md sm:text-lg md:text-xl mb-8 opacity-90">{t("book_promo")}</p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button asChild size="lg" variant="secondary" className="px-8 py-4 text-lg">
            <Link href="/cars">
              {t("book_now")}
              <ArrowRight className="ml-2 h-5 w-5" />
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            size="lg"
            className="border-white hover:bg-white text-black hover:text-blue-900 px-8 py-4 text-lg"
          >
            <Link href="/contact">{t("contact_us")}</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}

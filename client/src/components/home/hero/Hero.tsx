"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTranslation } from "react-i18next";

const HERO_IMAGES = [
  "/hero/img1.webp",
  "/hero/img2.webp",
  "/hero/img3.webp",
  "/hero/img4.webp",
  "/hero/img5.webp",
];

export default function Hero() {
  const { t } = useTranslation();
  const [currentImage, setCurrentImage] = useState(0);

  useEffect(() => {
    HERO_IMAGES.forEach((src) => {
      const img = new Image();
      img.src = src;
    });

    const interval = setInterval(() => {
      setCurrentImage((prev) => (prev + 1) % HERO_IMAGES.length);
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  return (
    <section className="relative h-screen flex items-center overflow-hidden justify-center bg-black">
      <div className="absolute inset-0 bg-black/40" />
      {HERO_IMAGES.map((image, index) => (
        <motion.div
          key={image}
          className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-30"
          style={{
            backgroundImage: `url(${image})`,
            zIndex: index === currentImage ? 1 : 0,
          }}
          initial={{ scale: 1, opacity: 0 }}
          animate={{
            scale: index === currentImage ? 1.03 : 1,
            opacity: index === currentImage ? 0.6 : 0,
          }}
          transition={{
            scale: { duration: 3, ease: "easeOut" },
            opacity: { duration: 0.8, ease: "easeInOut" },
          }}
        >
          <div className="w-full h-full" />
        </motion.div>
      ))}

      <div className="relative z-10 text-center text-white px-4 max-w-4xl mx-auto">
        <h1 className="text-5xl md:text-7xl font-bold mb-6 animate-fade-in">
          RENT A CAR
          <span className="block text-green-600">Algérie</span>
        </h1>
        <p className="text-xl md:text-2xl mb-8 animate-fade-in opacity-90">{t("slogan")}</p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center animate-fade-in">
          <Button asChild size="lg" className="bg-green-700 hover:bg-green-800 text-white px-8 py-4 text-lg">
            <Link href="/cars">
              {t("discover_cars")}
              <ArrowRight className="ml-2 h-5 w-5" />
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            size="lg"
            className="border-white text-gray-900 hover:bg-white hover:text-slate-900 px-8 py-4 text-lg"
          >
            <Link href="/cars">{t("book_now")}</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}

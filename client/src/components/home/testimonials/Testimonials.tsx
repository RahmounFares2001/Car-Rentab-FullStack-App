"use client";

import React from "react";
import { Star } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { useTranslation } from "react-i18next";

export default function Testimonials() {
  const { t } = useTranslation();
  const testimonials = [
    { name: "Ahmed Ben Ali", text: t("review1"), rating: 5 },
    { name: "Fatma Mejri", text: t("review2"), rating: 5 },
    { name: "Mohamed Trabelsi", text: t("review3"), rating: 5 },
  ];

  return (
    <section className="py-20 bg-white">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-slate-900 mb-4">
            {t("testimonials")}
          </h2>
          <p className="text-md sm:text-lg md:text-xl text-slate-600">{t("testimonials_desc")}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {testimonials.map((testimonial, index) => (
            <Card key={index} className="shadow-lg border-0">
              <CardContent className="p-8 text-center">
                <div className="flex justify-center mb-4">
                  {[...Array(testimonial.rating)].map((_, i) => (
                    <Star key={i} className="h-5 w-5 text-yellow-400 fill-current" />
                  ))}
                </div>
                <p className="text-slate-600 mb-6 italic">&ldquo;{testimonial.text}&rdquo;</p>
                <h4 className="font-semibold text-slate-900">{testimonial.name}</h4>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}

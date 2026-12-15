"use client";

import { Card, CardContent } from "@/components/ui/card";
import React from "react";
import { Shield, Clock, Truck, CreditCard, User, Headphones } from "lucide-react";
import { useTranslation } from "react-i18next";

export default function Services() {
  const { t } = useTranslation();
  const services = [
    { icon: Shield, title: t("security"), description: t("protection") },
    { icon: Clock, title: t("support"), description: t("support_desc") },
    { icon: Truck, title: t("delivery"), description: t("delivery_desc") },
    { icon: CreditCard, title: t("payment"), description: t("payment_desc") },
    { icon: User, title: t("driver"), description: t("driver_desc") },
    { icon: Headphones, title: t("advisor"), description: t("advisor_desc") },
  ];

  return (
    <section className="py-16 sm:py-20 bg-white">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-slate-900 mb-4">
            {t("premium_services")}
          </h2>
          <p className="text-md sm:text-lg md:text-xl text-slate-600">{t("premium_experience")}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 md:gap-8">
          {services.map((service, index) => (
            <Card
              key={index}
              className="group cursor-pointer hover:shadow-xl transition-all duration-300 hover:-translate-y-2 border-0 shadow-lg"
            >
              <CardContent className="p-6 sm:p-7 md:p-8 text-center">
                <div className="bg-blue-100 w-12 sm:w-16 h-12 sm:h-16 rounded-full flex items-center justify-center mx-auto mb-6 group-hover:bg-green-600 transition-colors duration-300">
                  <service.icon className="h-8 w-8 text-green-700 group-hover:text-white transition-colors duration-300" />
                </div>
                <h3 className="text-xl font-semibold text-slate-900 mb-2">{service.title}</h3>
                <p className="text-slate-600">{service.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}

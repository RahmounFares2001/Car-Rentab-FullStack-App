"use client";

import React from "react";
import { Clock, Users, Calendar, Car } from "lucide-react";
import { useTranslation } from "react-i18next";

export default function StateSection() {
  const { t } = useTranslation();
  const stats = [
    { icon: Car, number: "+150", label: t("cars_count_label") },
    { icon: Users, number: "+2000", label: t("clients_count_label") },
    { icon: Calendar, number: "13", label: t("years_experience_label") },
    { icon: Clock, number: "24/7", label: t("service_247_label") },
  ];

  return (
    <section className="py-20 bg-green-700 text-white">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {stats.map((stat, index) => (
            <div key={index} className="text-center">
              <div className="bg-green-900 w-16 h-16 cursor-pointer rounded-full flex items-center justify-center mx-auto mb-4">
                <stat.icon className="h-8 w-8 text-white" />
              </div>
              <div className="text-xl sm:text-2xl md:text-3xl font-bold mb-2">{stat.number}</div>
              <div className="text-sm sm:text-md md:text-lg text-slate-100">{stat.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

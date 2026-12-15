"use client";

import { Award, Users, Calendar, Shield, Headphones, CheckCircle, Star } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { useTranslation } from "react-i18next";

export default function AboutClient() {
  const { t } = useTranslation();

  const achievements = [
    { icon: Calendar, number: "13", label: t("years_experience_label"), description: t("years_experience_desc") },
    { icon: Users, number: "+2000", label: t("clients_count_label"), description: t("clients_satisfied_desc") },
    { icon: Award, number: "+150", label: t("cars_count_label"), description: t("vehicles_desc") },
    { icon: Star, number: "4.8/5", label: t("rating_label"), description: t("rating_desc") },
  ];

  const commitments = [
    { icon: Shield, title: t("maintained_vehicles"), description: t("maintained_vehicles_desc") },
    { icon: Users, title: t("experienced_team"), description: t("experienced_team_desc") },
    { icon: CheckCircle, title: t("quality_service"), description: t("quality_service_desc") },
    { icon: Headphones, title: t("support"), description: t("support_247_desc") },
  ];

  const timeline = [
    { year: "2012", title: t("history_2012"), description: t("history_2012_desc") },
    { year: "2014", title: t("history_2014"), description: t("history_2014_desc") },
    { year: "2016", title: t("history_2016"), description: t("history_2016_desc") },
    { year: "2020", title: t("history_2020"), description: t("history_2020_desc") },
    { year: "2024", title: t("history_2024"), description: t("history_2024_desc") },
  ];

  return (
    <div className="min-h-screen pt-24">
      <section className="py-20 bg-gradient-to-r from-green-700 via-green-800 to-green-900 text-white">
        <div className="container mx-auto px-4 text-center">
          <h1 className="text-xl sm:text-2xl md:text-5xl font-bold mb-3 sm:mb-6">
            Rent A Car
          </h1>
          <p className="text-xs sm:text-md md:text-xl mb-8 max-w-3xl mx-auto">{t("about_desc")}</p>
        </div>
      </section>

      <section className="py-20 bg-white">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {achievements.map((achievement, index) => (
              <Card key={index} className="cursor-pointer text-center hover:shadow-lg transition-shadow duration-300">
                <CardContent className="p-8">
                  <div className="bg-blue-100 w-12 sm:w-16 h-12 sm:h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                    <achievement.icon className="h-6 sm:h-8 w-6 sm:w-8 text-green-700" />
                  </div>
                  <div className="text-xl sm:text-2xl md:text-3xl font-bold text-slate-900 mb-2">
                    {achievement.number}
                  </div>
                  <div className="text-sm sm:text-md md:text-lg font-semibold text-slate-700 mb-2">
                    {achievement.label}
                  </div>
                  <p className="text-slate-600 text-sm">{achievement.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-slate-900 mb-6">
                {t("our_history")}
              </h2>
              <p className="text-sm sm:text-md md:text-xl text-slate-600">{t("history_desc")}</p>
            </div>
            <div className="space-y-12">
              {timeline.map((item, index) => (
                <div key={index} className="flex items-start space-x-6">
                  <div className="cursor-pointer bg-green-700 text-white px-4 py-2 rounded-lg font-bold min-w-[80px] text-center">
                    {item.year}
                  </div>
                  <div className="flex-1">
                    <h3 className="text-sm sm:text-md md:text-xl font-semibold text-slate-900 mb-2">
                      {item.title}
                    </h3>
                    <p className="text-xs sm:text-md md:text-lg text-slate-600">{item.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="py-20 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-slate-900 mb-6">
              {t("our_commitments")}
            </h2>
            <p className="text-sm sm:text-md md:text-xl text-slate-600">{t("commitments_desc")}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-6xl mx-auto">
            {commitments.map((commitment, index) => (
              <Card key={index} className="cursor-pointer group hover:shadow-xl transition-all duration-300 hover:-translate-y-2">
                <CardContent className="p-8">
                  <div className="bg-blue-100 w-16 h-16 rounded-full flex items-center justify-center mb-6 group-hover:bg-green-700 transition-colors duration-300">
                    <commitment.icon className="h-8 w-8 text-green-700 group-hover:text-white transition-colors duration-300" />
                  </div>
                  <h3 className="text-sm sm:text-md md:text-xl font-semibold text-slate-900 mb-4">
                    {commitment.title}
                  </h3>
                  <p className="text-xs sm:text-md md:text-lg text-slate-600 leading-relaxed">
                    {commitment.description}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 bg-gradient-to-r from-green-700 to-green-800 text-white">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto text-center">
            <h2 className="text-3xl md:text-4xl font-bold mb-12">{t("mission_title")}</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
              <div>
                <h3 className="text-2xl font-semibold mb-6">{t("mission_t")}</h3>
                <p className="text-xs sm:text-md md:text-lg leading-relaxed opacity-90">{t("mission_desc")}</p>
              </div>
              <div>
                <h3 className="text-2xl font-semibold mb-6">{t("vision_t")}</h3>
                <p className="text-xs sm:text-md md:text-lg leading-relaxed opacity-90">{t("vision_desc")}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-20 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-slate-900 mb-6">
              {t("values_title")}
            </h2>
            <p className="text-sm sm:text-md md:text-xl text-slate-600">{t("values_desc")}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            <div className="text-center">
              <div className="cursor-pointer bg-blue-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
                <Shield className="h-10 w-10 text-green-700" />
              </div>
              <h3 className="text-sm sm:text-md md:text-xl font-semibold text-slate-900 mb-4">{t("trust")}</h3>
              <p className="text-xs sm:text-md md:text-lg text-slate-600">{t("trust_desc")}</p>
            </div>
            <div className="text-center">
              <div className="cursor-pointer bg-blue-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
                <Award className="h-10 w-10 text-green-700" />
              </div>
              <h3 className="text-xl font-semibold text-slate-900 mb-4">{t("excellence")}</h3>
              <p className="text-xs sm:text-md md:text-lg text-slate-600">{t("excellence_desc")}</p>
            </div>
            <div className="text-center">
              <div className="cursor-pointer bg-blue-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
                <Users className="h-10 w-10 text-green-700" />
              </div>
              <h3 className="text-xl font-semibold text-slate-900 mb-4">{t("proximity")}</h3>
              <p className="text-xs sm:text-md md:text-lg text-slate-600">{t("proximity_desc")}</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

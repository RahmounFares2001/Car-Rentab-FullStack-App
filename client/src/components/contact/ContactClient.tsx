"use client";

import { useState } from "react";
import axios from "axios";
import { Phone, Mail, MapPin, Clock, MessageSquare, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { API_BASE } from "@/lib/api";

export default function ContactClient() {
  const { t } = useTranslation();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    subject: "",
    message: "",
  });

  const contactInfo = [
    {
      icon: Phone,
      title: t("phone"),
      details: ["+213000000000"],
      color: "bg-yellow-100 text-yellow-600",
    },
    {
      icon: MessageSquare,
      title: t("whatsapp"),
      details: ["+213000000000", t("available_247")],
      color: "bg-green-100 text-green-600",
    },
    {
      icon: Mail,
      title: t("email"),
      details: ["contact@rentacar.dz", "reservation@rentacar.dz"],
      color: "bg-purple-100 text-purple-600",
    },
    {
      icon: Clock,
      title: t("hours"),
      details: [t("hours_desc"), t("support_247_contact")],
      color: "bg-orange-100 text-orange-600",
    },
  ];

  const agencies = [
    {
      name: t("agency1_full"),
      address: t("address1").split("\n").join(", "),
      phone: "+213000000000",
      hours: t("agency1_hours"),
      mapLink: "https://www.google.com/maps/search/Alger+Centre,+Alg%C3%A9rie",
    },
    {
      name: t("agen2"),
      address: t("address2").split("\n").join(", "),
      phone: "+213000000000",
      hours: t("agency2_hours"),
      mapLink: "https://www.google.com/maps/search/Oran,+Alg%C3%A9rie",
    },
  ];

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.message) {
      toast.error(t("fill_required_fields"));
      return;
    }

    try {
      await axios.post(`${API_BASE}/api/contact`, {
        fullName: formData.name,
        email: formData.email,
        phone: formData.phone,
        subject: formData.subject,
        message: formData.message,
      });

      toast.success(t("message_sent_success"));
      setFormData({ name: "", email: "", phone: "", subject: "", message: "" });
    } catch {
      toast.error(t("message_sent_error") || "Erreur lors de l'envoi du message.");
    }
  };

  return (
    <div className="min-h-screen pt-24">
      <section className="py-20 bg-gradient-to-r from-green-700 via-green-800 to-green-900 text-white">
        <div className="container mx-auto px-4 text-center">
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-6">{t("contact_title")}</h1>
          <p className="text-xs sm:text-md md:text-xl mb-8 max-w-3xl mx-auto">{t("contact_desc")}</p>
        </div>
      </section>

      <section className="py-20 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
            {contactInfo.map((info, index) => (
              <Card key={index} className="text-center hover:shadow-lg transition-shadow duration-300">
                <CardContent className="p-6">
                  <div className={`w-12 sm:w-16 h-12 sm:h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${info.color}`}>
                    <info.icon className="h-6 sm:h-8 w-6 sm:w-8" />
                  </div>
                  <h3 className="text-sm md:text-lg font-semibold text-slate-900 mb-3">{info.title}</h3>
                  <div className="space-y-1">
                    {info.details.map((detail, idx) => (
                      <p key={idx} className="text-xs md:text-sm text-slate-600">
                        {detail}
                      </p>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Send className="h-5 w-5 text-green-700" />
                  <span className="text-lg sm:text-xl">{t("send_message")}</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="name">{t("full_name")}</Label>
                      <Input
                        id="name"
                        value={formData.name}
                        onChange={(e) => handleInputChange("name", e.target.value)}
                        placeholder={t("full_name")}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="email">{t("email")}</Label>
                      <Input
                        id="email"
                        type="email"
                        value={formData.email}
                        onChange={(e) => handleInputChange("email", e.target.value)}
                        placeholder="votre@email.com"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="phone">{t("phone")}</Label>
                      <Input
                        id="phone"
                        type="tel"
                        value={formData.phone}
                        onChange={(e) => handleInputChange("phone", e.target.value)}
                        placeholder="+213000000000"
                      />
                    </div>
                    <div>
                      <Label htmlFor="subject">{t("subject")}</Label>
                      <Input
                        id="subject"
                        value={formData.subject}
                        onChange={(e) => handleInputChange("subject", e.target.value)}
                        placeholder={t("subject_desc")}
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="message">{t("message")}</Label>
                    <Textarea
                      id="message"
                      value={formData.message}
                      onChange={(e) => handleInputChange("message", e.target.value)}
                      placeholder={t("message_desc")}
                      rows={6}
                      required
                    />
                  </div>

                  <Button type="submit" className="w-full bg-green-700 hover:bg-green-800">
                    <Send className="h-4 w-4 mr-2" />
                    {t("send_message_button")}
                  </Button>
                </form>
              </CardContent>
            </Card>

            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <MapPin className="h-5 w-5 text-green-700" />
                    <span>{t("agencies")}</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {agencies.map((agency, index) => (
                      <div key={index} className="border-l-4 border-green-700 pl-4">
                        <h4 className="font-semibold text-slate-900 mb-1">{agency.name}</h4>
                        <p className="text-slate-600 text-sm mb-1">
                          <a href={agency.mapLink} target="_blank" rel="noopener noreferrer" className="hover:text-gray-900">
                            {agency.address}
                          </a>
                        </p>
                        <p className="text-slate-500 text-sm mb-1">Tél: {agency.phone}</p>
                        <p className="text-slate-500 text-sm">{agency.hours}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-red-50 border-red-200">
                <CardContent className="p-6">
                  <h3 className="font-semibold text-red-900 mb-3 flex items-center">
                    <Phone className="h-5 w-5 mr-2" />
                    {t("emergency_247")}
                  </h3>
                  <p className="text-red-800 mb-2">{t("emergency_desc")}</p>
                  <p className="font-bold text-red-900 text-lg">+213000000000</p>
                  <p className="text-red-700 text-sm mt-2">{t("support_247_desc")}</p>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      <section className="py-20 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-slate-900 mb-6">{t("faq")}</h2>
            <p className="text-sm sm:text-lg md:text-xl text-slate-600">{t("faq_desc")}</p>
          </div>
          <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8">
            <Card>
              <CardContent className="p-6">
                <h3 className="font-semibold text-slate-900 mb-3">{t("faq_documents")}</h3>
                <p className="text-slate-600 text-sm">{t("faq_documents_desc")}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <h3 className="font-semibold text-slate-900 mb-3">{t("faq_delivery")}</h3>
                <p className="text-slate-600 text-sm">{t("faq_delivery_desc")}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <h3 className="font-semibold text-slate-900 mb-3">{t("faq_cancellation")}</h3>
                <p className="text-slate-600 text-sm">{t("faq_cancellation_desc")}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <h3 className="font-semibold text-slate-900 mb-3">{t("faq_insurance")}</h3>
                <p className="text-slate-600 text-sm">{t("faq_insurance_desc")}</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>
    </div>
  );
}

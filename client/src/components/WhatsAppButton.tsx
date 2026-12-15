"use client";

import React from "react";
import { FaWhatsapp } from "react-icons/fa";
import { useTranslation } from "react-i18next";

const WhatsAppButton: React.FC = () => {
  const { i18n } = useTranslation();
  const phoneNumber = "213000000000";

  const messages: Record<string, string> = {
    fr: "Bonjour, je souhaite obtenir de l’aide concernant ma réservation.",
    en: "Hello, I need help with my reservation.",
    ar: "مرحبا، أحتاج إلى مساعدة بخصوص حجزي.",
  };

  const currentLang = i18n.resolvedLanguage || i18n.language || "fr";
  const message = messages[currentLang] || messages.fr;
  const whatsappLink = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;

  return (
    <a
      href={whatsappLink}
      target="_blank"
      rel="noopener noreferrer"
      className="whatsapp-float"
      aria-label="WhatsApp support"
    >
      <FaWhatsapp className="text-white text-3xl" />
    </a>
  );
};

export default WhatsAppButton;

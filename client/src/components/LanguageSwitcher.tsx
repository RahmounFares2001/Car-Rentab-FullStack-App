"use client";

import { useTranslation } from "react-i18next";
import { useState } from "react";

const languages = [
  { code: "fr", label: "Français" },
  { code: "en", label: "English" },
  { code: "ar", label: "العربية" },
];

export default function LanguageSwitcher() {
  const { i18n } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);

  const changeLanguage = (lng: string) => {
    i18n.changeLanguage(lng);
    setIsOpen(false);
  };

  return (
    <div className="relative inline-block text-left">
      <div className="flex md:hidden gap-2">
        {languages.map((lang) => (
          <button
            key={lang.code}
            onClick={() => changeLanguage(lang.code)}
            className={`flex-1 px-3 py-2 text-sm font-medium rounded-md shadow-sm border border-gray-300 transition-colors ${
              i18n.language === lang.code
                ? "bg-green-700 text-white"
                : "bg-white text-gray-700 hover:bg-gray-50"
            }`}
          >
            {lang.label}
          </button>
        ))}
      </div>

      <div className="hidden md:block">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="inline-flex justify-center items-center px-3 py-2 border border-gray-300 bg-white text-sm font-medium rounded-md shadow-sm hover:bg-gray-50"
        >
          🌐
        </button>

        {isOpen && (
          <div className="absolute right-0 mt-2 w-36 rounded-md shadow-lg bg-white ring-1 ring-black ring-opacity-5 z-10">
            <div className="py-1">
              {languages.map((lang) => (
                <button
                  key={lang.code}
                  onClick={() => changeLanguage(lang.code)}
                  className={`block w-full px-4 py-2 text-left text-sm ${
                    i18n.language === lang.code
                      ? "bg-green-700 text-white"
                      : "text-gray-700 hover:bg-gray-100"
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

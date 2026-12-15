"use client";

import Link from "next/link";
import { Phone, Mail, MapPin, Facebook, Instagram, Twitter } from "lucide-react";
import { useTranslation } from "react-i18next";

const Footer = () => {
  const { t } = useTranslation();

  return (
    <footer className="bg-slate-900 text-white">
      <div className="container mx-auto px-4 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 px-8 md:px-0">
          <div>
            <Link href="/" className="flex items-center space-x-2 mb-6">
              <span className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                Rent <span className="text-green-500">A Car</span>
              </span>
            </Link>
            <p className="text-slate-300 mb-6">{t("trust_partner")}</p>
            <div className="flex space-x-4">
              <a
                href="#"
                className="text-slate-400 hover:text-blue-400 transition-colors"
              >
                <Facebook className="h-5 w-5" />
              </a>
              <a
                href="#"
                className="text-slate-400 hover:text-blue-400 transition-colors"
              >
                <Instagram className="h-5 w-5" />
              </a>
              <a
                href="#"
                target="_blank"
                rel="noopener noreferrer"
                className="text-slate-400 hover:text-blue-400 transition-colors"
              >
                <Twitter className="h-5 w-5" />
              </a>
            </div>
          </div>

          <div>
            <h3 className="font-semibold text-lg mb-6">{t("quick_links")}</h3>
            <ul className="space-y-3">
              <li>
                <Link href="/" className="text-slate-300 hover:text-blue-400 transition-colors">
                  {t("home")}
                </Link>
              </li>
              <li>
                <Link href="/cars" className="text-slate-300 hover:text-blue-400 transition-colors">
                  {t("cars")}
                </Link>
              </li>
              <li>
                <Link href="/cars" className="text-slate-300 hover:text-blue-400 transition-colors">
                  {t("reservation")}
                </Link>
              </li>
              <li>
                <Link href="/about" className="text-slate-300 hover:text-blue-400 transition-colors">
                  {t("about")}
                </Link>
              </li>
              <li>
                <Link href="/contact" className="text-slate-300 hover:text-blue-400 transition-colors">
                  {t("contact")}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-lg mb-6">{t("contact")}</h3>
            <div className="space-y-4">
              <div className="flex items-start space-x-3">
                <Phone className="h-5 w-5 text-blue-400 mt-1 flex-shrink-0" />
                <div>
                  <div className="text-slate-300">+213000000000</div>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <Mail className="h-5 w-5 text-blue-400 mt-1 flex-shrink-0" />
                <a
                  href="mailto:contact@rentacar.dz"
                  className="text-slate-300 hover:text-blue-400 transition-colors"
                >
                  contact@rentacar.dz
                </a>
              </div>
            </div>
          </div>

          <div>
            <h3 className="font-semibold text-lg mb-6">{t("agencies")}</h3>
            <div className="space-y-6">
              <div className="flex items-start space-x-3">
                <MapPin className="h-5 w-5 text-blue-400 mt-1 flex-shrink-0" />
                <div className="text-slate-300 text-sm">
                  <div className="font-medium text-white mb-1">{t("agency1_full")}</div>
                  <a
                    href="https://www.google.com/maps/search/Alger+Centre,+Alg%C3%A9rie"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {t("address1")
                      .split("\n")
                      .map((line, index) => (
                        <div key={index}>{line}</div>
                      ))}
                  </a>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <MapPin className="h-5 w-5 text-blue-400 mt-1 flex-shrink-0" />
                <div className="text-slate-300 text-sm">
                  <div className="font-medium text-white mb-1">{t("agen2")}</div>
                  <a
                    href="https://www.google.com/maps/search/Oran,+Alg%C3%A9rie"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {t("address2")
                      .split("\n")
                      .map((line, index) => (
                        <div key={index}>{line}</div>
                      ))}
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-slate-800">
        <div className="container mx-auto px-4 py-6">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div className="text-slate-400 text-sm">
              © {new Date().getFullYear()} {t("rights")}
            </div>
            <div className="flex space-x-6 text-sm text-slate-400 mt-4 md:mt-0">
              <a href="#" className="hover:text-blue-400 transition-colors">
                {t("terms")}
              </a>
              <a href="#" className="hover:text-blue-400 transition-colors">
                {t("privacy")}
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;

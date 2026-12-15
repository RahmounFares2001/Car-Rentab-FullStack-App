"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTranslation } from "react-i18next";
import LanguageSwitcher from "./LanguageSwitcher";
import CurrencySwitcher from "./currency/CurrencySwitcher";

const Header = () => {
  const { t } = useTranslation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const pathname = usePathname();

  const navigation = [
    { name: t("home"), href: "/" },
    { name: t("cars"), href: "/cars" },
    { name: t("extension"), href: "/prologement" },
    { name: t("about"), href: "/about" },
    { name: t("contact"), href: "/contact" },
  ];

  const isActive = (path: string) => pathname === path;

  return (
    <header className="fixed top-0 left-0 right-0 bg-white/95 backdrop-blur-sm shadow-lg z-50">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-20">
          <Link href="/" className="flex items-center space-x-2 group">
            <span className="text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900">
              Rent <span className="text-green-700">A Car</span>
            </span>
          </Link>

          <nav className="hidden lg:flex items-center space-x-8">
            {navigation.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`font-medium transition-colors hover:text-green-700 ${
                  isActive(item.href)
                    ? "text-green-700 border-b-2 border-green-700 pb-1"
                    : "text-slate-700"
                }`}
              >
                {item.name}
              </Link>
            ))}
          </nav>

          <div className="hidden lg:flex items-center space-x-4">
            <div className="flex items-center space-x-2 text-slate-600">
              <Phone className="h-4 w-4" />
              <div className="flex flex-col">
                <span className="text-xs font-medium">+213000000000</span>
              </div>
            </div>
            <Button asChild className="bg-green-700 hover:bg-green-800">
              <Link href="/login">{t("admin")}</Link>
            </Button>
            <LanguageSwitcher />
            <CurrencySwitcher />
          </div>

          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="lg:hidden p-2 rounded-lg hover:bg-gray-100 transition-colors"
            aria-label="Toggle menu"
          >
            {isMenuOpen ? (
              <X className="h-6 w-6 text-slate-700" />
            ) : (
              <Menu className="h-6 w-6 text-slate-700" />
            )}
          </button>
        </div>

        {isMenuOpen && (
          <div className="lg:hidden py-4 border-t border-gray-200">
            <nav className="flex flex-col space-y-4">
              {navigation.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`font-medium py-2 px-4 rounded-lg transition-colors hover:bg-gray-100 ${
                    isActive(item.href)
                      ? "text-blue-600 bg-blue-50"
                      : "text-slate-700"
                  }`}
                  onClick={() => setIsMenuOpen(false)}
                >
                  {item.name}
                </Link>
              ))}
              <div className="pt-4 border-t border-gray-200">
                <div className="flex items-center space-x-2 text-slate-600 px-4 py-2">
                  <Phone className="h-4 w-4" />
                  <div className="flex flex-col">
                    <span className="text-xs font-medium">+213000000000</span>
                  </div>
                </div>
                <div className="px-4 pt-2">
                  <Button asChild className="w-full bg-blue-600 hover:bg-blue-700">
                    <Link href="/login" onClick={() => setIsMenuOpen(false)}>
                      {t("admin")}
                    </Link>
                  </Button>
                </div>
                <div className="px-4 pt-10 py-5">
                  <LanguageSwitcher />
                </div>
                <div className="px-4 pb-5">
                  <CurrencySwitcher />
                </div>
              </div>
            </nav>
          </div>
        )}
      </div>
    </header>
  );
};

export default Header;

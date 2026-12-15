"use client";

import { useState, useEffect, useContext, useMemo } from "react";
import { Calendar, Upload, Car as CarIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import { useParams } from "next/navigation";
import {
  differenceInDays,
  addDays,
  format,
  isBefore,
  isValid,
  startOfDay,
  isWithinInterval,
  parseISO,
  eachDayOfInterval,
} from "date-fns";
import { useGetUserByLicenseID } from "@/hooks/apiCalls/useUsers";
import { ReservationData } from "@/types";
import { useGetCarById } from "@/hooks/apiCalls/useCar";
import { useCreateClientReservation } from "@/hooks/apiCalls/useClientReservation";
import { CurrencyContext } from "@/components/currency/CurrencyContext";
import { useTranslation } from "react-i18next";
import { parseDate } from "@/lib/dateUtils";
import { calculateRentalPrice } from "@/lib/pricing";
import { convertPrice, getCurrencySymbol } from "@/lib/currency";
import { PUBLIC_BASE } from "@/lib/api";
import AvailabilityCalendar from "@/components/booking/AvailabilityCalendar";

const LOCATION_OPTIONS = [
  { frenchName: "Aéroport d'Alger Houari Boumediene", translationKey: "agency1" },
  { frenchName: "Agence Alger Centre, Rue Didouche Mourad", translationKey: "agency2" },
  { frenchName: "Agence Oran, Boulevard de l'ALN", translationKey: "agency3" },
  { frenchName: "Aéroport d'Oran Ahmed Ben Bella", translationKey: "agency4" },
  { frenchName: "Aéroport de Constantine Mohamed Boudiaf", translationKey: "agency5" },
];

const TIME_SLOTS = Array.from({ length: 24 }, (_, h) => {
  const hour = String(h).padStart(2, "0");
  return [`${hour}:00`, `${hour}:30`];
}).flat();

const isValidPhoneNumber = (phone: string): boolean => {
  const clean = phone.trim();
  return /^\d{7,15}$/.test(clean) || /^\+\d{7,15}$/.test(clean);
};

export default function ReservationClient() {
  const { t } = useTranslation();
  const params = useParams<{ id: string }>();
  const id = params?.id;

  const { car, loading: carLoading, error: carError } = useGetCarById(id);
  const { user, loading: userLoading, fetchUser } = useGetUserByLicenseID();
  const { createReservation } = useCreateClientReservation();
  const { currency, exchangeRates } = useContext(CurrencyContext);

  const [formData, setFormData] = useState({
    pickupLocation: "",
    dropoffLocation: "",
    pickupDate: "",
    pickupTime: "",
    dropoffDate: "",
    dropoffTime: "",
    fullName: "",
    email: "",
    phone: "",
    flightNumber: "",
    licenseIDNumber: "",
    paymentPercentage: "" as "30" | "100" | "",
    matriculation: "",
  });

  const [files, setFiles] = useState<{
    identityDoc: File | null;
    license: File | null;
  }>({ identityDoc: null, license: null });

  const [clientType, setClientType] = useState<"new" | "existing" | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPickupCalendar, setShowPickupCalendar] = useState(false);
  const [showDropoffCalendar, setShowDropoffCalendar] = useState(false);

  const validMatriculations = useMemo(() => {
    if (!car || !Array.isArray(car.matriculations)) return [];
    return car.matriculations.filter((m) => m.status !== "maintenance");
  }, [car]);

  const isDateUnavailable = (date: Date, isDropoff = false): boolean => {
    if (!validMatriculations.length) return true;
    const today = startOfDay(new Date());
    const normalized = startOfDay(date);

    if (isBefore(normalized, today) && format(normalized, "yyyy-MM-dd") !== format(today, "yyyy-MM-dd")) {
      return true;
    }

    if (isDropoff && formData.pickupDate) {
      const pickupDate = parseISO(formData.pickupDate);
      if (!isValid(pickupDate) || isBefore(normalized, addDays(pickupDate, 3))) {
        return true;
      }
      const dateRange = eachDayOfInterval({ start: pickupDate, end: normalized });
      const hasAvailablePlate = validMatriculations.some((m) => {
        if (!Array.isArray(m.unavailablePeriods)) return true;
        return !m.unavailablePeriods.some((period) => {
          const pStart = parseDate(period.startDate);
          const pEnd = parseDate(period.endDate);
          if (!isValid(pStart) || !isValid(pEnd)) return false;
          return dateRange.some((d) => isWithinInterval(d, { start: pStart, end: pEnd }));
        });
      });
      return !hasAvailablePlate;
    }

    return validMatriculations.every((m) => {
      if (!Array.isArray(m.unavailablePeriods)) return false;
      return m.unavailablePeriods.some((period) => {
        const pStart = parseDate(period.startDate);
        const pEnd = parseDate(period.endDate);
        return (
          isValid(pStart) &&
          isValid(pEnd) &&
          isWithinInterval(normalized, { start: pStart, end: pEnd })
        );
      });
    });
  };

  // Automatically pick an available matriculation when dates change
  useEffect(() => {
    if (!formData.pickupDate || !formData.dropoffDate || !validMatriculations.length) {
      setFormData((prev) => ({ ...prev, matriculation: "" }));
      return;
    }

    const start = parseISO(formData.pickupDate);
    const end = parseISO(formData.dropoffDate);
    if (!isValid(start) || !isValid(end) || isBefore(end, start)) {
      setFormData((prev) => ({ ...prev, matriculation: "" }));
      return;
    }

    const dateRange = eachDayOfInterval({ start, end });
    const match = validMatriculations.find((m) => {
      if (!Array.isArray(m.unavailablePeriods)) return true;
      return !m.unavailablePeriods.some((period) => {
        const pStart = parseDate(period.startDate);
        const pEnd = parseDate(period.endDate);
        if (!isValid(pStart) || !isValid(pEnd)) return false;
        return dateRange.some((d) => isWithinInterval(d, { start: pStart, end: pEnd }));
      });
    });

    if (match) {
      setFormData((prev) => ({ ...prev, matriculation: match.plateNumber }));
    } else {
      setFormData((prev) => ({ ...prev, matriculation: "" }));
      toast.error(
        t("error_no_available_matriculation", {
          defaultValue: "Aucune matricule disponible pour la période sélectionnée",
        })
      );
    }
  }, [formData.pickupDate, formData.dropoffDate, validMatriculations, t]);

  const pricing = useMemo(() => {
    if (!car || !formData.pickupDate || !formData.dropoffDate) return null;
    const start = parseISO(formData.pickupDate);
    const end = parseISO(formData.dropoffDate);
    if (!isValid(start) || !isValid(end)) return null;

    const days = differenceInDays(end, start);
    if (days < 3) return null;

    const { totalPrice, discount } = calculateRentalPrice(days, car.pricePerDay);
    return {
      days,
      discount,
      totalPrice,
      convertedTotal: convertPrice(totalPrice, currency, exchangeRates),
      convertedDaily: convertPrice(car.pricePerDay, currency, exchangeRates),
    };
  }, [car, formData.pickupDate, formData.dropoffDate, currency, exchangeRates]);

  const handleFileChange = (
    field: "identityDoc" | "license",
    file: File | null,
    e?: React.ChangeEvent<HTMLInputElement>
  ) => {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error(
        t("error_file_size_exceeded", { defaultValue: "La taille du fichier ne doit pas dépasser 2 Mo" })
      );
      if (e?.target) e.target.value = "";
      return;
    }
    const allowed = ["image/jpeg", "image/png", "application/pdf"];
    if (!allowed.includes(file.type)) {
      toast.error(
        t("error_invalid_file_type", {
          defaultValue: "Type de fichier non valide. Seuls JPEG, PNG et PDF sont acceptés.",
        })
      );
      if (e?.target) e.target.value = "";
      return;
    }
    setFiles((prev) => ({ ...prev, [field]: file }));
  };

  const handleValidateLicense = async (): Promise<boolean> => {
    const trimmed = formData.licenseIDNumber.trim();
    if (!trimmed) {
      toast.error(t("error_no_license", { defaultValue: "Veuillez entrer un numéro de permis" }));
      return false;
    }
    await fetchUser(trimmed);
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);

    try {
      if (
        !formData.pickupLocation ||
        !formData.dropoffLocation ||
        !formData.pickupDate ||
        !formData.dropoffDate ||
        !formData.pickupTime ||
        !formData.dropoffTime ||
        !formData.paymentPercentage ||
        !formData.licenseIDNumber ||
        !formData.matriculation ||
        !car
      ) {
        toast.error(
          t("error_missing_fields", {
            defaultValue: "Veuillez remplir tous les champs obligatoires",
          })
        );
        return;
      }

      if (!clientType) {
        toast.error("Veuillez choisir si vous êtes nouveau client ou client existant.");
        return;
      }

      if (clientType === "new") {
        if (!formData.fullName || !formData.email || !formData.phone) {
          toast.error(
            t("error_missing_personal_info", {
              defaultValue: "Veuillez remplir tous les champs d'informations personnelles",
            })
          );
          return;
        }
        if (!isValidPhoneNumber(formData.phone)) {
          toast.error(t("error_invalid_phone", { defaultValue: "Numéro de téléphone invalide." }));
          return;
        }
        if (!files.identityDoc || !files.license) {
          toast.error(
            t("error_missing_documents", {
              defaultValue: "Les documents d'identité et de permis sont requis pour les nouveaux clients",
            })
          );
          return;
        }
      }

      if (clientType === "existing" && !user) {
        toast.error(
          t("error_no_user_found", {
            defaultValue: "Veuillez valider votre numéro de permis avant de soumettre.",
          })
        );
        return;
      }

      const pickup = parseISO(formData.pickupDate);
      const dropoff = parseISO(formData.dropoffDate);
      const days = differenceInDays(dropoff, pickup);
      if (days < 3) {
        toast.error(
          t("error_minimum_rental_period", {
            defaultValue: "La période de réservation doit être d'au moins 3 jours",
          })
        );
        return;
      }

      const reservationData: ReservationData = {
        user: {
          id: clientType === "existing" && user ? user._id : "",
          fullName: formData.fullName.trim() || (clientType === "existing" && user ? user.fullName : ""),
          email: formData.email.trim() || (clientType === "existing" && user ? user.email : ""),
          phone: formData.phone.trim() || (clientType === "existing" && user ? user.phone : ""),
          isNewClient: clientType === "new",
          licenseIDNumber: formData.licenseIDNumber.trim(),
        },
        carId: id!,
        matriculation: formData.matriculation,
        pickupLocation: formData.pickupLocation,
        dropoffLocation: formData.dropoffLocation,
        pickupDate: formData.pickupDate,
        dropoffDate: formData.dropoffDate,
        pickupTime: formData.pickupTime,
        dropoffTime: formData.dropoffTime,
        flightNumber: formData.flightNumber.trim() || "",
        paymentPercentage: parseInt(formData.paymentPercentage, 10) as 30 | 100,
        currency,
      };

      const response = await createReservation(reservationData, {
        identityDoc: clientType === "new" ? files.identityDoc : null,
        license: clientType === "new" ? files.license : null,
      });

      toast.success(t("success_reservation_created", { defaultValue: "Réservation créée avec succès" }));
      if (response.payUrl) {
        window.location.href = response.payUrl;
      }
    } catch (error: any) {
      const errorMessage = error.message || "Erreur lors de la création de la réservation";
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (carLoading) {
    return <div className="min-h-screen pt-28 text-center">{t("loading")}</div>;
  }

  if (carError || !car) {
    return (
      <div className="min-h-screen pt-28 text-center text-red-600">
        {carError || "Véhicule introuvable"}
      </div>
    );
  }

  const symbol = getCurrencySymbol(currency);

  return (
    <div className="min-h-screen bg-gray-50 pt-28 pb-16">
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>{t("reservation_form", { defaultValue: "Formulaire de réservation" })}</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Locations */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label>{t("pickup_location", { defaultValue: "Lieu de prise en charge" })}</Label>
                      <Select
                        value={formData.pickupLocation}
                        onValueChange={(val) => setFormData((p) => ({ ...p, pickupLocation: val }))}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Sélectionner un lieu" />
                        </SelectTrigger>
                        <SelectContent>
                          {LOCATION_OPTIONS.map((loc) => (
                            <SelectItem key={loc.frenchName} value={loc.frenchName}>
                              {t(loc.translationKey)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label>{t("dropoff_location", { defaultValue: "Lieu de restitution" })}</Label>
                      <Select
                        value={formData.dropoffLocation}
                        onValueChange={(val) => setFormData((p) => ({ ...p, dropoffLocation: val }))}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Sélectionner un lieu" />
                        </SelectTrigger>
                        <SelectContent>
                          {LOCATION_OPTIONS.map((loc) => (
                            <SelectItem key={loc.frenchName} value={loc.frenchName}>
                              {t(loc.translationKey)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Dates & Times */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="relative">
                      <Label>{t("pickup_date", { defaultValue: "Date de prise en charge" })}</Label>
                      <div className="flex gap-2 mt-1">
                        <Input
                          readOnly
                          value={formData.pickupDate}
                          placeholder="YYYY-MM-DD"
                          onClick={() => setShowPickupCalendar((s) => !s)}
                          className="cursor-pointer"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setShowPickupCalendar((s) => !s)}
                        >
                          <Calendar className="h-4 w-4" />
                        </Button>
                      </div>
                      {showPickupCalendar && (
                        <div className="mt-2">
                          <AvailabilityCalendar
                            selectedDate={formData.pickupDate}
                            onSelectDate={(d) =>
                              setFormData((p) => ({ ...p, pickupDate: d, dropoffDate: "" }))
                            }
                            isDateDisabled={(d) => isDateUnavailable(d, false)}
                            onClose={() => setShowPickupCalendar(false)}
                          />
                        </div>
                      )}
                    </div>

                    <div>
                      <Label>{t("pickup_time", { defaultValue: "Heure de prise en charge" })}</Label>
                      <Select
                        value={formData.pickupTime}
                        onValueChange={(val) => setFormData((p) => ({ ...p, pickupTime: val }))}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="HH:MM" />
                        </SelectTrigger>
                        <SelectContent>
                          {TIME_SLOTS.map((slot) => (
                            <SelectItem key={slot} value={slot}>
                              {slot}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="relative">
                      <Label>{t("dropoff_date", { defaultValue: "Date de restitution" })}</Label>
                      <div className="flex gap-2 mt-1">
                        <Input
                          readOnly
                          value={formData.dropoffDate}
                          placeholder="YYYY-MM-DD"
                          onClick={() => formData.pickupDate && setShowDropoffCalendar((s) => !s)}
                          className="cursor-pointer"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          disabled={!formData.pickupDate}
                          onClick={() => setShowDropoffCalendar((s) => !s)}
                        >
                          <Calendar className="h-4 w-4" />
                        </Button>
                      </div>
                      {showDropoffCalendar && (
                        <div className="mt-2">
                          <AvailabilityCalendar
                            selectedDate={formData.dropoffDate}
                            onSelectDate={(d) => setFormData((p) => ({ ...p, dropoffDate: d }))}
                            isDateDisabled={(d) => isDateUnavailable(d, true)}
                            onClose={() => setShowDropoffCalendar(false)}
                            initialMonth={formData.pickupDate ? parseISO(formData.pickupDate) : new Date()}
                          />
                        </div>
                      )}
                    </div>

                    <div>
                      <Label>{t("dropoff_time", { defaultValue: "Heure de restitution" })}</Label>
                      <Select
                        value={formData.dropoffTime}
                        onValueChange={(val) => setFormData((p) => ({ ...p, dropoffTime: val }))}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="HH:MM" />
                        </SelectTrigger>
                        <SelectContent>
                          {TIME_SLOTS.map((slot) => (
                            <SelectItem key={slot} value={slot}>
                              {slot}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Optional Flight Number */}
                  <div>
                    <Label>{t("flight_number", { defaultValue: "Numéro de vol (optionnel)" })}</Label>
                    <Input
                      value={formData.flightNumber}
                      onChange={(e) => setFormData((p) => ({ ...p, flightNumber: e.target.value }))}
                      placeholder="Ex: TU 716"
                    />
                  </div>

                  {/* Client Type */}
                  <div className="space-y-3">
                    <Label>{t("client_type", { defaultValue: "Type de client" })}</Label>
                    <div className="flex gap-3">
                      <Button
                        type="button"
                        variant={clientType === "new" ? "default" : "outline"}
                        onClick={() => setClientType("new")}
                      >
                        {t("new_client", { defaultValue: "Nouveau client" })}
                      </Button>
                      <Button
                        type="button"
                        variant={clientType === "existing" ? "default" : "outline"}
                        onClick={() => setClientType("existing")}
                      >
                        {t("existing_client", { defaultValue: "Client existant" })}
                      </Button>
                    </div>
                  </div>

                  {clientType && (
                    <div className="space-y-4 border-t pt-4">
                      <div>
                        <Label>{t("license_number", { defaultValue: "Numéro de permis" })}</Label>
                        <div className="flex gap-2 mt-1">
                          <Input
                            value={formData.licenseIDNumber}
                            onChange={(e) =>
                              setFormData((p) => ({ ...p, licenseIDNumber: e.target.value }))
                            }
                            placeholder="Numéro de permis"
                          />
                          {clientType === "existing" && (
                            <Button
                              type="button"
                              variant="secondary"
                              disabled={userLoading}
                              onClick={handleValidateLicense}
                            >
                              {userLoading ? t("loading") : t("verify", { defaultValue: "Vérifier" })}
                            </Button>
                          )}
                        </div>
                        {clientType === "existing" && user && (
                          <p className="text-sm text-green-700 mt-2">
                            {user.fullName} ({user.email})
                          </p>
                        )}
                      </div>

                      {clientType === "new" && (
                        <>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                              <Label>{t("full_name")}</Label>
                              <Input
                                value={formData.fullName}
                                onChange={(e) =>
                                  setFormData((p) => ({ ...p, fullName: e.target.value }))
                                }
                                required
                              />
                            </div>
                            <div>
                              <Label>{t("email")}</Label>
                              <Input
                                type="email"
                                value={formData.email}
                                onChange={(e) =>
                                  setFormData((p) => ({ ...p, email: e.target.value }))
                                }
                                required
                              />
                            </div>
                            <div>
                              <Label>{t("phone")}</Label>
                              <Input
                                value={formData.phone}
                                onChange={(e) =>
                                  setFormData((p) => ({ ...p, phone: e.target.value }))
                                }
                                required
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                              <Label className="flex items-center gap-2">
                                <Upload className="h-4 w-4" />
                                {t("identity_doc", { defaultValue: "Pièce d'identité (CIN/Passeport)" })}
                              </Label>
                              <Input
                                type="file"
                                accept=".jpg,.jpeg,.png,.pdf"
                                onChange={(e) =>
                                  handleFileChange("identityDoc", e.target.files?.[0] || null, e)
                                }
                              />
                            </div>
                            <div>
                              <Label className="flex items-center gap-2">
                                <Upload className="h-4 w-4" />
                                {t("license_doc", { defaultValue: "Permis de conduire" })}
                              </Label>
                              <Input
                                type="file"
                                accept=".jpg,.jpeg,.png,.pdf"
                                onChange={(e) =>
                                  handleFileChange("license", e.target.files?.[0] || null, e)
                                }
                              />
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  )}

                  {/* Payment Percentage */}
                  <div>
                    <Label>{t("payment_option", { defaultValue: "Option de paiement" })}</Label>
                    <Select
                      value={formData.paymentPercentage}
                      onValueChange={(val: "30" | "100") =>
                        setFormData((p) => ({ ...p, paymentPercentage: val }))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Choisir le pourcentage" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="30">30% {t("deposit", { defaultValue: "Acompte" })}</SelectItem>
                        <SelectItem value="100">100% {t("full_payment", { defaultValue: "Paiement complet" })}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full bg-green-700 hover:bg-green-800 py-6 text-lg"
                  >
                    {isSubmitting
                      ? t("submitting", { defaultValue: "Traitement en cours..." })
                      : t("confirm_and_pay", { defaultValue: "Confirmer et payer" })}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>

          {/* Car Summary & Price */}
          <div>
            <Card className="sticky top-28">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CarIcon className="h-5 w-5 text-green-700" />
                  {car.brand} {car.model}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {car.imageUrls?.[0] && (
                  <img
                    src={`${PUBLIC_BASE}${car.imageUrls[0]}`}
                    alt={`${car.brand} ${car.model}`}
                    className="w-full h-44 object-cover rounded-lg"
                  />
                )}
                <div className="text-sm text-slate-600 space-y-1">
                  <p>
                    <strong>{t("price_per_day", { defaultValue: "Prix / jour" })}:</strong>{" "}
                    {convertPrice(car.pricePerDay, currency, exchangeRates)} {symbol}
                  </p>
                  <p>
                    <strong>{t("transmission", { defaultValue: "Transmission" })}:</strong> {car.transmission}
                  </p>
                  <p>
                    <strong>{t("fuel", { defaultValue: "Carburant" })}:</strong> {car.fuel}
                  </p>
                </div>

                {pricing && (
                  <div className="border-t pt-4 space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span>{t("duration", { defaultValue: "Durée" })}</span>
                      <span>{pricing.days} jours</span>
                    </div>
                    {pricing.discount > 0 && (
                      <div className="flex justify-between text-green-700">
                        <span>{t("discount", { defaultValue: "Réduction" })}</span>
                        <span>-{pricing.discount}%</span>
                      </div>
                    )}
                    <div className="flex justify-between font-bold text-lg text-slate-900 border-t pt-2">
                      <span>{t("total", { defaultValue: "Total" })}</span>
                      <span>
                        {pricing.convertedTotal} {symbol}
                      </span>
                    </div>
                    {formData.paymentPercentage && (
                      <div className="flex justify-between text-green-700 font-semibold">
                        <span>À payer maintenant ({formData.paymentPercentage}%)</span>
                        <span>
                          {convertPrice(
                            (pricing.totalPrice * Number(formData.paymentPercentage)) / 100,
                            currency,
                            exchangeRates
                          )}{" "}
                          {symbol}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

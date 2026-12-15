"use client";

import { useState, useEffect, useContext, useMemo } from "react";
import { Calendar, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import {
  format,
  addDays,
  isAfter,
  differenceInDays,
  startOfDay,
  isWithinInterval,
  isBefore,
  isValid,
} from "date-fns";
import { useGetUserByLicenseID } from "@/hooks/apiCalls/useUsers";
import { useGetReservationByLicenseId } from "@/hooks/apiCalls/useReservation";
import { useCreateProlongation } from "@/hooks/apiCalls/useProlongation";
import { CurrencyContext } from "@/components/currency/CurrencyContext";
import { useTranslation } from "react-i18next";
import { parseDate } from "@/lib/dateUtils";
import { getDiscountPercentage } from "@/lib/pricing";
import { getCurrencySymbol } from "@/lib/currency";
import AvailabilityCalendar from "@/components/booking/AvailabilityCalendar";

export default function ProlongationClient() {
  const { t } = useTranslation();
  const { currency, exchangeRates } = useContext(CurrencyContext);

  const [licenseIDNumber, setLicenseIDNumber] = useState("");
  const [selectedReservationId, setSelectedReservationId] = useState("");
  const [newDropoffDate, setNewDropoffDate] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [hasValidated, setHasValidated] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);

  const { user, loading: userLoading, error: userError, fetchUser } = useGetUserByLicenseID();
  const {
    reservations,
    loading: reservationLoading,
    error: reservationError,
    fetchReservation,
  } = useGetReservationByLicenseId();
  const { createProlongation, error: prolongationError } = useCreateProlongation();

  const selectedReservation = useMemo(
    () => reservations.find((r) => r._id === selectedReservationId) || null,
    [reservations, selectedReservationId]
  );

  // Compute availability constraints for the selected reservation's matriculation
  const { unavailablePeriods, disableAllFutureDates, maxAllowedDate } = useMemo(() => {
    if (
      !selectedReservation ||
      !Array.isArray(selectedReservation.car?.matriculations) ||
      !selectedReservation.matriculation
    ) {
      return { unavailablePeriods: [], disableAllFutureDates: false, maxAllowedDate: null };
    }

    const plate = selectedReservation.matriculation;
    const currentDropoff = parseDate(selectedReservation.dropoffDate);

    const sortedPeriods = selectedReservation.car.matriculations
      .filter((m) => m.plateNumber === plate)
      .flatMap((m) =>
        Array.isArray(m.unavailablePeriods)
          ? m.unavailablePeriods
              .map((p) => ({
                startDate: parseDate(p.startDate),
                endDate: parseDate(p.endDate),
                matriculation: m.plateNumber,
              }))
              .filter(
                (p) =>
                  isValid(p.startDate) &&
                  isValid(p.endDate) &&
                  !isBefore(p.endDate, p.startDate)
              )
          : []
      )
      .sort((a, b) => a.startDate.getTime() - b.startDate.getTime());

    const nextReservation = sortedPeriods.find((p) => isAfter(p.startDate, currentDropoff));
    let disableAll = false;
    let maxDate: Date | null = null;

    if (nextReservation) {
      const dayAfterDropoff = addDays(currentDropoff, 1);
      if (nextReservation.startDate.getTime() === dayAfterDropoff.getTime()) {
        disableAll = true;
      } else {
        maxDate = addDays(nextReservation.startDate, -1);
      }
    }

    return {
      unavailablePeriods: sortedPeriods,
      disableAllFutureDates: disableAll,
      maxAllowedDate: maxDate,
    };
  }, [selectedReservation]);

  useEffect(() => {
    setNewDropoffDate("");
    setShowCalendar(false);
  }, [selectedReservationId]);

  useEffect(() => {
    if (reservations.length > 0 && !selectedReservationId) {
      setSelectedReservationId(reservations[0]._id);
    }
  }, [reservations, selectedReservationId]);

  const isDateUnavailable = (date: Date): boolean => {
    if (!selectedReservation || !selectedReservation.matriculation) return false;

    const currentDropoff = parseDate(selectedReservation.dropoffDate);
    const normalized = startOfDay(date);

    if (isBefore(normalized, currentDropoff) || format(normalized, "yyyy-MM-dd") === format(currentDropoff, "yyyy-MM-dd")) {
      return true;
    }
    if (disableAllFutureDates) return true;
    if (maxAllowedDate && isAfter(normalized, maxAllowedDate)) return true;

    return unavailablePeriods.some(
      (p) =>
        isValid(p.startDate) &&
        isValid(p.endDate) &&
        isWithinInterval(normalized, { start: p.startDate, end: p.endDate })
    );
  };

  // Price calculation
  const pricing = useMemo(() => {
    if (!newDropoffDate || !selectedReservation || disableAllFutureDates) {
      return null;
    }
    const rate = exchangeRates[currency] || 1;
    const currentDropoffDate = parseDate(selectedReservation.dropoffDate);
    const newDate = parseDate(newDropoffDate);
    const additionalDays = differenceInDays(newDate, currentDropoffDate);

    if (additionalDays <= 0) return null;

    const pricePerDay = currency === "TND" ? selectedReservation.car.pricePerDay : 150;
    const reduction = getDiscountPercentage(additionalDays);
    const rawPrice = additionalDays * pricePerDay * (1 - reduction / 100);
    const totalPrice = Math.round(rawPrice * 100) / 100;

    return {
      additionalDays,
      reduction,
      totalPrice,
      convertedTotalPrice: (totalPrice * rate).toFixed(2),
      convertedPricePerDay: (pricePerDay * rate).toFixed(2),
    };
  }, [newDropoffDate, selectedReservation, currency, exchangeRates, disableAllFutureDates]);

  const handleValidateLicense = () => {
    if (!licenseIDNumber.trim()) {
      toast.error(t("error_no_license", { defaultValue: "Veuillez entrer un numéro de permis" }));
      return;
    }
    fetchUser(licenseIDNumber.trim());
    fetchReservation(licenseIDNumber.trim());
    setHasValidated(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReservation) {
      toast.error(t("error_no_reservation", { defaultValue: "Aucune réservation sélectionnée" }));
      return;
    }
    if (!newDropoffDate) {
      toast.error(
        t("error_no_dropoff_date", { defaultValue: "Veuillez sélectionner une nouvelle date de retour" })
      );
      return;
    }
    if (disableAllFutureDates) {
      toast.error(
        t("error_no_prolongation_possible", {
          defaultValue: "Aucune prolongation possible en raison d'une réservation existante immédiatement après pour ce matricule",
        })
      );
      return;
    }

    const currentDropoffDate = parseDate(selectedReservation.dropoffDate);
    const newDate = parseDate(newDropoffDate);

    if (!isValid(newDate) || !isAfter(newDate, currentDropoffDate)) {
      toast.error(
        t("error_invalid_dropoff_date", {
          defaultValue: "La nouvelle date de retour doit être postérieure à la date de retour actuelle",
        })
      );
      return;
    }

    let checkDate = addDays(currentDropoffDate, 1);
    while (checkDate <= newDate) {
      if (isDateUnavailable(checkDate)) {
        toast.error(
          t("error_date_unavailable", {
            defaultValue: "Une ou plusieurs dates dans la période de prolongation ne sont pas disponibles",
          })
        );
        return;
      }
      checkDate = addDays(checkDate, 1);
    }

    setIsSubmitting(true);
    try {
      await createProlongation({
        reservation: selectedReservation._id,
        newDropoffDate,
        totalPrice: pricing?.totalPrice || 0,
        reduction: pricing?.reduction || 0,
      });
      setIsSubmitted(true);
      toast.success(t("prolongation_success", { defaultValue: "Prolongation demandée avec succès" }));
    } catch {
      toast.error(
        prolongationError ||
          t("error_prolongation", { defaultValue: "Erreur lors de la demande de prolongation" })
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSubmitted) {
    return (
      <div className="min-h-screen bg-gray-50 pt-24 flex items-center justify-center">
        <Card className="max-w-lg mx-4">
          <CardContent className="p-8 text-center">
            <div className="bg-green-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">
              {t("prolongation_sent", { defaultValue: "Prolongation Demandée" })}
            </h2>
            <p className="text-slate-600 mb-6">
              {t("prolongation_sent_message", {
                defaultValue:
                  "Votre demande de prolongation a été envoyée avec succès. Vous serez notifié une fois traitée.",
              })}
            </p>
            <Button
              onClick={() => {
                setIsSubmitted(false);
                setHasValidated(false);
                setLicenseIDNumber("");
                setSelectedReservationId("");
                setNewDropoffDate("");
              }}
              className="bg-green-700 hover:bg-green-800"
            >
              {t("new_prolongation", { defaultValue: "Nouvelle demande" })}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pt-28 pb-16">
      <div className="container mx-auto px-4 max-w-3xl">
        <div className="text-center mb-10">
          <h1 className="text-3xl md:text-4xl font-bold text-slate-900 mb-3">
            {t("extension_title", { defaultValue: "Prolongation de location" })}
          </h1>
          <p className="text-slate-600">
            {t("extension_desc", {
              defaultValue: "Entrez votre numéro de permis pour prolonger votre réservation en cours.",
            })}
          </p>
        </div>

        <Card className="mb-8">
          <CardHeader>
            <CardTitle>{t("license_number", { defaultValue: "Numéro de permis" })}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row gap-3">
              <Input
                value={licenseIDNumber}
                onChange={(e) => setLicenseIDNumber(e.target.value)}
                placeholder={t("enter_license", { defaultValue: "Ex: 12345678" })}
              />
              <Button
                type="button"
                onClick={handleValidateLicense}
                disabled={userLoading || reservationLoading}
                className="bg-green-700 hover:bg-green-800"
              >
                {userLoading || reservationLoading
                  ? t("loading")
                  : t("verify", { defaultValue: "Vérifier" })}
              </Button>
            </div>
            {hasValidated && (userError || reservationError) && (
              <p className="text-red-600 text-sm mt-3">{userError || reservationError}</p>
            )}
          </CardContent>
        </Card>

        {hasValidated && reservations.length > 0 && (
          <form onSubmit={handleSubmit}>
            <Card>
              <CardHeader>
                <CardTitle>
                  {t("prolongation_details", { defaultValue: "Détails de la prolongation" })}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {user && (
                  <div className="p-4 bg-slate-50 rounded-lg text-sm">
                    <p className="font-semibold text-slate-900">{user.fullName}</p>
                    <p className="text-slate-600">{user.email} • {user.phone}</p>
                  </div>
                )}

                <div>
                  <Label>{t("select_reservation", { defaultValue: "Réservation active" })}</Label>
                  <Select value={selectedReservationId} onValueChange={setSelectedReservationId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choisir une réservation" />
                    </SelectTrigger>
                    <SelectContent>
                      {reservations.map((res) => (
                        <SelectItem key={res._id} value={res._id}>
                          {res.car?.brand} {res.car?.model} ({res.matriculation}) — Retour:{" "}
                          {format(parseDate(res.dropoffDate), "dd/MM/yyyy")}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {selectedReservation && (
                  <>
                    <div className="relative">
                      <Label>
                        {t("new_dropoff_date", { defaultValue: "Nouvelle date de retour" })}
                      </Label>
                      <div className="flex items-center gap-2 mt-1">
                        <Input
                          readOnly
                          value={newDropoffDate}
                          placeholder="YYYY-MM-DD"
                          onClick={() => !disableAllFutureDates && setShowCalendar((s) => !s)}
                          className="cursor-pointer"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          disabled={disableAllFutureDates}
                          onClick={() => setShowCalendar((s) => !s)}
                        >
                          <Calendar className="h-4 w-4" />
                        </Button>
                      </div>

                      {disableAllFutureDates && (
                        <p className="text-red-600 text-sm mt-2">
                          {t("error_no_prolongation_possible", {
                            defaultValue:
                              "Aucune prolongation possible : ce véhicule est déjà réservé dès le lendemain.",
                          })}
                        </p>
                      )}

                      {showCalendar && (
                        <div className="mt-2">
                          <AvailabilityCalendar
                            selectedDate={newDropoffDate}
                            onSelectDate={setNewDropoffDate}
                            isDateDisabled={isDateUnavailable}
                            onClose={() => setShowCalendar(false)}
                            initialMonth={parseDate(selectedReservation.dropoffDate)}
                          />
                        </div>
                      )}
                    </div>

                    {pricing && (
                      <div className="p-4 bg-green-50 border border-green-200 rounded-lg space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span>{t("additional_days", { defaultValue: "Jours supplémentaires" })}</span>
                          <span className="font-semibold">{pricing.additionalDays}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>{t("price_per_day", { defaultValue: "Tarif / jour" })}</span>
                          <span>
                            {pricing.convertedPricePerDay} {getCurrencySymbol(currency)}
                          </span>
                        </div>
                        {pricing.reduction > 0 && (
                          <div className="flex justify-between text-green-700">
                            <span>{t("discount", { defaultValue: "Réduction" })}</span>
                            <span>-{pricing.reduction}%</span>
                          </div>
                        )}
                        <div className="flex justify-between text-base font-bold text-slate-900 border-t pt-2">
                          <span>{t("total", { defaultValue: "Total" })}</span>
                          <span>
                            {pricing.convertedTotalPrice} {getCurrencySymbol(currency)}
                          </span>
                        </div>
                      </div>
                    )}

                    <Button
                      type="submit"
                      disabled={isSubmitting || disableAllFutureDates || !newDropoffDate}
                      className="w-full bg-green-700 hover:bg-green-800"
                    >
                      {isSubmitting
                        ? t("submitting", { defaultValue: "Envoi en cours..." })
                        : t("submit_prolongation", { defaultValue: "Envoyer la demande" })}
                    </Button>
                  </>
                )}
              </CardContent>
            </Card>
          </form>
        )}
      </div>
    </div>
  );
}

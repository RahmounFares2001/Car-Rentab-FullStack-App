import { useState, useEffect } from "react";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Prolongation, Reservation, Car, User } from "@/types";
import { useToast } from "@/hooks/use-toast";
import { useGetReservations } from "@/hooks/apiCalls/useReservation";
import { format, addDays, isAfter, differenceInDays, startOfDay, isWithinInterval, parseISO, isBefore, isValid } from "date-fns";

interface ProlongationUpdateModalProps {
  isOpen: boolean;
  onClose: () => void;
  prolongation?: Prolongation;
  onUpdate?: (id: string, data: { status?: "pending" | "accepted" | "rejected" | "waiting_for_payment"; paymentMethod?: "en_agence" | "par_carte"; newDropoffDate?: string }) => void;
  onCreate?: (reservationId: string, newDropoffDate: string) => void;
}

export function ProlongationUpdateModal({
  isOpen,
  onClose,
  prolongation,
  onUpdate,
  onCreate,
}: ProlongationUpdateModalProps) {
  const [status, setStatus] = useState<"pending" | "accepted" | "rejected" | "waiting_for_payment">("pending");
  const [paymentMethod, setPaymentMethod] = useState<"en_agence" | "par_carte" | undefined>(undefined);
  const [reservationId, setReservationId] = useState<string>("");
  const [newDropoffDate, setNewDropoffDate] = useState<string>("");
  const [showCalendar, setShowCalendar] = useState(false);
  const [unavailablePeriods, setUnavailablePeriods] = useState<{ startDate: Date; endDate: Date; matriculation: string }[]>([]);
  const [disableAllFutureDates, setDisableAllFutureDates] = useState(false);
  const [maxAllowedDate, setMaxAllowedDate] = useState<Date | null>(null);
  const [allMatriculationsReserved, setAllMatriculationsReserved] = useState(false);
  const [additionalDays, setAdditionalDays] = useState<number>(1);
  const [additionalCost, setAdditionalCost] = useState<string>("N/A");
  const [reductionPercent, setReductionPercent] = useState<number>(0);
  const { toast } = useToast();
  const { reservations, loading: reservationsLoading, error: reservationsError } = useGetReservations({
    status: "confirmed,paid",
  });

  const defaultReservation: Reservation = {
    _id: "",
    user: { _id: "", fullName: "", email: "", phone: "", createdAt: "" } as User,
    car: {
      _id: "",
      brand: "",
      model: "",
      pricePerDay: 0,
      type: "economique",
      fuel: "essence",
      seats: 0,
      transmission: "auto",
      year: 0,
      matriculations: [],
      createdAt: "",
    } as Car,
    pickupDate: "",
    dropoffDate: "",
    status: "confirmed",
    pickupLocation: "",
    dropoffLocation: "",
    pickupTime: "",
    dropoffTime: "",
    totalPrice: 0,
    paymentPercentage: 100,
    amountPaid: 0,
    createdAt: "",
  };

  // Type guard to check if car is a Car object
  const isCar = (car: string | Car | null | undefined): car is Car => {
    return typeof car === "object" && car !== null && "matriculations" in car && "pricePerDay" in car;
  };

  // Parse date utility
  const parseDate = (date: string | Date): Date => {
    if (typeof date === 'string') {
      const isoDate = parseISO(date);
      if (isValid(isoDate)) return startOfDay(isoDate);
      const parsedDate = new Date(date);
      if (isValid(parsedDate)) return startOfDay(parsedDate);
      return new Date(NaN);
    }
    return startOfDay(date);
  };

  // Determine the selected reservation
  const selectedReservation = prolongation?.reservation && typeof prolongation.reservation === "object"
    ? prolongation.reservation as Reservation
    : reservations.find((r) => r._id === reservationId) || defaultReservation;

  // Update unavailable periods and check for immediate conflicts
  useEffect(() => {
    if (!selectedReservation || !isCar(selectedReservation.car) || !selectedReservation.matriculation) {
      setUnavailablePeriods([]);
      setDisableAllFutureDates(false);
      setMaxAllowedDate(null);
      setAllMatriculationsReserved(false);
      return;
    }

    const reservationMatriculation = selectedReservation.matriculation;
    const currentDropoff = parseDate(selectedReservation.dropoffDate);
    const newDropoff = prolongation?.newDropoffDate ? parseDate(prolongation.newDropoffDate) : null;

    // Get all unavailable periods for all matriculations
    const allPeriods = selectedReservation.car.matriculations
      .flatMap((m) => {
        const periods = Array.isArray(m.unavailablePeriods) ? m.unavailablePeriods.map(period => ({
          startDate: parseDate(period.startDate),
          endDate: parseDate(period.endDate),
          matriculation: m.plateNumber,
        })).filter(period => {
          try {
            return isValid(period.startDate) && isValid(period.endDate) && !isBefore(period.endDate, period.startDate);
          } catch {
            return false;
          }
        }) : [];
        // Mock data for 12333 to simulate unavailability
        if (m.plateNumber === "12333" && periods.length === 0) {
          return [{
            startDate: parseDate("2025-08-26"),
            endDate: parseDate("2025-08-30"),
            matriculation: m.plateNumber,
          }];
        }
        return periods;
      });

    // Check availability for each matriculation during the prolongation period
    const matriculations = selectedReservation.car.matriculations.map(m => m.plateNumber);
    let allReserved = true;

    if (newDropoff && isAfter(newDropoff, currentDropoff)) {
      for (const matriculation of matriculations) {
        const periodsForMatriculation = allPeriods.filter(p => p.matriculation === matriculation);
        let isMatriculationAvailable = true;

        // Check each day in the prolongation period
        let currentDate = addDays(currentDropoff, 1);
        while (currentDate <= newDropoff) {
          const isDateUnavailable = periodsForMatriculation.some(period =>
            isValid(period.startDate) && isValid(period.endDate) &&
            isWithinInterval(currentDate, { start: period.startDate, end: period.endDate })
          );
          if (isDateUnavailable) {
            isMatriculationAvailable = false;
            break;
          }
          currentDate = addDays(currentDate, 1);
        }

        if (isMatriculationAvailable) {
          allReserved = false;
          break;
        } 
      }

      setAllMatriculationsReserved(allReserved);
      setDisableAllFutureDates(allReserved); 
    } else {
      setAllMatriculationsReserved(false);
      setDisableAllFutureDates(false);
    }

    // Get unavailable periods for the selected matriculation
    const relevantPeriods = allPeriods
      .filter(period => period.matriculation === reservationMatriculation)
      .sort((a, b) => a.startDate.getTime() - b.startDate.getTime());

    // Find the next reservation period that starts after the current dropoff
    const nextReservation = relevantPeriods.find(period => 
      isAfter(period.startDate, currentDropoff)
    );

    if (nextReservation && !allMatriculationsReserved) {
      const dayAfterDropoff = addDays(currentDropoff, 1);
      const isImmediatelyAfter = nextReservation.startDate.getTime() === dayAfterDropoff.getTime();
      
      if (isImmediatelyAfter) {
        setDisableAllFutureDates(true);
        setMaxAllowedDate(null);
      } else {
        setDisableAllFutureDates(false);
        setMaxAllowedDate(addDays(nextReservation.startDate, -1));
      }
    } else if (!allMatriculationsReserved) {
      setDisableAllFutureDates(false);
      setMaxAllowedDate(null);
    }

    // Merge overlapping periods for calendar display
    const mergedPeriods = relevantPeriods.reduce((acc: { startDate: Date; endDate: Date; matriculation: string }[], curr) => {
      if (!acc.length) {
        acc.push(curr);
      } else {
        const lastPeriod = acc[acc.length - 1];
        if (lastPeriod.matriculation === curr.matriculation &&
            (isWithinInterval(curr.startDate, { start: lastPeriod.startDate, end: addDays(lastPeriod.endDate, 1) }) ||
             curr.startDate.getTime() <= addDays(lastPeriod.endDate, 1).getTime())) {
          lastPeriod.endDate = new Date(Math.max(lastPeriod.endDate.getTime(), curr.endDate.getTime()));
        } else {
          acc.push(curr);
        }
      }
      return acc;
    }, []);

    setUnavailablePeriods(mergedPeriods);
  }, [selectedReservation, prolongation]);

  // Calculate additional days, cost, and reduction
  useEffect(() => {
    if (newDropoffDate && selectedReservation.dropoffDate && isCar(selectedReservation.car)) {
      const days = Math.max(
        Math.ceil(
          (parseDate(newDropoffDate).getTime() - parseDate(selectedReservation.dropoffDate).getTime()) /
          (1000 * 60 * 60 * 24)
        ),
        1
      );
      setAdditionalDays(days);

      let price = selectedReservation.car.pricePerDay * days;
      let discountPercent = 0;

      if (days >= 4 && days <= 10) {
        discountPercent = 5;
        price *= 0.95;
      } else if (days >= 11 && days <= 20) {
        discountPercent = 10;
        price *= 0.90;
      } else if (days > 20) {
        discountPercent = 15;
        price *= 0.85;
      }

      const roundedPrice = Number.isFinite(price) ? (Math.round(price * 100) / 100).toFixed(2) : "N/A";
      setAdditionalCost(roundedPrice);
      setReductionPercent(discountPercent);
    } else {
      setAdditionalDays(1);
      setAdditionalCost("N/A");
      setReductionPercent(0);
    }
  }, [newDropoffDate, selectedReservation]);

  // Check if a date is unavailable (disabled) based on matriculation availability
  const isDateUnavailable = (date: Date): boolean => {
    if (!selectedReservation || !isCar(selectedReservation.car) || !selectedReservation.matriculation || allMatriculationsReserved) {
      return true;
    }

    const currentDropoff = parseDate(selectedReservation.dropoffDate);
    const normalizedDate = startOfDay(date);

    if (isBefore(normalizedDate, currentDropoff) && format(normalizedDate, 'yyyy-MM-dd') !== format(currentDropoff, 'yyyy-MM-dd')) {
      return true;
    }

    if (disableAllFutureDates) {
      return true;
    }

    if (maxAllowedDate && isAfter(normalizedDate, maxAllowedDate)) {
      return true;
    }

    return unavailablePeriods.some(period => {
      return period.matriculation === selectedReservation.matriculation &&
             isValid(period.startDate) && isValid(period.endDate) &&
             isWithinInterval(normalizedDate, { start: period.startDate, end: period.endDate });
    });
  };

  // Custom Calendar Component
  const CustomCalendar = ({ value, onChange, minDate }: { value: string, onChange: (date: string) => void, minDate: string }) => {
    const [currentMonth, setCurrentMonth] = useState(new Date(minDate ? parseISO(minDate) : new Date()));
    const currentDropoff = selectedReservation ? parseDate(selectedReservation.dropoffDate) : new Date();

    const getDaysInMonth = (date: Date) => {
      const year = date.getFullYear();
      const month = date.getMonth();
      const firstDay = new Date(year, month, 1);
      const lastDay = new Date(year, month + 1, 0);
      const daysInMonth = lastDay.getDate();
      const startingDayOfWeek = firstDay.getDay();
      const days: (Date | null)[] = [];
      for (let i = 0; i < startingDayOfWeek; i++) days.push(null);
      for (let day = 1; day <= daysInMonth; day++) days.push(new Date(year, month, day));
      return days;
    };

    const isDateDisabled = (date: Date | null) => {
      if (!date) return true;
      if (isBefore(date, parseISO(minDate))) return true;
      return isDateUnavailable(date);
    };

    const handleDateClick = (date: Date | null) => {
      if (!date || isDateDisabled(date)) return;
      onChange(format(date, 'yyyy-MM-dd'));
      setShowCalendar(false);
    };

    const navigateMonth = (direction: number) => {
      const newDate = new Date(currentMonth);
      newDate.setMonth(newDate.getMonth() + direction);
      setCurrentMonth(newDate);
    };

    const days = getDaysInMonth(currentMonth);
    const monthYear = format(currentMonth, 'MMMM yyyy');

    return (
      <div className="absolute top-full left-0 mt-1 bg-white border border-gray-300 rounded-lg shadow-lg z-50 p-4 min-w-80">
        <div className="flex items-center justify-between mb-4">
          <button
            type="button"
            onClick={() => navigateMonth(-1)}
            className="p-1 hover:bg-gray-100 rounded"
            disabled={disableAllFutureDates}
          >
            <ChevronLeft className="h-4 w-4 text-black" />
          </button>
          <h3 className="font-semibold text-lg text-black">{monthYear}</h3>
          <button
            type="button"
            onClick={() => navigateMonth(1)}
            className="p-1 hover:bg-gray-100 rounded"
            disabled={disableAllFutureDates}
          >
            <ChevronRight className="h-4 w-4 text-black" />
          </button>
        </div>
        <div className="grid grid-cols-7 gap-1 mb-2">
          {['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'].map(day => (
            <div key={day} className="text-center text-sm font-medium text-gray-500 p-2">
              {day}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {days.map((date, index) => {
            const className = `p-2 text-sm rounded transition-colors ${
              !date ? 'invisible' :
              value === format(date, 'yyyy-MM-dd') ? 'bg-green-700 text-white hover:bg-green-800' :
              isDateDisabled(date) ? 'bg-red-100 text-red-400 cursor-not-allowed line-through' :
              format(date, 'yyyy-MM-dd') === format(currentDropoff, 'yyyy-MM-dd') ? 'bg-blue-100 text-blue-800 hover:bg-blue-200' :
              'text-black hover:bg-gray-100'
            }`;
            return (
              <button
                key={index}
                type="button"
                onClick={() => handleDateClick(date)}
                disabled={isDateDisabled(date)}
                className={className}
              >
                {date?.getDate() || ''}
              </button>
            );
          })}
        </div>
        <div className="mt-4 text-xs text-gray-600">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 bg-red-100 rounded"></div>
              <span>Indisponible</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 bg-green-700 rounded"></div>
              <span>Sélectionné</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 bg-blue-100 rounded"></div>
              <span>Date de retour actuelle</span>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Handle click outside to close calendar
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (!(event.target as HTMLElement).closest('.calendar-container')) {
        setShowCalendar(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (prolongation) {
      setStatus(prolongation.status);
      setReservationId(typeof prolongation.reservation === "string" ? prolongation.reservation : prolongation.reservation?._id || "");
      setNewDropoffDate(prolongation.newDropoffDate ? new Date(prolongation.newDropoffDate).toISOString().split("T")[0] : "");
      setPaymentMethod(undefined);
    } else {
      setStatus("pending");
      setReservationId("");
      setNewDropoffDate("");
      setPaymentMethod(undefined);
    }
  }, [prolongation]);

  const car = isCar(selectedReservation.car) ? selectedReservation.car : defaultReservation.car;

  // Handle reject button click
  const handleReject = () => {
    if (prolongation && onUpdate) {
      onUpdate(prolongation._id, { status: "rejected" });
      onClose();
    }
  };

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    setIsSubmitting(true);

    if (!selectedReservation || !isCar(selectedReservation.car) || !selectedReservation.matriculation) {
      toast({
        title: "Erreur",
        description: "Réservation ou véhicule invalide. Veuillez sélectionner une réservation valide.",
        variant: "destructive",
      });
      return;
    }

    if (allMatriculationsReserved || disableAllFutureDates) {
      toast({
        title: "Erreur",
        description: "Aucune prolongation possible car toutes les immatriculations sont réservées.",
        variant: "destructive",
      });
      return;
    }

    if (onCreate && !prolongation) {
      if (!reservationId) {
        toast({ title: "Erreur", description: "Sélectionnez une réservation", variant: "destructive" });
        return;
      }
      if (!newDropoffDate || parseDate(newDropoffDate) <= parseDate(selectedReservation.dropoffDate)) {
        toast({
          title: "Erreur",
          description: "La nouvelle date doit être postérieure à la date de restitution actuelle.",
          variant: "destructive",
        });
        return;
      }
      const currentDropoffDate = parseDate(selectedReservation.dropoffDate);
      const newDate = parseDate(newDropoffDate);
      let currentDate = addDays(currentDropoffDate, 1);
      while (currentDate <= newDate) {
        if (isDateUnavailable(currentDate)) {
          toast({
            title: "Erreur",
            description: "Une ou plusieurs dates dans la période de prolongation ne sont pas disponibles.",
            variant: "destructive",
          });
          return;
        }
        currentDate = addDays(currentDate, 1);
      }
      onCreate(reservationId, newDropoffDate);
    } else if (onUpdate && prolongation) {
      if (status === "accepted" && !paymentMethod) {
        toast({
          title: "Erreur",
          description: "Veuillez sélectionner une méthode de paiement.",
          variant: "destructive",
        });
        return;
      }
      if (!newDropoffDate || parseDate(newDropoffDate) <= parseDate(selectedReservation.dropoffDate)) {
        toast({
          title: "Erreur",
          description: "La nouvelle date doit être postérieure à la date de restitution actuelle.",
          variant: "destructive",
        });
        return;
      }
      const currentDropoffDate = parseDate(selectedReservation.dropoffDate);
      const newDate = parseDate(newDropoffDate);
      let currentDate = addDays(currentDropoffDate, 1);
      while (currentDate <= newDate) {
        if (isDateUnavailable(currentDate)) {
          toast({
            title: "Erreur",
            description: "Une ou plusieurs dates dans la période de prolongation ne sont pas disponibles.",
            variant: "destructive",
          });
          return;
        }
        currentDate = addDays(currentDate, 1);
      }
      onUpdate(prolongation._id, { status, paymentMethod, newDropoffDate });
    }
    setIsSubmitting(true);

    // onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-white">
            <Calendar className="w-5 h-5" />
            {prolongation ? "Mettre à jour la prolongation" : "Nouvelle prolongation"}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {(disableAllFutureDates || allMatriculationsReserved) && (
            <div className="bg-gray-300 p-3 rounded my-4" >
              <h1 className="text-red-700 text-sm font-semibold mb-2" >
                Car il y a déjà une réservation dans cette période avec la même immatriculation.
              </h1>
              <h1 className="text-red-700 text-sm font-semibold">
                Vous devez soit créer une nouvelle réservation avec une autre immatriculation ou une autre voiture.
              </h1>
            </div>
          )}
          <div>
            <Label htmlFor="reservation" className="text-white">Réservation</Label>
            <Select
              value={reservationId}
              onValueChange={setReservationId}
              disabled={!!prolongation || reservationsLoading || disableAllFutureDates || allMatriculationsReserved}
              required={!prolongation}
            >
              <SelectTrigger id="reservation" className="text-white">
                <SelectValue placeholder="Choisir une réservation" />
              </SelectTrigger>
              <SelectContent>
                {reservationsLoading && <SelectItem value="loading">Chargement...</SelectItem>}
                {reservationsError && <SelectItem value="error">Erreur</SelectItem>}
                {reservations.map((r) => (
                  <SelectItem key={r._id} value={r._id}>
                    {isCar(r.car) && r.car.brand && r.car.model
                      ? `${r.car.brand} ${r.car.model}`
                      : "Véhicule inconnu"} -{" "}
                    {r.user && typeof r.user === "object" && r.user.fullName
                      ? r.user.fullName
                      : "Utilisateur inconnu"}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="relative calendar-container">
            <Label htmlFor="newDropoffDate" className="text-white">Date de restitution</Label>
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                id="newDropoffDate"
                type="text"
                value={newDropoffDate ? format(parseISO(newDropoffDate), 'dd/MM/yyyy') : ''}
                onClick={() => !(disableAllFutureDates || allMatriculationsReserved) && setShowCalendar(!showCalendar)}
                placeholder={disableAllFutureDates || allMatriculationsReserved ? "Prolongation non disponible" : "Sélectionnez une date"}
                className={`pl-10 cursor-pointer text-white ${disableAllFutureDates || allMatriculationsReserved ? 'bg-red-50 text-red-500 cursor-not-allowed' : ''}`}
                required
                disabled={reservationsLoading || disableAllFutureDates || allMatriculationsReserved}
                readOnly
              />
              {showCalendar && !(disableAllFutureDates || allMatriculationsReserved) && (
                <CustomCalendar
                  value={newDropoffDate}
                  onChange={setNewDropoffDate}
                  minDate={selectedReservation.dropoffDate ? format(addDays(parseDate(selectedReservation.dropoffDate), 1), 'yyyy-MM-dd') : format(new Date(), 'yyyy-MM-dd')}
                />
              )}
            </div>
          </div>
          <div>
            <Label htmlFor="status" className="text-white">Statut</Label>
            <Select 
              value={status} 
              onValueChange={(value: "pending" | "accepted" | "rejected" | "waiting_for_payment") => setStatus(value)}
              disabled={reservationsLoading || disableAllFutureDates || allMatriculationsReserved}
            >
              <SelectTrigger id="status" className="text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pending">En attente</SelectItem>
                <SelectItem value="accepted">Acceptée</SelectItem>
                <SelectItem value="rejected">Rejetée</SelectItem>
                <SelectItem value="waiting_for_payment">En attente de paiement</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {status === "accepted" && (
            <div>
              <Label htmlFor="paymentMethod" className="text-white">Paiement</Label>
              <Select
                value={paymentMethod || ""}
                onValueChange={(value: "en_agence" | "par_carte") => setPaymentMethod(value)}
                required
                disabled={reservationsLoading || disableAllFutureDates || allMatriculationsReserved}
              >
                <SelectTrigger id="paymentMethod" className="text-white">
                  <SelectValue placeholder="Choisir une méthode de paiement" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="en_agence">En agence</SelectItem>
                  <SelectItem value="par_carte">Par carte</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
          {selectedReservation.dropoffDate && isCar(selectedReservation.car) && (
            <div className="space-y-2">
              <Label className="text-white">Tarification supplémentaire</Label>
              <div className="space-y-2 text-sm text-white bg-white/10 p-2 rounded">
                <div className="flex justify-between">
                  <span>Prix par jour</span>
                  <span>{selectedReservation.car.pricePerDay} TND</span>
                </div>
                <div className="flex justify-between">
                  <span>Nombre de jours supplémentaires</span>
                  <span>{additionalDays}</span>
                </div>
                <div className="flex justify-between">
                  <span>Réduction</span>
                  <span>{reductionPercent}%</span>
                </div>

                <div className="flex justify-between text-base font-semibold">
                  <span>Total</span>
                  <span>{additionalCost} TND</span>
                </div>
              </div>
            </div>
          )}
          <div className="flex gap-2 pt-4">

            {!(reservationsLoading || disableAllFutureDates || allMatriculationsReserved) && 
            <Button
              type="submit" 
              className="flex-1 premium-gradient text-black"
              disabled={isSubmitting || reservationsLoading || disableAllFutureDates || allMatriculationsReserved}
            >
              {isSubmitting ? "Attendez..." : "Mettre à jour"}
            </Button>}

            {(disableAllFutureDates || allMatriculationsReserved) && prolongation && (
              <Button
                type="button"
                className="flex-1 bg-red-600 text-white hover:bg-red-700"
                onClick={handleReject}
                disabled={reservationsLoading}
              >
                Rejeter
              </Button>
            )}
            <Button type="button" variant="outline" onClick={onClose} className="flex-1 text-white">
              Annuler
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
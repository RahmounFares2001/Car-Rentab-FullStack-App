import { useState, useRef, useEffect, useMemo } from "react";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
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
import { useToast } from "@/hooks/use-toast";
import {
  format,
  parseISO,
  addDays,
  isBefore,
  startOfDay,
  differenceInDays,
  isValid,
  isWithinInterval,
  isAfter,
} from "date-fns";
import { User, Car, Reservation } from "@/types";

interface ReservationUpdateModalProps {
  isOpen: boolean;
  onClose: () => void;
  reservation: Reservation;
  onUpdate: (reservation: Reservation) => void;
}

interface Matriculation {
  plateNumber: string;
  status: 'available' | 'rented' | 'maintenance';
  unavailablePeriods?: { startDate: string | Date; endDate: string | Date; reservationId?: string }[];
}

export function ReservationUpdateModal({
  isOpen,
  onClose,
  reservation,
  onUpdate,
}: ReservationUpdateModalProps) {
  const [status, setStatus] = useState<Reservation["status"]>(reservation.status);
  const [paymentPercentage, setPaymentPercentage] = useState<0 | 30 | 100>(
    reservation.paymentPercentage || 0
  );
  const [pickupLocation, setPickupLocation] = useState(reservation.pickupLocation || "");
  const [dropoffLocation, setDropoffLocation] = useState(reservation.dropoffLocation || "");
  const [pickupDate, setPickupDate] = useState(
    reservation.pickupDate
      ? format(parseISO(reservation.pickupDate), "yyyy-MM-dd")
      : ""
  );
  const [dropoffDate, setDropoffDate] = useState(
    reservation.dropoffDate
      ? format(parseISO(reservation.dropoffDate), "yyyy-MM-dd")
      : ""
  );
  const [pickupTime, setPickupTime] = useState(reservation.pickupTime);
  const [dropoffTime, setDropoffTime] = useState(reservation.dropoffTime);
  const [flightNumber, setFlightNumber] = useState(reservation.flightNumber || "");
  const [fullName, setFullName] = useState(
    typeof reservation.user === "string" ? "" : reservation.user.fullName || ""
  );
  const [carId, setCarId] = useState(
    typeof reservation.car === "string" ? reservation.car : reservation.car._id
  );
  const [matriculation, setMatriculation] = useState(reservation.matriculation || "");
  const [showPickupCalendar, setShowPickupCalendar] = useState(false);
  const [showDropoffCalendar, setShowDropoffCalendar] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [unavailablePeriods, setUnavailablePeriods] = useState<
    { startDate: string | Date; endDate: string | Date; reservationId: string }[]
  >([]);
  const [conflictMessage, setConflictMessage] = useState<string>("");
  const submissionRef = useRef(false);
  const { toast } = useToast();

  const locationOptions = [
    "Aéroport d'Alger Houari Boumediene",
    "Agence Alger Centre, Rue Didouche Mourad",
    "Agence Oran, Boulevard de l'ALN",
    "Aéroport d'Oran Ahmed Ben Bella",
    "Aéroport de Constantine Mohamed Boudiaf",
  ];

  const parseDate = (date: string | Date): Date => {
    if (typeof date === "string") {
      const isoDate = parseISO(date);
      if (isValid(isoDate)) {
        return startOfDay(isoDate);
      }
      const parsedDate = new Date(date);
      if (isValid(parsedDate)) {
        return startOfDay(parsedDate);
      }
      return new Date(NaN);
    }
    return startOfDay(date);
  };

  const formatDateUTC = (date: string): string => {
    try {
      const parsedDate = parseISO(date);
      if (!isValid(parsedDate)) return "";
      const year = parsedDate.getFullYear();
      const month = String(parsedDate.getMonth() + 1).padStart(2, '0');
      const day = String(parsedDate.getDate()).padStart(2, '0');
      return `${day}/${month}/${year}`;
    } catch {
      return "";
    }
  };

  const toLocalDateISO = (dateString: string): string => {
    try {
      const isoDateString = `${dateString}T00:00:00.000Z`;
      const date = new Date(isoDateString);
      if (!isValid(date)) return "";
      return date.toISOString();
    } catch {
      return "";
    }
  };

  const selectedCar = useMemo((): Car => {
    return typeof reservation.car === "string"
      ? {
          _id: reservation.car,
          brand: "Véhicule",
          model: "inconnu",
          pricePerDay: 0,
          type: "economique",
          fuel: "essence",
          seats: 0,
          transmission: "manuelle",
          year: 0,
          matriculations: [],
          createdAt: new Date().toISOString(),
        }
      : {
          ...reservation.car,
          type: reservation.car.type || "economique",
          fuel: reservation.car.fuel || "essence",
          seats: reservation.car.seats || 0,
          transmission: reservation.car.transmission || "manuelle",
          year: reservation.car.year || 0,
          matriculations: reservation.car.matriculations || [],
          createdAt: reservation.car.createdAt || new Date().toISOString(),
        };
  }, [reservation.car]);

  const allMatriculations = useMemo((): Matriculation[] => {
    return (selectedCar.matriculations || []).filter((m) => m.status !== 'maintenance');
  }, [selectedCar]);

  const availableMatriculations = useMemo((): Matriculation[] => {
    const matriculations: Matriculation[] = selectedCar.matriculations || [];
    const start = pickupDate ? parseISO(pickupDate) : null;
    const end = dropoffDate ? parseISO(dropoffDate) : null;

    const filteredMatriculations = matriculations.filter((m) => m.status !== 'maintenance');

    if (!start || !end || !isValid(start) || !isValid(end) || isBefore(end, start)) {
      return filteredMatriculations;
    }

    const availableFiltered = filteredMatriculations.filter((m) => {
      if (!m.unavailablePeriods || m.unavailablePeriods.length === 0) {
        return true;
      }
      const hasOverlap = m.unavailablePeriods.some((period) => {
        try {
          const periodStart = parseDate(period.startDate);
          const periodEnd = parseDate(period.endDate);
          return (
            isValid(periodStart) &&
            isValid(periodEnd) &&
            start < addDays(periodEnd, 1) && // End date is exclusive
            end > periodStart &&
            period.reservationId !== reservation._id
          );
        } catch {
          return false;
        }
      });
      return !hasOverlap;
    });

    return availableFiltered;
  }, [selectedCar, pickupDate, dropoffDate, reservation._id]);

  useEffect(() => {
    if (!carId || !matriculation) {
      setUnavailablePeriods([]);
      setConflictMessage("");
      return;
    }

    try {
      const selectedMatriculation = selectedCar.matriculations?.find(
        (m: Matriculation) => m.plateNumber === matriculation
      );

      if (!selectedMatriculation) {
        setUnavailablePeriods([]);
        setConflictMessage("");
        toast({
          title: "Erreur",
          description: "Immatriculation non trouvée pour ce véhicule",
          variant: "destructive",
        });
        setMatriculation("");
        return;
      }

      if (selectedMatriculation.status === 'maintenance') {
        setConflictMessage("");
        toast({
          title: "Erreur",
          description: "L'immatriculation sélectionnée est en maintenance et ne peut pas être utilisée",
          variant: "destructive",
        });
        setMatriculation("");
        return;
      }

      const validPeriods = Array.isArray(selectedMatriculation.unavailablePeriods)
        ? selectedMatriculation.unavailablePeriods.filter((period) => {
            try {
              const start = parseDate(period.startDate);
              const end = parseDate(period.endDate);
              return (
                isValid(start) &&
                isValid(end) &&
                !isBefore(end, start) &&
                period.reservationId !== reservation._id
              );
            } catch (error) {
              console.error("Error validating period:", error);
              return false;
            }
          })
        : [];

      setUnavailablePeriods(validPeriods);

      const today = startOfDay(new Date());
      let earliestAvailableDate = today;

      if (validPeriods.length > 0) {
        const latestEndDate = validPeriods.reduce((latest, period) => {
          const endDate = parseDate(period.endDate);
          return isAfter(endDate, latest) ? endDate : latest;
        }, today);
        earliestAvailableDate = startOfDay(latestEndDate); // Do not add an extra day
      }

      const originalPickup = reservation.pickupDate
        ? format(parseISO(reservation.pickupDate), "yyyy-MM-dd")
        : "";
      const originalDropoff = reservation.dropoffDate
        ? format(parseISO(reservation.dropoffDate), "yyyy-MM-dd")
        : "";
      const start = originalPickup ? parseISO(originalPickup) : null;
      const end = originalDropoff ? parseISO(originalDropoff) : null;

      if (start && end && isValid(start) && isValid(end) && !isBefore(end, start)) {
        const hasConflict = validPeriods.some((period) => {
          try {
            const periodStart = parseDate(period.startDate);
            const periodEnd = parseDate(period.endDate);
            return (
              isValid(periodStart) &&
              isValid(periodEnd) &&
              start < addDays(periodEnd, 1) && // End date is exclusive
              end > periodStart &&
              period.reservationId !== reservation._id
            );
          } catch {
            return false;
          }
        });

        if (hasConflict) {
          const conflictPeriod = validPeriods.find((period) => {
            try {
              const periodStart = parseDate(period.startDate);
              const periodEnd = parseDate(period.endDate);
              return (
                isValid(periodStart) &&
                isValid(periodEnd) &&
                start < addDays(periodEnd, 1) &&
                end > periodStart &&
                period.reservationId !== reservation._id
              );
            } catch {
              return false;
            }
          });
          if (conflictPeriod) {
            const periodStart = parseDate(conflictPeriod.startDate);
            const periodEnd = parseDate(conflictPeriod.endDate);
            setConflictMessage(
              `Cette immatriculation est réservée par une autre réservation du ${formatDateUTC(
                periodStart.toISOString()
              )} au ${formatDateUTC(periodEnd.toISOString())}. Veuillez choisir une autre immatriculation ou modifier les dates.`
            );
            setPickupDate("");
            setDropoffDate("");
          } else {
            setConflictMessage("");
            setPickupDate(originalPickup);
            setDropoffDate(originalDropoff);
          }
        } else {
          setConflictMessage("");
          setPickupDate(originalPickup);
          setDropoffDate(originalDropoff);
        }
      } else {
        setConflictMessage("");
        if (isBefore(parseISO(originalPickup), earliestAvailableDate)) {
          setPickupDate(format(earliestAvailableDate, "yyyy-MM-dd"));
          setDropoffDate("");
          if (validPeriods.length > 0) {
            const lastPeriod = validPeriods[validPeriods.length - 1];
            const lastEndDate = parseDate(lastPeriod.endDate);
            toast({
              title: "Info",
              description: `Dates indisponibles jusqu'au ${format(lastEndDate, 'dd/MM/yyyy')}. Choisissez une date de prise en charge à partir du ${format(earliestAvailableDate, 'dd/MM/yyyy')}.`,
            });
          }
        } else {
          setPickupDate(originalPickup);
          setDropoffDate(originalDropoff);
        }
      }
    } catch (error) {
      console.error("Error processing matriculation data:", error);
      toast({
        title: "Erreur",
        description: "Erreur lors du chargement des données d'immatriculation",
        variant: "destructive",
      });
      setUnavailablePeriods([]);
      setConflictMessage("");
    }
  }, [carId, matriculation, selectedCar, reservation, toast]);

  useEffect(() => {
    if (!matriculation && reservation.matriculation) {
      const currentMatriculation = selectedCar.matriculations?.find(
        (m) => m.plateNumber === reservation.matriculation
      );
      if (currentMatriculation && currentMatriculation.status !== 'maintenance') {
        setMatriculation(reservation.matriculation);
      }
    }
  }, [reservation.matriculation, matriculation, selectedCar]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (!(event.target as HTMLElement).closest(".calendar-container")) {
        setShowPickupCalendar(false);
        setShowDropoffCalendar(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const isDateUnavailable = (date: Date, isDropoff: boolean = false): boolean => {
    if (!carId || !matriculation || !isValid(date)) return true;
    const dateStart = startOfDay(date);
    const today = startOfDay(new Date());

    if (isBefore(dateStart, today) && format(dateStart, "yyyy-MM-dd") !== format(today, "yyyy-MM-dd")) {
      return true;
    }

    if (unavailablePeriods.length === 0) return false;

    return unavailablePeriods.some((period) => {
      try {
        const periodStart = parseDate(period.startDate);
        const periodEnd = parseDate(period.endDate);
        if (!isValid(periodStart) || !isValid(periodEnd)) {
          return false;
        }
        return (
          period.reservationId !== reservation._id &&
          isWithinInterval(dateStart, {
            start: periodStart,
            end: periodEnd,
          })
        );
      } catch (error) {
        console.error("Error checking date availability:", error);
        return false;
      }
    });
  };

  const CustomCalendar = ({
    value,
    onChange,
    minDate,
    isDropoff = false,
    onClose,
  }: {
    value: string;
    onChange: (date: string) => void;
    minDate?: string;
    isDropoff?: boolean;
    onClose: () => void;
  }) => {
    const [currentMonth, setCurrentMonth] = useState(
      minDate ? parseISO(minDate) : new Date()
    );
    const today = startOfDay(new Date());

    const getDaysInMonth = (date: Date) => {
      const year = date.getFullYear();
      const month = date.getMonth();
      const firstDay = new Date(year, month, 1);
      const lastDay = new Date(year, month + 1, 0);
      const daysInMonth = lastDay.getDate();
      const startingDayOfWeek = firstDay.getDay();

      const days: (Date | null)[] = [];
      for (let i = 0; i < startingDayOfWeek; i++) {
        days.push(null);
      }
      for (let day = 1; day <= daysInMonth; day++) {
        days.push(new Date(year, month, day));
      }
      return days;
    };

    const isDateDisabled = (date: Date | null) => {
      if (!date) return true;
      const dateStart = startOfDay(date);
      if (isBefore(dateStart, today) && format(dateStart, "yyyy-MM-dd") !== format(today, "yyyy-MM-dd")) {
        return true;
      }
      if (minDate && isBefore(dateStart, parseISO(minDate))) {
        return true;
      }
      return isDateUnavailable(dateStart, isDropoff);
    };

    const handleDateClick = (date: Date | null) => {
      if (!date || isDateDisabled(date)) return;
      const dateStr = format(date, "yyyy-MM-dd");
      onChange(dateStr);
      onClose();
    };

    const navigateMonth = (direction: number) => {
      const newDate = new Date(currentMonth);
      newDate.setMonth(newDate.getMonth() + direction);
      setCurrentMonth(newDate);
    };

    const days = getDaysInMonth(currentMonth);
    const monthYear = format(currentMonth, "MMMM yyyy");

    return (
      <div className="absolute top-full left-0 mt-1 bg-white border border-gray-300 rounded-lg shadow-lg z-50 p-4 min-w-80">
        <div className="flex items-center justify-between mb-4">
          <button
            type="button"
            onClick={() => navigateMonth(-1)}
            className="p-1 hover:bg-gray-100 rounded"
          >
            <ChevronLeft className="h-4 w-4 text-black" />
          </button>
          <h3 className="font-semibold text-lg text-black">{monthYear}</h3>
          <button
            type="button"
            onClick={() => navigateMonth(1)}
            className="p-1 hover:bg-gray-100 rounded"
          >
            <ChevronRight className="h-4 w-4 text-black" />
          </button>
        </div>
        <div className="grid grid-cols-7 gap-1 mb-2">
          {["Dim", "Lun", "Mar", "Mer", "Jeu", "Ven", "Sam"].map((day) => (
            <div key={day} className="text-center text-sm font-medium text-gray-500 p-2">
              {day}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {days.map((date, index) => {
            const className = `p-2 text-sm rounded transition-colors ${
              !date
                ? "invisible"
                : value === format(date, "yyyy-MM-dd")
                ? "bg-green-700 text-white hover:bg-green-800"
                : isDateDisabled(date)
                ? "bg-red-100 text-red-400 cursor-not-allowed line-through"
                : format(date, "yyyy-MM-dd") === format(today, "yyyy-MM-dd")
                ? "bg-blue-100 text-blue-800 hover:bg-blue-200"
                : "text-black hover:bg-gray-100"
            }`;
            return (
              <button
                key={index}
                type="button"
                onClick={() => handleDateClick(date)}
                disabled={isDateDisabled(date)}
                className={className}
              >
                {date?.getDate() || ""}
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
              <span>Aujourd'hui</span>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const handleDateChange = (field: string, value: string) => {
    if (!matriculation) {
      toast({
        title: "Erreur",
        description: "Veuillez d'abord sélectionner une immatriculation",
        variant: "destructive",
      });
      return;
    }

    try {
      if (field === "pickupDate") {
        const pickup = parseISO(value);
        if (!isValid(pickup)) {
          toast({
            title: "Erreur",
            description: "La date de prise en charge n'est pas valide",
            variant: "destructive",
          });
          return;
        }
        if (isDateUnavailable(pickup, false)) {
          toast({
            title: "Erreur",
            description: "Cette date n'est pas disponible pour l'immatriculation sélectionnée",
            variant: "destructive",
          });
          return;
        }
        setPickupDate(value);
        if (dropoffDate) {
          const dropoff = parseISO(dropoffDate);
          if (!isValid(dropoff) || isBefore(dropoff, pickup) || differenceInDays(dropoff, pickup) < 1) {
            setDropoffDate("");
            toast({
              title: "Erreur",
              description: "Veuillez choisir une date de retour postérieure",
              variant: "destructive",
            });
          } else {
            const start = parseISO(value);
            const end = parseISO(dropoffDate);
            const hasConflict = unavailablePeriods.some((period) => {
              try {
                const periodStart = parseDate(period.startDate);
                const periodEnd = parseDate(period.endDate);
                return (
                  isValid(periodStart) &&
                  isValid(periodEnd) &&
                  start < addDays(periodEnd, 1) &&
                  end > periodStart &&
                  period.reservationId !== reservation._id
                );
              } catch {
                return false;
              }
            });
            if (hasConflict) {
              const conflictPeriod = unavailablePeriods.find((period) => {
                try {
                  const periodStart = parseDate(period.startDate);
                  const periodEnd = parseDate(period.endDate);
                  return (
                    isValid(periodStart) &&
                    isValid(periodEnd) &&
                    start < addDays(periodEnd, 1) &&
                    end > periodStart &&
                    period.reservationId !== reservation._id
                  );
                } catch {
                  return false;
                }
              });
              if (conflictPeriod) {
                const periodStart = parseDate(conflictPeriod.startDate);
                const periodEnd = parseDate(conflictPeriod.endDate);
                setConflictMessage(
                  `Cette immatriculation est réservée par une autre réservation du ${formatDateUTC(
                    periodStart.toISOString()
                  )} au ${formatDateUTC(periodEnd.toISOString())}. Veuillez choisir une autre immatriculation ou modifier les dates.`
                );
                setPickupDate("");
                setDropoffDate("");
              }
            } else {
              setConflictMessage("");
            }
          }
        }
      }

      if (field === "dropoffDate" && pickupDate) {
        const pickup = parseISO(pickupDate);
        const dropoff = parseISO(value);
        if (!isValid(pickup) || !isValid(dropoff)) {
          toast({
            title: "Erreur",
            description: "Les dates sélectionnées ne sont pas valides",
            variant: "destructive",
          });
          setDropoffDate("");
          return;
        }
        if (isBefore(dropoff, pickup)) {
          toast({
            title: "Erreur",
            description: "La date de retour doit être postérieure à la date de prise en charge",
            variant: "destructive",
          });
          setDropoffDate("");
          return;
        }
        if (differenceInDays(dropoff, pickup) < 1) {
          toast({
            title: "Erreur",
            description: "La période de réservation doit être d'au moins 1 jour",
            variant: "destructive",
          });
          setDropoffDate("");
          return;
        }
        if (isDateUnavailable(dropoff, true)) {
          toast({
            title: "Erreur",
            description: "Cette date n'est pas disponible pour l'immatriculation sélectionnée",
            variant: "destructive",
          });
          setDropoffDate("");
          return;
        }
        setDropoffDate(value);
        const start = parseISO(pickupDate);
        const end = parseISO(value);
        const hasConflict = unavailablePeriods.some((period) => {
          try {
            const periodStart = parseDate(period.startDate);
            const periodEnd = parseDate(period.endDate);
            return (
              isValid(periodStart) &&
              isValid(periodEnd) &&
              start < addDays(periodEnd, 1) &&
              end > periodStart &&
              period.reservationId !== reservation._id
            );
          } catch {
            return false;
          }
        });
        if (hasConflict) {
          const conflictPeriod = unavailablePeriods.find((period) => {
            try {
              const periodStart = parseDate(period.startDate);
              const periodEnd = parseDate(period.endDate);
              return (
                isValid(periodStart) &&
                isValid(periodEnd) &&
                start < addDays(periodEnd, 1) &&
                end > periodStart &&
                period.reservationId !== reservation._id
              );
            } catch {
              return false;
            }
          });
          if (conflictPeriod) {
            const periodStart = parseDate(conflictPeriod.startDate);
            const periodEnd = parseDate(conflictPeriod.endDate);
            setConflictMessage(
              `Cette immatriculation est réservée par une autre réservation du ${formatDateUTC(
                periodStart.toISOString()
              )} au ${formatDateUTC(periodEnd.toISOString())}. Veuillez choisir une autre immatriculation ou modifier les dates.`
            );
            setPickupDate("");
            setDropoffDate("");
          }
        } else {
          setConflictMessage("");
        }
      }
    } catch (error) {
      console.error("Error in handleDateChange:", error);
      toast({
        title: "Erreur",
        description: "Erreur lors de la validation des dates",
        variant: "destructive",
      });
      if (field === "dropoffDate") {
        setDropoffDate("");
      } else {
        setPickupDate("");
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || submissionRef.current) return;
    submissionRef.current = true;
    setIsSubmitting(true);

    try {
      const today = startOfDay(new Date());
      if (pickupDate && parseISO(pickupDate) < today) {
        toast({
          title: "Erreur",
          description: "La date de prise en charge ne peut pas être dans le passé",
          variant: "destructive",
        });
        return;
      }

      if (!pickupLocation || !dropoffLocation) {
        toast({
          title: "Erreur",
          description: "Les lieux de prise en charge et de restitution doivent être sélectionnés",
          variant: "destructive",
        });
        return;
      }

      if (!fullName.trim()) {
        toast({
          title: "Erreur",
          description: "Le nom complet est requis",
          variant: "destructive",
        });
        return;
      }

      if (!carId) {
        toast({
          title: "Erreur",
          description: "Un véhicule doit être sélectionné",
          variant: "destructive",
        });
        return;
      }

      if (!matriculation) {
        toast({
          title: "Erreur",
          description: "Une immatriculation doit être sélectionnée",
          variant: "destructive",
        });
        return;
      }

      if (pickupDate && dropoffDate) {
        const pickup = parseISO(pickupDate);
        const dropoff = parseISO(dropoffDate);
        if (!isValid(pickup) || !isValid(dropoff)) {
          toast({
            title: "Erreur",
            description: "Les dates sélectionnées ne sont pas valides",
            variant: "destructive",
          });
          return;
        }
        if (isBefore(dropoff, pickup)) {
          toast({
            title: "Erreur",
            description: "La date de retour doit être postérieure à la date de prise en charge",
            variant: "destructive",
          });
          return;
        }
        if (differenceInDays(dropoff, pickup) < 1) {
          toast({
            title: "Erreur",
            description: "La période de réservation doit être d'au moins 1 jour",
            variant: "destructive",
          });
          return;
        }

        if (
          matriculation !== reservation.matriculation ||
          carId !== (typeof reservation.car === "string" ? reservation.car : reservation.car._id) ||
          pickupDate !== format(parseISO(reservation.pickupDate), "yyyy-MM-dd") ||
          dropoffDate !== format(parseISO(reservation.dropoffDate), "yyyy-MM-dd")
        ) {
          const selectedMatriculation = selectedCar.matriculations.find(
            (m) => m.plateNumber === matriculation
          );
          if (!selectedMatriculation) {
            toast({
              title: "Erreur",
              description: "L'immatriculation sélectionnée n'est pas valide pour ce véhicule",
              variant: "destructive",
            });
            return;
          }
          if (selectedMatriculation.status === 'maintenance') {
            toast({
              title: "Erreur",
              description: "L'immatriculation sélectionnée est en maintenance et ne peut pas être utilisée",
              variant: "destructive",
            });
            return;
          }
          const unavailablePeriods = Array.isArray(selectedMatriculation.unavailablePeriods)
            ? selectedMatriculation.unavailablePeriods.filter(
                (p) => p.reservationId !== reservation._id
              )
            : [];
          if (unavailablePeriods.length > 0) {
            const hasOverlap = unavailablePeriods.some((period) => {
              try {
                const periodStart = parseDate(period.startDate);
                const periodEnd = parseDate(period.endDate);
                return (
                  isValid(periodStart) &&
                  isValid(periodEnd) &&
                  pickup < addDays(periodEnd, 1) &&
                  dropoff > periodStart
                );
              } catch {
                return false;
              }
            });
            if (hasOverlap) {
              toast({
                title: "Erreur",
                description: "L'immatriculation sélectionnée n'est pas disponible pour les dates choisies",
                variant: "destructive",
              });
              return;
            }
          }
        }
      }

      if ((status === "paid" || status === "confirmed") && !paymentPercentage) {
        toast({
          title: "Erreur",
          description: "Le pourcentage de paiement est requis pour les statuts 'Payée' ou 'Confirmée'",
          variant: "destructive",
        });
        return;
      }

      const duration =
        pickupDate && dropoffDate
          ? Math.max(1, differenceInDays(parseISO(dropoffDate), parseISO(pickupDate)))
          : 1;

      let totalPrice = reservation.totalPrice;
      if (selectedCar && selectedCar.pricePerDay && Number.isFinite(selectedCar.pricePerDay) && duration > 0) {
        let price = selectedCar.pricePerDay * duration;
        let discountPercent = 0;

        if (duration >= 4 && duration <= 10) {
          discountPercent = 5;
          price *= 0.95;
        } else if (duration >= 11 && duration <= 20) {
          discountPercent = 10;
          price *= 0.90;
        } else if (duration > 20) {
          discountPercent = 15;
          price *= 0.85;
        }

        totalPrice = Number.isFinite(price) ? Math.round(price * 100) / 100 : reservation.totalPrice;
      }

      const updatedReservation: Reservation = {
        ...reservation,
        status,
        paymentPercentage: (status === "paid" || status === "confirmed") ? paymentPercentage : 0,
        pickupLocation,
        dropoffLocation,
        pickupDate: pickupDate ? toLocalDateISO(pickupDate) : reservation.pickupDate,
        dropoffDate: dropoffDate ? toLocalDateISO(dropoffDate) : reservation.dropoffDate,
        pickupTime,
        dropoffTime,
        flightNumber: flightNumber || undefined,
        user: {
          _id: typeof reservation.user === "string" ? reservation.user : reservation.user._id,
          fullName,
        } as User,
        car: carId,
        matriculation,
        totalPrice,
        amountPaid:
          (status === "paid" || status === "confirmed") && paymentPercentage
            ? (totalPrice * paymentPercentage) / 100
            : reservation.amountPaid,
      };

      await onUpdate(updatedReservation);
      toast({
        title: "Succès",
        description: "Réservation mise à jour avec succès",
      });
      onClose();
    } catch (error: any) {
      console.error("Submission error:", error);
      toast({
        title: "Erreur",
        description: "Erreur lors de la mise à jour de la réservation",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
      submissionRef.current = false;
    }
  };

  const minDropoffDate = pickupDate
    ? format(addDays(parseISO(pickupDate), 1), "yyyy-MM-dd")
    : undefined;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-foreground">
            <Calendar className="w-5 h-5 text-primary" />
            Mettre à jour la réservation
          </DialogTitle>
          <DialogDescription>
            Modifier les détails de la réservation
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {conflictMessage && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative" role="alert">
              <span className="block sm:inline">{conflictMessage}</span>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="fullName" className="text-sm font-medium text-foreground">
              Nom du client
            </Label>
            <Input
              id="fullName"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Entrez le nom complet"
              required
              disabled={isSubmitting}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="car" className="text-sm font-medium text-foreground">
              Véhicule
            </Label>
            <Select
              value={carId}
              onValueChange={(value) => {
                setCarId(value);
                setMatriculation("");
                setPickupDate("");
                setDropoffDate("");
                setConflictMessage("");
              }}
              required
              disabled={isSubmitting}
            >
              <SelectTrigger>
                <SelectValue placeholder="Sélectionner un véhicule" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={selectedCar._id}>
                  {selectedCar.brand} {selectedCar.model} - {selectedCar.pricePerDay} TND/jour
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="matriculation" className="text-sm font-medium text-foreground">
              Immatriculation
            </Label>
            <Select
              value={matriculation}
              onValueChange={(value) => {
                setMatriculation(value);
                setPickupDate("");
                setDropoffDate("");
                setConflictMessage("");
              }}
              required
              disabled={isSubmitting || !carId}
            >
              <SelectTrigger>
                <SelectValue placeholder="Sélectionner une immatriculation" />
              </SelectTrigger>
              <SelectContent>
                {allMatriculations.length === 0 && (
                  <SelectItem value="none">Aucune immatriculation disponible</SelectItem>
                )}
                {allMatriculations.map((m) => {
                  const isAvailable = availableMatriculations.some(
                    (am) => am.plateNumber === m.plateNumber
                  );
                  return (
                    <SelectItem key={m.plateNumber} value={m.plateNumber}>
                      {m.plateNumber}{" "}
                      {m.plateNumber === reservation.matriculation
                        ? "(Actuelle)"
                        : !isAvailable
                        ? "(Réservé)"
                        : m.status === "rented"
                        ? "(Loué actuellement)"
                        : ""}
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="pickupDate" className="text-sm font-medium text-foreground">
              Date de prise en charge
            </Label>
            <div className="relative calendar-container">
              <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 z-10 text-gray-400" />
              <Input
                id="pickupDate"
                type="text"
                value={pickupDate ? formatDateUTC(pickupDate) : ""}
                onClick={() => {
                  if (!carId) {
                    toast({
                      title: "Erreur",
                      description: "Veuillez d'abord sélectionner un véhicule",
                      variant: "destructive",
                    });
                    return;
                  }
                  if (!matriculation) {
                    toast({
                      title: "Erreur",
                      description: "Veuillez d'abord sélectionner une immatriculation",
                      variant: "destructive",
                    });
                    return;
                  }
                  setShowPickupCalendar(!showPickupCalendar);
                  setShowDropoffCalendar(false);
                }}
                placeholder="Sélectionnez une date"
                className="pl-10 cursor-pointer text-white bg-background"
                required
                disabled={isSubmitting || !carId || !matriculation}
                readOnly
              />
              {showPickupCalendar && (
                <CustomCalendar
                  value={pickupDate}
                  onChange={(date) => handleDateChange("pickupDate", date)}
                  minDate={format(new Date(), "yyyy-MM-dd")}
                  onClose={() => setShowPickupCalendar(false)}
                />
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="dropoffDate" className="text-sm font-medium text-foreground">
              Date de restitution
            </Label>
            <div className="relative calendar-container">
              <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 z-10 text-gray-400" />
              <Input
                id="dropoffDate"
                type="text"
                value={dropoffDate ? formatDateUTC(dropoffDate) : ""}
                onClick={() => {
                  if (!carId) {
                    toast({
                      title: "Erreur",
                      description: "Veuillez d'abord sélectionner un véhicule",
                      variant: "destructive",
                    });
                    return;
                  }
                  if (!matriculation) {
                    toast({
                      title: "Erreur",
                      description: "Veuillez d'abord sélectionner une immatriculation",
                      variant: "destructive",
                    });
                    return;
                  }
                  if (!pickupDate) {
                    toast({
                      title: "Erreur",
                      description: "Veuillez d'abord sélectionner la date de prise en charge",
                      variant: "destructive",
                    });
                    return;
                  }
                  setShowDropoffCalendar(!showDropoffCalendar);
                  setShowPickupCalendar(false);
                }}
                placeholder="Sélectionnez une date"
                className="pl-10 cursor-pointer text-white bg-background"
                required
                disabled={isSubmitting || !pickupDate || !carId || !matriculation}
                readOnly
              />
              {showDropoffCalendar && pickupDate && (
                <CustomCalendar
                  value={dropoffDate}
                  onChange={(date) => handleDateChange("dropoffDate", date)}
                  minDate={minDropoffDate}
                  isDropoff={true}
                  onClose={() => setShowDropoffCalendar(false)}
                />
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="status" className="text-sm font-medium text-foreground">
              Statut
            </Label>
            <Select
              value={status}
              onValueChange={(value: Reservation["status"]) => setStatus(value)}
              disabled={isSubmitting}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pending">En attente</SelectItem>
                <SelectItem value="confirmed">Confirmée</SelectItem>
                <SelectItem value="rejected">Rejetée</SelectItem>
                <SelectItem value="cancelled">Annulée</SelectItem>
                <SelectItem value="paid">Payée</SelectItem>
                <SelectItem value="completed">Terminée</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {(status === "paid" || status === "confirmed") && (
            <div className="space-y-2">
              <Label htmlFor="paymentPercentage" className="text-sm font-medium text-foreground">
                Pourcentage de paiement
              </Label>
              <Select
                value={paymentPercentage.toString()}
                onValueChange={(value) => setPaymentPercentage(Number(value) as 0 | 30 | 100)}
                required
                disabled={isSubmitting}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner le pourcentage" />
                </SelectTrigger>
                <SelectContent>
                  {/* <SelectItem value="0">0%</SelectItem> */}
                  <SelectItem value="30">30%</SelectItem>
                  <SelectItem value="100">100%</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="pickupLocation" className="text-sm font-medium text-foreground">
              Lieu de prise en charge
            </Label>
            <Select value={pickupLocation} onValueChange={setPickupLocation} required disabled={isSubmitting}>
              <SelectTrigger>
                <SelectValue placeholder="Sélectionner un lieu de prise en charge" />
              </SelectTrigger>
              <SelectContent>
                {locationOptions.map((location) => (
                  <SelectItem key={location} value={location}>
                    {location}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="dropoffLocation" className="text-sm font-medium text-foreground">
              Lieu de restitution
            </Label>
            <Select value={dropoffLocation} onValueChange={setDropoffLocation} required disabled={isSubmitting}>
              <SelectTrigger>
                <SelectValue placeholder="Sélectionner un lieu de restitution" />
              </SelectTrigger>
              <SelectContent>
                {locationOptions.map((location) => (
                  <SelectItem key={location} value={location}>
                    {location}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="pickupTime" className="text-sm font-medium text-foreground">
                Heure de prise en charge
              </Label>
              <Input
                id="pickupTime"
                type="time"
                value={pickupTime}
                onChange={(e) => setPickupTime(e.target.value)}
                required
                disabled={isSubmitting}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="dropoffTime" className="text-sm font-medium text-foreground">
                Heure de restitution
              </Label>
              <Input
                id="dropoffTime"
                type="time"
                value={dropoffTime}
                onChange={(e) => setDropoffTime(e.target.value)}
                required
                disabled={isSubmitting}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="flightNumber" className="text-sm font-medium text-foreground">
              Numéro de vol (optionnel)
            </Label>
            <Input
              id="flightNumber"
              type="text"
              value={flightNumber}
              onChange={(e) => setFlightNumber(e.target.value)}
              placeholder="Entrez le numéro de vol"
              disabled={isSubmitting}
            />
          </div>

          {pickupDate && dropoffDate && selectedCar && selectedCar.pricePerDay && Number.isFinite(selectedCar.pricePerDay) && (
            <div className="space-y-2">
              <Label className="text-sm font-medium text-foreground">Tarification (TND)</Label>
              <div className="space-y-2 text-sm text-foreground bg-background/10 p-2 rounded">
                <div className="flex justify-between">
                  <span>Prix par jour</span>
                  <span>{selectedCar.pricePerDay} TND</span>
                </div>
                <div className="flex justify-between">
                  <span>Durée</span>
                  <span>{differenceInDays(parseISO(dropoffDate), parseISO(pickupDate))} jour{differenceInDays(parseISO(dropoffDate), parseISO(pickupDate)) > 1 ? "s" : ""}</span>
                </div>
                <div className="flex justify-between">
                  <span>Réduction</span>
                  <span>
                    {differenceInDays(parseISO(dropoffDate), parseISO(pickupDate)) >= 4 && differenceInDays(parseISO(dropoffDate), parseISO(pickupDate)) <= 10
                      ? "5%"
                      : differenceInDays(parseISO(dropoffDate), parseISO(pickupDate)) >= 11 && differenceInDays(parseISO(dropoffDate), parseISO(pickupDate)) <= 20
                      ? "10%"
                      : differenceInDays(parseISO(dropoffDate), parseISO(pickupDate)) > 20
                      ? "15%"
                      : "0%"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Montant de la réduction</span>
                  <span>
                    {differenceInDays(parseISO(dropoffDate), parseISO(pickupDate)) >= 4 && differenceInDays(parseISO(dropoffDate), parseISO(pickupDate)) <= 10
                      ? ((selectedCar.pricePerDay * differenceInDays(parseISO(dropoffDate), parseISO(pickupDate)) * 5) / 100).toFixed(2)
                      : differenceInDays(parseISO(dropoffDate), parseISO(pickupDate)) >= 11 && differenceInDays(parseISO(dropoffDate), parseISO(pickupDate)) <= 20
                      ? ((selectedCar.pricePerDay * differenceInDays(parseISO(dropoffDate), parseISO(pickupDate)) * 10) / 100).toFixed(2)
                      : differenceInDays(parseISO(dropoffDate), parseISO(pickupDate)) > 20
                      ? ((selectedCar.pricePerDay * differenceInDays(parseISO(dropoffDate), parseISO(pickupDate)) * 15) / 100).toFixed(2)
                      : "0.00"} TND
                  </span>
                </div>
                <div className="flex justify-between text-base font-semibold">
                  <span>Total</span>
                  <span>{(differenceInDays(parseISO(dropoffDate), parseISO(pickupDate)) >= 4 && differenceInDays(parseISO(dropoffDate), parseISO(pickupDate)) <= 10
                    ? selectedCar.pricePerDay * differenceInDays(parseISO(dropoffDate), parseISO(pickupDate)) * 0.95
                    : differenceInDays(parseISO(dropoffDate), parseISO(pickupDate)) >= 11 && differenceInDays(parseISO(dropoffDate), parseISO(pickupDate)) <= 20
                    ? selectedCar.pricePerDay * differenceInDays(parseISO(dropoffDate), parseISO(pickupDate)) * 0.90
                    : differenceInDays(parseISO(dropoffDate), parseISO(pickupDate)) > 20
                    ? selectedCar.pricePerDay * differenceInDays(parseISO(dropoffDate), parseISO(pickupDate)) * 0.85
                    : selectedCar.pricePerDay * differenceInDays(parseISO(dropoffDate), parseISO(pickupDate))).toFixed(2)} TND
                  </span>
                </div>
              </div>
            </div>
          )}

          <div className="flex gap-2 pt-4">
            <Button
              type="submit"
              className="flex-1 premium-gradient text-black font-medium"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Mise à jour..." : "Mettre à jour"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="flex-1"
              disabled={isSubmitting}
            >
              Annuler
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
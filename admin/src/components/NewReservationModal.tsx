import { useState, useRef, useEffect, useMemo } from "react";
import { Calendar, Plus, X, Search, ChevronLeft, ChevronRight } from "lucide-react";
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
import { Reservation, Car } from "@/types";
import { useToast } from "@/hooks/use-toast";
import { useCreateReservation } from "@/hooks/apiCalls/useReservation";
import { useGetCars } from "@/hooks/apiCalls/useCar";
import { useGetUserByLicenseID } from "@/hooks/apiCalls/useUsers";
import { format, parseISO, addDays, isBefore, startOfDay, differenceInDays, isValid, isWithinInterval, isAfter } from "date-fns";

interface NewReservationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (reservation: Omit<Reservation, '_id' | 'createdAt'>) => void;
}

interface Matriculation {
  plateNumber: string;
  status: 'available' | 'rented' | 'maintenance';
  unavailablePeriods?: { startDate: string | Date; endDate: string | Date; reservationId?: string }[];
}

export function NewReservationModal({ isOpen, onClose, onAdd }: NewReservationModalProps) {
  const [clientType, setClientType] = useState<'new' | 'existing'>('new');
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [licenseIDNumber, setLicenseIDNumber] = useState("");
  const [identityDocFile, setIdentityDocFile] = useState<File | null>(null);
  const [licenseFile, setLicenseFile] = useState<File | null>(null);
  const [carId, setCarId] = useState("");
  const [matriculation, setMatriculation] = useState("");
  const [pickupLocation, setPickupLocation] = useState("");
  const [dropoffLocation, setDropoffLocation] = useState("");
  const [pickupDate, setPickupDate] = useState("");
  const [dropoffDate, setDropoffDate] = useState("");
  const [pickupTime, setPickupTime] = useState("");
  const [dropoffTime, setDropoffTime] = useState("");
  const [status, setStatus] = useState<Reservation['status']>('pending');
  const [paymentPercentage, setPaymentPercentage] = useState<30 | 100 | undefined>(undefined);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPickupCalendar, setShowPickupCalendar] = useState(false);
  const [showDropoffCalendar, setShowDropoffCalendar] = useState(false);
  const [unavailablePeriods, setUnavailablePeriods] = useState<{ startDate: string | Date; endDate: string | Date; reservationId?: string }[]>([]);
  const submissionRef = useRef(false);
  const { toast } = useToast();

  const { cars, loading: carsLoading, error: carsError, refetch: refetchCars } = useGetCars({});
  const { createReservation, error: createReservationError } = useCreateReservation();
  const { user: foundUser, loading: userLoading, error: userError, fetchUser } = useGetUserByLicenseID(licenseIDNumber);

  const locationOptions = [
    "Aéroport d'Alger Houari Boumediene",
    "Agence Alger Centre, Rue Didouche Mourad",
    "Agence Oran, Boulevard de l'ALN",
    "Aéroport d'Oran Ahmed Ben Bella",
    "Aéroport de Constantine Mohamed Boudiaf",
  ];

  const selectedCar = cars.find(car => car._id === carId) || null;

  useEffect(() => {
    if (isOpen) {
      refetchCars();
    }
  }, [isOpen, refetchCars]);

  const parseDate = (date: string | Date): Date => {
    if (typeof date === 'string') {
      const isoDate = parseISO(date);
      if (isValid(isoDate)) {
        return new Date(Date.UTC(isoDate.getUTCFullYear(), isoDate.getUTCMonth(), isoDate.getUTCDate()));
      }
      const parsedDate = new Date(date);
      if (isValid(parsedDate)) {
        return new Date(Date.UTC(parsedDate.getUTCFullYear(), parsedDate.getUTCMonth(), parsedDate.getUTCDate()));
      }
      return new Date(NaN);
    }
    return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  };

  useEffect(() => {
    if (!carId || !matriculation || !selectedCar) {
      setUnavailablePeriods([]);
      setPickupDate("");
      setDropoffDate("");
      return;
    }

    try {
      const selectedMatriculation = selectedCar.matriculations?.find((m: Matriculation) => m.plateNumber === matriculation);

      if (!selectedMatriculation) {
        setUnavailablePeriods([]);
        setPickupDate("");
        setDropoffDate("");
        toast({
          title: "Erreur",
          description: "Immatriculation non trouvée pour ce véhicule",
          variant: "destructive",
        });
        return;
      }

      const validPeriods = Array.isArray(selectedMatriculation.unavailablePeriods)
        ? selectedMatriculation.unavailablePeriods.filter(period => {
            try {
              const start = parseDate(period.startDate);
              const end = parseDate(period.endDate);
              return isValid(start) && isValid(end) && !isBefore(end, start);
            } catch (error) {
              console.error('Error validating period:', error);
              return false;
            }
          })
        : [];

      setUnavailablePeriods(validPeriods);

      const today = new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate()));
      let earliestAvailableDate = today;
      if (validPeriods.length > 0) {
        const latestEndDate = validPeriods.reduce((latest, period) => {
          const endDate = parseDate(period.endDate);
          return isAfter(endDate, latest) ? endDate : latest;
        }, today);
        earliestAvailableDate = addDays(latestEndDate, 1);
      }

      if (isAfter(earliestAvailableDate, today) || format(earliestAvailableDate, 'yyyy-MM-dd') === format(today, 'yyyy-MM-dd')) {
        setPickupDate(format(earliestAvailableDate, 'yyyy-MM-dd'));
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
        setPickupDate("");
        setDropoffDate("");
      }
    } catch (error) {
      console.error('Error processing matriculation data:', error);
      toast({
        title: "Erreur",
        description: "Erreur lors du chargement des données d'immatriculation",
        variant: "destructive",
      });
      setUnavailablePeriods([]);
      setPickupDate("");
      setDropoffDate("");
    }
  }, [carId, matriculation, selectedCar, toast]);

  const availableMatriculations = useMemo(() => {
    if (!selectedCar || !Array.isArray(selectedCar.matriculations)) return [];
    return selectedCar.matriculations.filter((m: Matriculation) => m.status !== 'maintenance');
  }, [selectedCar]);

  const duration = pickupDate && dropoffDate
    ? Math.max(1, differenceInDays(parseISO(dropoffDate), parseISO(pickupDate)))
    : 1;
  const totalPrice = selectedCar && selectedCar.pricePerDay && Number.isFinite(selectedCar.pricePerDay) && duration > 0
    ? (selectedCar.pricePerDay * duration)
    : 0;

  useEffect(() => {
    if (clientType === 'existing' && foundUser) {
      setFullName(foundUser.fullName || "");
      setEmail(foundUser.email || "");
      setPhone(foundUser.phone || "");
      toast({
        title: "Succès",
        description: "Client trouvé",
      });
    } else if (clientType === 'existing' && userError) {
      toast({
        title: "Erreur",
        description: userError,
        variant: "destructive",
      });
    }
  }, [foundUser, userError, clientType, toast]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (!(event.target as HTMLElement).closest('.calendar-container')) {
        setShowPickupCalendar(false);
        setShowDropoffCalendar(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchUser = async () => {
    if (!licenseIDNumber.trim()) {
      toast({
        title: "Erreur",
        description: "Veuillez entrer un numéro de permis de conduire",
        variant: "destructive",
      });
      return;
    }
    await fetchUser();
  };

  const handleIdentityDocUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Check file size (2MB = 2,097,152 bytes)
      if (file.size > 2097152) {
        toast({
          title: "Erreur",
          description: `Le fichier ${file.name} dépasse la limite de 2 Mo.`,
          variant: "destructive",
        });
        e.target.value = ''; // Clear the input
        return;
      }
      const validTypes = ['image/jpeg', 'image/jpg', 'image/png'];
      if (!validTypes.includes(file.type)) {
        toast({
          title: "Erreur",
          description: "Seuls les fichiers .jpg, .jpeg et .png sont autorisés",
          variant: "destructive",
        });
        e.target.value = ''; // Clear the input
        return;
      }
      setIdentityDocFile(file);
      e.target.value = ''; // Clear the input
    }
  };

  const handleLicenseFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Check file size (2MB = 2,097,152 bytes)
      if (file.size > 2097152) {
        toast({
          title: "Erreur",
          description: `Le fichier ${file.name} dépasse la limite de 2 Mo.`,
          variant: "destructive",
        });
        e.target.value = ''; // Clear the input
        return;
      }
      const validTypes = ['image/jpeg', 'image/jpg', 'image/png'];
      if (!validTypes.includes(file.type)) {
        toast({
          title: "Erreur",
          description: "Seuls les fichiers .jpg, .jpeg et .png sont autorisés",
          variant: "destructive",
        });
        e.target.value = ''; // Clear the input
        return;
      }
      setLicenseFile(file);
      e.target.value = ''; // Clear the input
    }
  };

  const isDateUnavailable = (date: Date): boolean => {
    if (!carId || !matriculation) return true;
    const dateStart = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
    const today = new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate()));

    if (isBefore(dateStart, today) && format(dateStart, 'yyyy-MM-dd') !== format(today, 'yyyy-MM-dd')) {
      return true;
    }

    if (unavailablePeriods.length === 0) return false;

    return unavailablePeriods.some(period => {
      try {
        const periodStart = parseDate(period.startDate);
        const periodEnd = parseDate(period.endDate);

        if (!isValid(periodStart) || !isValid(periodEnd)) {
          return false;
        }

        return isWithinInterval(dateStart, { start: periodStart, end: periodEnd });
      } catch (error) {
        console.error('Error checking date availability:', error);
        return false;
      }
    });
  };

  const CustomCalendar = ({ value, onChange, minDate, isDropoff = false, onClose }: { value: string, onChange: (date: string) => void, minDate?: string, isDropoff?: boolean, onClose: () => void }) => {
    const [currentMonth, setCurrentMonth] = useState(new Date(minDate ? parseISO(minDate) : new Date()));
    const today = new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate()));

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
      const dateStart = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
      if (isBefore(dateStart, today) && format(dateStart, 'yyyy-MM-dd') !== format(today, 'yyyy-MM-dd')) {
        return true;
      }
      if (minDate && isBefore(dateStart, parseISO(minDate))) {
        return true;
      }
      return isDateUnavailable(date);
    };

    const handleDateClick = (date: Date | null) => {
      if (!date || isDateDisabled(date)) return;
      const dateStr = format(date, 'yyyy-MM-dd');
      onChange(dateStr);
      onClose();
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
              format(date, 'yyyy-MM-dd') === format(today, 'yyyy-MM-dd') ? 'bg-blue-100 text-blue-800 hover:bg-blue-200' :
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
        if (isDateUnavailable(pickup)) {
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
        if (isDateUnavailable(dropoff)) {
          toast({
            title: "Erreur",
            description: "Cette date n'est pas disponible pour l'immatriculation sélectionnée",
            variant: "destructive",
          });
          setDropoffDate("");
          return;
        }
        setDropoffDate(value);
      }
    } catch (error) {
      console.error('Error in handleDateChange:', error);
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
      const today = new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate()));

      if (!carId || !pickupLocation || !dropoffLocation || !pickupDate || !dropoffDate || !pickupTime || !dropoffTime || !matriculation) {
        toast({
          title: "Erreur",
          description: "Tous les champs de réservation doivent être remplis, y compris l'immatriculation",
          variant: "destructive",
        });
        return;
      }

      if (clientType === 'new') {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!fullName.trim()) {
          toast({
            title: "Erreur",
            description: "Le nom complet est requis pour les nouveaux clients",
            variant: "destructive",
          });
          return;
        }
        if (!email.trim() || !emailRegex.test(email.trim())) {
          toast({
            title: "Erreur",
            description: "Veuillez entrer une adresse email valide pour les nouveaux clients",
            variant: "destructive",
          });
          return;
        }
        if (!phone.trim() || phone.trim().length < 7) {
          toast({
            title: "Erreur",
            description: "Veuillez entrer un numéro de téléphone valide (minimum 7 caractères) pour les nouveaux clients",
            variant: "destructive",
          });
          return;
        }
        if (!licenseIDNumber.trim() || licenseIDNumber.trim().length < 3) {
          toast({
            title: "Erreur",
            description: "Le numéro de permis de conduire doit contenir au moins 3 caractères pour les nouveaux clients",
            variant: "destructive",
          });
          return;
        }
        if (!identityDocFile && !licenseFile) {
          toast({
            title: "Erreur",
            description: "Au moins un fichier (carte d'identité ou permis) est requis pour les nouveaux clients",
            variant: "destructive",
          });
          return;
        }
      }

      if (clientType === 'existing' && !foundUser) {
        toast({
          title: "Erreur",
          description: "Aucun client trouvé pour ce numéro de permis",
          variant: "destructive",
        });
        return;
      }

      if ((status === 'paid' || status === 'confirmed') && !paymentPercentage) {
        toast({
          title: "Erreur",
          description: "Le pourcentage de paiement est requis pour les statuts 'Payée' ou 'Confirmée'",
          variant: "destructive",
        });
        return;
      }

      if (selectedCar && Array.isArray(selectedCar.matriculations)) {
        const selectedMatriculation = selectedCar.matriculations.find(m => m.plateNumber === matriculation);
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
            description: "L'immatriculation sélectionnée est en maintenance et ne peut pas être réservée",
            variant: "destructive",
          });
          return;
        }
        const unavailablePeriods = Array.isArray(selectedMatriculation.unavailablePeriods) ? selectedMatriculation.unavailablePeriods : [];
        if (unavailablePeriods.length > 0) {
          const pickup = parseISO(pickupDate);
          const dropoff = parseISO(dropoffDate);
          const hasOverlap = unavailablePeriods.some(period => {
            try {
              const periodStart = parseDate(period.startDate);
              const periodEnd = parseDate(period.endDate);
              return isValid(periodStart) && isValid(periodEnd) &&
                     pickup <= periodEnd && dropoff >= periodStart;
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
      } else {
        toast({
          title: "Erreur",
          description: "Données du véhicule non disponibles",
          variant: "destructive",
        });
        return;
      }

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

      const newReservation: Omit<Reservation, '_id' | 'createdAt'> = {
        user: clientType === 'existing' ? foundUser!._id : undefined,
        car: carId,
        matriculation,
        pickupLocation,
        dropoffLocation,
        pickupDate,
        dropoffDate,
        pickupTime,
        dropoffTime,
        status,
        paymentPercentage: (status === 'paid' || status === 'confirmed') ? paymentPercentage : undefined,
        totalPrice,
        amountPaid: (status === 'paid' || status === 'confirmed') && paymentPercentage ? (totalPrice * paymentPercentage) / 100 : 0,
        flightNumber: undefined,
      };

      const userDataForNewClient = clientType === 'new' ? {
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        licenseIDNumber: licenseIDNumber.trim(),
      } : undefined;

      await createReservation(newReservation, clientType === 'new', userDataForNewClient, {
        identity: identityDocFile || undefined,
        license: licenseFile || undefined,
      });
      onAdd(newReservation);
      onClose();

      setClientType('new');
      setFullName("");
      setEmail("");
      setPhone("");
      setLicenseIDNumber("");
      setIdentityDocFile(null);
      setLicenseFile(null);
      setCarId("");
      setMatriculation("");
      setPickupLocation("");
      setDropoffLocation("");
      setPickupDate("");
      setDropoffDate("");
      setPickupTime("");
      setDropoffTime("");
      setStatus('pending');
      setPaymentPercentage(undefined);

      toast({
        title: "Succès",
        description: "Réservation créée avec succès",
      });
    } catch (error: any) {
      console.error('Submission error:', error);
      toast({
        title: "Erreur",
        description: createReservationError || error.message || "Erreur lors de la création de la réservation",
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
            <Plus className="w-5 h-5 text-primary" />
            Nouvelle réservation
          </DialogTitle>
          <DialogDescription>
            Créer une nouvelle réservation pour un client
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label className="text-sm font-medium text-foreground">Type de client</Label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="clientType"
                  value="new"
                  checked={clientType === 'new'}
                  onChange={() => setClientType('new')}
                  disabled={isSubmitting}
                />
                Nouveau client
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="clientType"
                  value="existing"
                  checked={clientType === 'existing'}
                  onChange={() => setClientType('existing')}
                  disabled={isSubmitting}
                />
                Ancien client
              </label>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="licenseIDNumber" className="text-sm font-medium text-foreground">
              Numéro du permis de conduire
            </Label>
            <div className="flex gap-2">
              <Input
                id="licenseIDNumber"
                type="text"
                value={licenseIDNumber}
                onChange={(e) => setLicenseIDNumber(e.target.value)}
                placeholder="Entrez le numéro du permis"
                required
                disabled={isSubmitting}
              />
              {clientType === 'existing' && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleSearchUser}
                  disabled={isSubmitting || userLoading}
                >
                  <Search className="w-4 h-4 mr-1" />
                  Rechercher
                </Button>
              )}
            </div>
          </div>

          {clientType === 'new' || (clientType === 'existing' && !!foundUser) ? (
            <>
              <div className="space-y-2">
                <Label htmlFor="fullName" className="text-sm font-medium text-foreground">
                  Nom complet
                </Label>
                <Input
                  id="fullName"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Entrez le nom complet"
                  required={clientType === 'new'}
                  disabled={isSubmitting || (clientType === 'existing' && !!foundUser)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email" className="text-sm font-medium text-foreground">
                  Email
                </Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Entrez l'email"
                  required={clientType === 'new'}
                  disabled={isSubmitting || (clientType === 'existing' && !!foundUser)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone" className="text-sm font-medium text-foreground">
                  Téléphone
                </Label>
                <Input
                  id="phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Entrez le numéro de téléphone"
                  required={clientType === 'new'}
                  disabled={isSubmitting || (clientType === 'existing' && !!foundUser)}
                />
              </div>

              {clientType === 'new' && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="identityDoc" className="text-sm font-medium text-foreground">
                      Carte d'identité ou passeport (max 2 Mo)
                    </Label>
                    <Input
                      id="identityDoc"
                      type="file"
                      accept="image/jpeg,image/jpg,image/png"
                      onChange={handleIdentityDocUpload}
                      disabled={isSubmitting}
                    />
                    {identityDocFile && (
                      <div className="mt-2 flex items-center gap-2">
                        <img
                          src={URL.createObjectURL(identityDocFile)}
                          alt="Aperçu de la carte d'identité"
                          className="w-20 h-20 object-contain border border-gray-300 rounded"
                        />
                        <span className="text-sm text-gray-600">{identityDocFile.name}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setIdentityDocFile(null)}
                          disabled={isSubmitting}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="license" className="text-sm font-medium text-foreground">
                      Permis de conduire (max 2 Mo)
                    </Label>
                    <Input
                      id="license"
                      type="file"
                      accept="image/jpeg,image/jpg,image/png"
                      onChange={handleLicenseFileUpload}
                      disabled={isSubmitting}
                    />
                    {licenseFile && (
                      <div className="mt-2 flex items-center gap-2">
                        <img
                          src={URL.createObjectURL(licenseFile)}
                          alt="Aperçu du permis de conduire"
                          className="w-20 h-20 object-contain border border-gray-300 rounded"
                        />
                        <span className="text-sm text-gray-600">{licenseFile.name}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setLicenseFile(null)}
                          disabled={isSubmitting}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    )}
                  </div>
                </>
              )}
            </>
          ) : null}

          <div className="space-y-2">
            <Label htmlFor="car" className="text-sm font-medium text-foreground">
              Véhicule
            </Label>
            <Select value={carId} onValueChange={(value) => { setCarId(value); setMatriculation(""); setPickupDate(""); setDropoffDate(""); }} required disabled={isSubmitting}>
              <SelectTrigger>
                <SelectValue placeholder="Sélectionner un véhicule" />
              </SelectTrigger>
              <SelectContent>
                {carsLoading && <SelectItem value="loading">Chargement...</SelectItem>}
                {carsError && <SelectItem value="error">Erreur de chargement</SelectItem>}
                {cars.length === 0 && (
                  <SelectItem value="none">Aucun véhicule disponible</SelectItem>
                )}
                {cars.map((car) => (
                  <SelectItem key={car._id} value={car._id}>
                    {car.brand} {car.model} - {car.pricePerDay}€/jour
                  </SelectItem>
                ))}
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
              }}
              required
              disabled={isSubmitting || !carId || carsLoading || carsError !== null || !selectedCar}
            >
              <SelectTrigger>
                <SelectValue placeholder="Sélectionner une immatriculation" />
              </SelectTrigger>
              <SelectContent>
                {carsLoading && <SelectItem value="loading">Chargement...</SelectItem>}
                {carsError && <SelectItem value="error">Erreur de chargement</SelectItem>}
                {availableMatriculations.length === 0 && (
                  <SelectItem value="none">Aucune immatriculation disponible</SelectItem>
                )}
                {availableMatriculations.map((m: Matriculation) => (
                  <SelectItem key={m.plateNumber} value={m.plateNumber}>
                    {m.plateNumber} {m.status === 'rented' ? '(Loué actuellement)' : ''}
                  </SelectItem>
                ))}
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
                value={pickupDate ? format(parseISO(pickupDate), 'dd/MM/yyyy') : ''}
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
                disabled={isSubmitting || !carId || !matriculation || carsLoading || carsError !== null}
                readOnly
              />
              {showPickupCalendar && (
                <CustomCalendar
                  value={pickupDate}
                  onChange={(date) => handleDateChange("pickupDate", date)}
                  minDate={format(new Date(), 'yyyy-MM-dd')}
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
                value={dropoffDate ? format(parseISO(dropoffDate), 'dd/MM/yyyy') : ''}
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
                disabled={isSubmitting || !pickupDate || !carId || !matriculation || carsLoading || carsError !== null}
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
              onValueChange={(value: Reservation['status']) => setStatus(value)}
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
                value={paymentPercentage?.toString()}
                onValueChange={(value) => setPaymentPercentage(Number(value) as 30 | 100)}
                required
                disabled={isSubmitting}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner le pourcentage" />
                </SelectTrigger>
                <SelectContent>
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
            <Label className="text-sm font-medium text-foreground">Prix total (TND)</Label>
            <p className="text-sm text-foreground bg-background/10 p-2 rounded">
              {totalPrice.toFixed(2)}
            </p>
          </div>

          <div className="flex gap-2 pt-4">
            <Button
              type="submit"
              className="flex-1 premium-gradient text-black font-medium"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Création..." : "Créer la réservation"}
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
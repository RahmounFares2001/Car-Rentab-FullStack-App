import { useEffect, useState } from "react";
import { Calendar, User as UserIcon, Car as CarIcon, Clock, CreditCard } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

export function ProlongationDetailsModal({ isOpen, onClose, prolongation }) {
  const getStatusColor = (status) => {
    switch (status) {
      case "pending": return "bg-yellow-500/20 text-yellow-300 border-yellow-500/30";
      case "accepted": return "bg-green-500/20 text-green-300 border-green-500/30";
      case "rejected": return "bg-red-500/20 text-red-300 border-red-500/30";
      default: return "bg-gray-500/20 text-gray-300 border-gray-500/30";
    }
  };

  const formatDate = (date) =>
    new Date(date).toLocaleDateString("fr-FR", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });

  const formatDateTime = (date) => {
    const parsedDate = new Date(date);
    return parsedDate.toString() === "Invalid Date"
      ? "Non disponible"
      : parsedDate.toLocaleString("fr-FR", {
          year: "numeric",
          month: "long",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        });
  };

  const reservation = prolongation.reservation || {
    _id: "unknown",
    user: { fullName: "Utilisateur inconnu", email: "N/A", phone: "N/A", licenseIDNumber: "N/A", createdAt: "" },
    car: {
      brand: "Véhicule",
      model: "inconnu",
      pricePerDay: 0,
      type: "economique",
      status: "available",
      fuel: "essence",
      seats: 0,
      transmission: "auto",
      year: 0,
      quantity: 0,
      matriculations: [],
      createdAt: "",
    },
    pickupDate: "",
    dropoffDate: new Date().toISOString(),
    status: "confirmed",
    pickupLocation: "",
    dropoffLocation: "",
    pickupTime: "",
    dropoffTime: "",
    createdAt: "",
  };

  const user = typeof reservation.user === "object" ? reservation.user : {
    fullName: "Utilisateur inconnu",
    email: "N/A",
    phone: "N/A",
    licenseIDNumber: "N/A",
    createdAt: "",
  };

  const car = typeof reservation.car === "object" ? reservation.car : {
    brand: "Véhicule",
    model: "inconnu",
    pricePerDay: 0,
    type: "economique",
    status: "available",
    fuel: "essence",
    seats: 0,
    transmission: "auto",
    year: 0,
    quantity: 0,
    matriculations: [],
    createdAt: "",
  };

  const [totalPrice, setTotalPrice] = useState<number>(0);
  const [reductionPercent, setReductionPercent] = useState<number>(0);

  useEffect(() => {
    let price = car.pricePerDay * prolongation.additionalDays;
    let discountPercent = 0;

    if (prolongation.additionalDays >= 4 && prolongation.additionalDays <= 10) {
      discountPercent = 5;
      price *= 0.95;
    } else if (prolongation.additionalDays >= 11 && prolongation.additionalDays <= 20) {
      discountPercent = 10;
      price *= 0.90;
    } else if (prolongation.additionalDays > 20) {
      discountPercent = 15;
      price *= 0.85;
    }

    const roundedPrice = Math.round(price * 100) / 100;
    setTotalPrice(roundedPrice);
    setReductionPercent(discountPercent);
  }, [car.pricePerDay, prolongation.additionalDays]);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-white">
            <Calendar className="w-5 h-5 text-white" />
            Détails de la prolongation
          </DialogTitle>
          <div className="text-sm text-white">Prolongation #{prolongation._id}</div>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-white">Statut</span>
            <Badge className={getStatusColor(prolongation.status)}>
              {prolongation.status === "pending" && "En attente"}
              {prolongation.status === "accepted" && "Acceptée"}
              {prolongation.status === "rejected" && "Rejetée"}
            </Badge>
          </div>

          <Separator />

          <div className="space-y-2">
            <h3 className="text-lg font-semibold text-white flex items-center gap-2">
              <UserIcon className="w-5 h-5 text-white" />
              Détails du client
            </h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-white">Nom complet</span>
                <p className="text-white">{user.fullName}</p>
              </div>
              <div>
                <span className="text-white">Email</span>
                <p className="text-white">{user.email}</p>
              </div>
              <div>
                <span className="text-white">Numéro de permis</span>
                <p className="text-white">{user.licenseIDNumber}</p>
              </div>
            </div>
          </div>

          <Separator />

          <div className="space-y-2">
            <h3 className="text-lg font-semibold text-white flex items-center gap-2">
              <CarIcon className="w-5 h-5 text-white" />
              Détails du véhicule
            </h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-white">Modèle</span>
                <p className="text-white">{car.brand} {car.model}</p>
              </div>
              <div>
                <span className="text-white">Prix par jour</span>
                <p className="text-white">{car.pricePerDay} TND</p>
              </div>
              <div>
                <span className="text-white">Immatriculation</span>
                <p className="text-white">{reservation.matriculation}</p>
              </div>
            </div>
          </div>

          <Separator />

          <div className="space-y-2">
            <h3 className="text-lg font-semibold text-white flex items-center gap-2">
              <Clock className="w-5 h-5 text-white" />
              Détails de la prolongation
            </h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-white">Réservation ID</span>
                <p className="text-white">{reservation._id}</p>
              </div>
              <div>
                <span className="text-white">Date de restitution actuelle</span>
                <p className="text-white">{formatDate(reservation.dropoffDate)}</p>
              </div>
              <div>
                <span className="text-white">Nouvelle date de restitution</span>
                <p className="text-white">{formatDate(prolongation.newDropoffDate)}</p>
              </div>
              <div>
                <span className="text-white">Statut du paiement</span>
                <p className="text-white">{prolongation.paymentStatus === "paid" ? "Payé" : "Non payé"}</p>
              </div>
              <div>
                <span className="text-white">Durée supplémentaire</span>
                <p className="text-white">{prolongation.additionalDays || 0} jour{prolongation.additionalDays > 1 ? "s" : ""}</p>
              </div>
              <div className="col-span-2">
                <span className="text-white">Date de création</span>
                <p className="text-white">{formatDateTime(prolongation.createdAt || new Date().toISOString())}</p>
              </div>
            </div>
          </div>

          <Separator />

          <div className="space-y-2">
            <h3 className="text-lg font-semibold text-white flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-white" />
              Tarification supplémentaire
            </h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-white">Prix par jour</span>
                <span className="text-white">{car.pricePerDay} TND</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white">Nombre de jours supplémentaires</span>
                <span className="text-white">{prolongation.additionalDays || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white">Réduction</span>
                <span className="text-white">{reductionPercent}%</span>
              </div>
              <Separator />
              <div className="flex justify-between text-lg font-semibold">
                <span className="text-white">Total</span>
                <span className="text-white">{totalPrice.toFixed(2)} TND</span>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
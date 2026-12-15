import { useState } from "react";
import { Calendar, User as UserIcon, Car as CarIcon, Clock, CreditCard, Download, FileText } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { Reservation, User, Car } from "@/types";

interface ReservationDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  reservation: Reservation;
}

interface ImageDialogProps {
  isOpen: boolean;
  onClose: () => void;
  imageUrl: string;
  fileName: string;
  userId: string;
}

function ImageDialog({ isOpen, onClose, imageUrl, fileName, userId }: ImageDialogProps) {
  const secureImageUrl = `/api/secure-docs${imageUrl}`;

  const handleDownload = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE}${secureImageUrl}`, {
        credentials: "include", // Send admin_token cookie
        headers: {
          Accept: "image/*",
        },
      });
      if (!response.ok) {
        const errorText = await response.text();
        console.error(`Download failed: ${response.status} ${response.statusText}, Response: ${errorText}`);
        throw new Error(`Failed to fetch image: ${response.status} ${response.statusText}`);
      }
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error(`Download error: ${error.message}`);
      alert("Erreur lors du téléchargement de l'image.");
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Visualisation du document</DialogTitle>
          <DialogDescription>Image du document</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col items-center gap-4">
          <img
            src={`${import.meta.env.VITE_API_BASE}${secureImageUrl}`}
            alt="Document"
            className="max-w-full max-h-[60vh] object-contain rounded-lg"
            onError={async (e) => {
              try {
                const response = await fetch(`${import.meta.env.VITE_API_BASE}${secureImageUrl}`, {
                  credentials: "include",
                  headers: { Accept: "image/*" },
                });
                const errorText = await response.text();
                console.error(`Image load failed: ${import.meta.env.VITE_API_BASE}${secureImageUrl}, Status: ${response.status} ${response.statusText}, Response: ${errorText}`);
              } catch (err) {
                console.error(`Image load error: ${err.message}`);
              }
              onClose();
              alert("Impossible de charger l'image.");
            }}
          />
          <Button onClick={handleDownload} className="premium-gradient text-black font-medium">
            <Download className="w-4 h-4 mr-2" />
            Télécharger
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function ReservationDetailsModal({ isOpen, onClose, reservation }: ReservationDetailsModalProps) {
  const [isIdentityDialogOpen, setIsIdentityDialogOpen] = useState(false);
  const [isLicenseDialogOpen, setIsLicenseDialogOpen] = useState(false);

  const getStatusColor = (status: Reservation["status"], paymentPercentage?: number) => {
    if (status === 'confirmed' && paymentPercentage === 30) {
      return 'bg-green-900 text-white border-green-900 cursor-pointer';
    }
    if (status === 'confirmed' && paymentPercentage === 100) {
      return 'bg-green-900 text-white border-green-800 cursor-pointer';
    }
    if (status === 'paid' && paymentPercentage === 30) {
      return 'bg-blue-500/20 text-blue-300 border-blue-500/30 cursor-pointer';
    }
    if (status === 'paid' && paymentPercentage === 100) {
      return 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30 cursor-pointer';
    }
    switch (status) {
      case 'pending': return 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30 cursor-pointer';
      case 'rejected': return 'bg-red-500/20 text-red-300 border-red-500/30 cursor-pointer';
      case 'cancelled': return 'bg-red-500/20 text-red-300 border-red-500/30 cursor-pointer';
      case 'completed': return 'bg-gray-500/20 text-gray-300 border-gray-500/30 cursor-pointer';
      default: return 'bg-gray-500/20 text-gray-300 border-gray-500/30 cursor-pointer';
    }
  };

  const getStatusLabel = (status: Reservation['status'], paymentPercentage?: number) => {
    if (status === 'confirmed' && paymentPercentage === 30) {
      return 'Confirmée (payée 30%)';
    }
    if (status === 'confirmed' && paymentPercentage === 100) {
      return 'Confirmée (payée 100%)';
    }
    if (status === 'paid' && paymentPercentage === 30) {
      return 'Payée (30%) en attente de confirmation';
    }
    if (status === 'paid' && paymentPercentage === 100) {
      return 'Payée (100%) en attente de confirmation';
    }
    switch (status) {
      case 'pending': return 'En attente';
      case 'rejected': return 'Rejetée';
      case 'cancelled': return 'Annulée';
      case 'completed': return 'Terminée';
      default: return status;
    }
  };

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString("fr-FR", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });

  const formatDateTime = (date: string) => {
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

  // Construct user object
  const user: User = typeof reservation.user === "string"
    ? {
        _id: "unknown",
        fullName: "Utilisateur inconnu",
        email: "N/A",
        phone: "N/A",
        licenseIDNumber: "N/A",
        identityDocUrl: undefined,
        licenseUrl: undefined,
        createdAt: new Date().toISOString(),
      }
    : {
        _id: reservation.user._id,
        fullName: reservation.user.fullName || "N/A",
        email: reservation.user.email || "N/A",
        phone: reservation.user.phone || "N/A",
        licenseIDNumber: reservation.user.licenseIDNumber || "N/A",
        identityDocUrl: reservation.user.identityDocUrl || undefined,
        licenseUrl: reservation.user.licenseUrl || undefined,
        createdAt: reservation.user.createdAt || new Date().toISOString(),
      };

  // Construct car object
  const car: Car = typeof reservation.car === "string"
    ? {
        _id: "unknown",
        brand: "Véhicule",
        model: "inconnu",
        pricePerDay: 0,
        type: "economique",
        fuel: "essence",
        seats: 0,
        transmission: "manuelle",
        year: 0,
        matriculations: [],
        imageUrls: [],
        createdAt: new Date().toISOString(),
      }
    : {
        _id: reservation.car?._id,
        brand: reservation.car?.brand || "N/A",
        model: reservation.car?.model || "N/A",
        pricePerDay: reservation.car?.pricePerDay || 0,
        type: reservation.car?.type || "economique",
        fuel: reservation.car?.fuel || "essence",
        seats: reservation.car?.seats || 0,
        transmission: reservation.car?.transmission || "manuelle",
        year: reservation.car?.year || 0,
        matriculations: reservation.car?.matriculations || [],
        imageUrls: reservation.car?.imageUrls || [],
        createdAt: reservation.car?.createdAt || new Date().toISOString(),
      };

  // Find matriculation status based on reservation.matriculation
  const matriculation = reservation.matriculation
    ? car.matriculations.find(m => m.plateNumber === reservation.matriculation)
    : car.matriculations[0];
  const matriculationStatus = matriculation?.status || "Non attribuée";
  const displayStatus = matriculationStatus === "available" ? "Disponible" :
                       matriculationStatus === "rented" ? "Loué" :
                       matriculationStatus === "maintenance" ? "Maintenance" : "Non attribuée";

  // Calculate duration and pricing
  const duration = Math.ceil(
    (new Date(reservation.dropoffDate).getTime() - new Date(reservation.pickupDate).getTime()) / (1000 * 60 * 60 * 24)
  ) || 1;

  let initialPrice = car.pricePerDay ? (car.pricePerDay * duration) : 0;
  let reductionPercent = 0;
  if (duration >= 0 && duration <= 3) {
    reductionPercent = 0;
  } else if (duration >= 4 && duration <= 10) {
    reductionPercent = 5;
    initialPrice *= 0.95;
  } else if (duration >= 11 && duration <= 20) {
    reductionPercent = 10;
    initialPrice *= 0.90;
  } else if (duration > 20) {
    reductionPercent = 15;
    initialPrice *= 0.85;
  }
  const totalPrice = initialPrice ? initialPrice.toFixed(2) : "N/A";
  const reductionAmount = car.pricePerDay ? ((car.pricePerDay * duration * reductionPercent) / 100).toFixed(2) : "0.00";

  // Create safe filenames
  const safeFileName = user.fullName ? user.fullName.replace(/\s+/g, "_") : "unknown";
  const identityFileName = user.identityDocUrl
    ? `identity-${safeFileName}${user.identityDocUrl.substring(user.identityDocUrl.lastIndexOf("."))}`
    : "";
  const licenseFileName = user.licenseUrl
    ? `license-${safeFileName}${user.licenseUrl.substring(user.licenseUrl.lastIndexOf("."))}`
    : "";

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-white">
              <Calendar className="w-5 h-5 text-white" />
              Détails de la réservation
            </DialogTitle>
            <div className="text-sm text-white">Réservation #{reservation._id}</div>
          </DialogHeader>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-white">Statut</span>
              <Badge className={getStatusColor(reservation.status, reservation.paymentPercentage)}>
                {getStatusLabel(reservation.status, reservation.paymentPercentage)}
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
                  <span className="text-white">Téléphone</span>
                  <p className="text-white">{user.phone}</p>
                </div>
                <div>
                  <span className="text-white">Numéro de permis</span>
                  <p className="text-white">{user.licenseIDNumber}</p>
                </div>
                <div className="col-span-2">
                  <span className="text-white">Carte d'identité / Passeport</span>
                  <p className="text-white">
                    {user.identityDocUrl ? (
                      <Button
                        variant="link"
                        onClick={() => setIsIdentityDialogOpen(true)}
                        className="p-0 h-auto text-blue-300 hover:text-blue-400 underline"
                      >
                        Voir le document
                      </Button>
                    ) : (
                      "Non fourni"
                    )}
                  </p>
                </div>
                <div className="col-span-2">
                  <span className="text-white">Permis de conduire</span>
                  <p className="text-white">
                    {user.licenseUrl ? (
                      <Button
                        variant="link"
                        onClick={() => setIsLicenseDialogOpen(true)}
                        className="p-0 h-auto text-blue-300 hover:text-blue-400 underline"
                      >
                        Voir le permis
                      </Button>
                    ) : (
                      "Non fourni"
                    )}
                  </p>
                </div>
                <div className="col-span-2">
                  <span className="text-white">Date de création du compte</span>
                  <p className="text-white">{formatDateTime(user.createdAt)}</p>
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
                  <span className="text-white">Type</span>
                  <p className="text-white">{car.type}</p>
                </div>
                <div>
                  <span className="text-white">Statut</span>
                  <p className="text-white">{displayStatus}</p>
                </div>
                <div>
                  <span className="text-white">Carburant</span>
                  <p className="text-white">{car.fuel}</p>
                </div>
                <div>
                  <span className="text-white">Sièges</span>
                  <p className="text-white">{car.seats}</p>
                </div>
                <div>
                  <span className="text-white">Transmission</span>
                  <p className="text-white">{car.transmission}</p>
                </div>
                <div>
                  <span className="text-white">Année</span>
                  <p className="text-white">{car.year}</p>
                </div>
                <div>
                  <span className="text-white">Matriculation réservée</span>
                  <p className="text-white">{reservation.matriculation || "Non attribuée"}</p>
                </div>
                <div className="col-span-2">
                  <span className="text-white">Prix par jour</span>
                  <p className="text-white">{car.pricePerDay} TND</p>
                </div>
                <div className="col-span-2">
                  <span className="text-white">Date de création</span>
                  <p className="text-white">{formatDateTime(car.createdAt)}</p>
                </div>
              </div>
            </div>

            <Separator />

            <div className="space-y-2">
              <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                <Clock className="w-5 h-5 text-white" />
                Détails de la réservation
              </h3>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-white">Lieu de prise en charge</span>
                  <p className="text-white">{reservation.pickupLocation}</p>
                </div>
                <div>
                  <span className="text-white">Lieu de restitution</span>
                  <p className="text-white">{reservation.dropoffLocation}</p>
                </div>
                <div>
                  <span className="text-white">Date et heure de prise en charge</span>
                  <p className="text-white">{formatDate(reservation.pickupDate)} à {reservation.pickupTime}</p>
                </div>
                <div>
                  <span className="text-white">Date et heure de restitution</span>
                  <p className="text-white">{formatDate(reservation.dropoffDate)} à {reservation.dropoffTime}</p>
                </div>
                <div>
                  <span className="text-white">Numéro de vol</span>
                  <p className="text-white">{reservation.flightNumber || "Non fourni"}</p>
                </div>
                <div>
                  <span className="text-white">Durée</span>
                  <p className="text-white">{duration} jour{duration > 1 ? "s" : ""}</p>
                </div>
                <div className="col-span-2">
                  <span className="text-white">Date de création</span>
                  <p className="text-white">{formatDateTime(reservation.createdAt)}</p>
                </div>
              </div>
            </div>

            <Separator />

            <div className="space-y-2">
              <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-white" />
                Tarification
              </h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-white">Prix par jour</span>
                  <span className="text-white">{car.pricePerDay} TND</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white">Nombre de jours</span>
                  <span className="text-white">{duration}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white">Réduction ({reductionPercent}%)</span>
                  <span className="text-white">{reductionAmount} TND</span>
                </div>
                <Separator />
                <div className="flex justify-between text-lg font-semibold">
                  <span className="text-white">Total</span>
                  <span className="text-white">{totalPrice} TND</span>
                </div>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Image Dialogs */}
      {user.identityDocUrl && (
        <ImageDialog
          isOpen={isIdentityDialogOpen}
          onClose={() => setIsIdentityDialogOpen(false)}
          imageUrl={user.identityDocUrl}
          fileName={identityFileName}
          userId={user._id}
        />
      )}
      {user.licenseUrl && (
        <ImageDialog
          isOpen={isLicenseDialogOpen}
          onClose={() => setIsLicenseDialogOpen(false)}
          imageUrl={user.licenseUrl}
          fileName={licenseFileName}
          userId={user._id}
        />
      )}
    </>
  );
}
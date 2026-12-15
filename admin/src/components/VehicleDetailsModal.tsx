import { Car as CarIcon, DollarSign, Info, Calendar } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Car } from "@/types";
import { format } from "date-fns";
import { fr } from "date-fns/locale";

interface VehicleDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  vehicle: Car;
}

export function VehicleDetailsModal({
  isOpen,
  onClose,
  vehicle,
}: VehicleDetailsModalProps) {

  const getTypeColor = (type: Car["type"]) => {
    switch (type) {
      case "luxe":
        return "bg-yellow-500/20 text-yellow-300 border-yellow-500/30";
      case "SUV":
        return "bg-blue-500/20 text-blue-300 border-blue-500/30";
      case "economique":
        return "bg-green-500/20 text-green-300 border-green-500/30";
      default:
        return "bg-gray-500/20 text-gray-300 border-gray-500/30";
    }
  };

  const getStatusColor = (status: 'available' | 'rented' | 'maintenance' | 'unavailable') => {
    switch (status) {
      case "available":
        return "bg-green-500/20 text-green-300 border-green-500/30";
      case "rented":
        return "bg-red-500/20 text-red-300 border-red-500/30";
      case "maintenance":
        return "bg-orange-500/20 text-orange-300 border-orange-500/30";
      case "unavailable":
        return "bg-gray-500/20 text-gray-300 border-gray-500/30";
    }
  };

  // Compute status based on matriculations
  const computedStatus = (() => {
    const hasAvailable = vehicle.matriculations.some((m) => m.status === 'available');
    const hasRented = vehicle.matriculations.some((m) => m.status === 'rented');
    const hasMaintenance = vehicle.matriculations.some((m) => m.status === 'maintenance');
    if (hasAvailable) return 'available';
    if (hasRented) return 'rented';
    if (hasMaintenance) return 'maintenance';
    return 'unavailable';
  })();

  // Format date helper
  const formatDate = (date: string | Date | undefined) => {
    if (!date) return "N/A";
    const parsedDate = typeof date === 'string' ? new Date(date) : date;
    return isNaN(parsedDate.getTime())
      ? "N/A"
      : format(parsedDate, "d MMMM yyyy", { locale: fr });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="glass-car max-w-3xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-foreground">
            <CarIcon className="w-5 h-5 text-primary" />
            Détails du véhicule
          </DialogTitle>
          <DialogDescription>
            {vehicle.brand} {vehicle.model}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Vehicle Images */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {vehicle.imageUrls && vehicle.imageUrls.length > 0 ? (
              vehicle.imageUrls.map((url, index) => (
                <div
                  key={index}
                  className="aspect-video bg-gradient-to-br from-accent to-muted rounded-lg flex items-center justify-center"
                >
                  <img
                    src={`${import.meta.env.VITE_API_BASE_PUBLIC}${url}`}
                    alt={`${vehicle.brand} ${vehicle.model} image ${index + 1}`}
                    className="w-full h-full object-cover rounded-lg"
                  />
                </div>
              ))
            ) : (
              <div className="aspect-video bg-gradient-to-br from-accent to-muted rounded-lg flex items-center justify-center">
                <CarIcon className="w-24 h-24 text-muted-foreground" />
              </div>
            )}
          </div>

          {/* Basic Info */}
          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
              <Info className="w-5 h-5 text-primary" />
              Informations générales
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="text-sm font-medium text-muted-foreground">
                  Marque
                </span>
                <p className="text-foreground">{vehicle.brand || "N/A"}</p>
              </div>
              <div>
                <span className="text-sm font-medium text-muted-foreground">
                  Modèle
                </span>
                <p className="text-foreground">{vehicle.model || "N/A"}</p>
              </div>
              <div>
                <span className="text-sm font-medium text-muted-foreground">
                  Type
                </span>
                <Badge className={getTypeColor(vehicle.type)}>
                  {vehicle.type ? vehicle.type.charAt(0).toUpperCase() + vehicle.type.slice(1) : "N/A"}
                </Badge>
              </div>
              <div>
                <span className="text-sm font-medium text-muted-foreground">
                  Statut
                </span>
                <Badge className={getStatusColor(computedStatus)}>
                  {computedStatus === "available"
                    ? "Disponible"
                    : computedStatus === "rented"
                    ? "Loué"
                    : computedStatus === "maintenance"
                    ? "Maintenance"
                    : "Indisponible"}
                </Badge>
              </div>
              <div>
                <span className="text-sm font-medium text-muted-foreground">
                  Carburant
                </span>
                <p className="text-foreground">{vehicle.fuel || "N/A"}</p>
              </div>
              <div>
                <span className="text-sm font-medium text-muted-foreground">
                  Sièges
                </span>
                <p className="text-foreground">{vehicle.seats || "N/A"}</p>
              </div>
              <div>
                <span className="text-sm font-medium text-muted-foreground">
                  Transmission
                </span>
                <p className="text-foreground">{vehicle.transmission ? vehicle.transmission.charAt(0).toUpperCase() + vehicle.transmission.slice(1) : "N/A"}</p>
              </div>
              <div>
                <span className="text-sm font-medium text-muted-foreground">
                  Année
                </span>
                <p className="text-foreground">{vehicle.year || "N/A"}</p>
              </div>
            </div>
          </div>

          <Separator />

          {/* Pricing */}
          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-primary" />
              Tarification
            </h3>
            <div className="flex items-center justify-between p-4 bg-muted/20 rounded-lg">
              <span className="text-muted-foreground">Prix par jour</span>
              <span className="text-2xl font-bold text-primary">
                {vehicle.pricePerDay ? `${vehicle.pricePerDay}TND` : "N/A"}
              </span>
            </div>
          </div>

          <Separator />

          {/* Matriculations */}
          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
              Immatriculations
            </h3>
            {vehicle.matriculations && vehicle.matriculations.length > 0 ? (
              vehicle.matriculations.map((matriculation, index) => (
                <div key={matriculation.plateNumber || index} className="p-4 bg-muted/20 rounded-lg">
                  <div className="grid grid-cols-2 gap-4 mb-2">
                    <div>
                      <span className="text-sm font-medium text-muted-foreground">
                        Plaque
                      </span>
                      <p className="text-foreground">{matriculation.plateNumber || "N/A"}</p>
                    </div>
                    <div>
                      <span className="text-sm font-medium text-muted-foreground">
                        Statut Actuelle
                      </span>
                      <Badge className={getStatusColor(matriculation.status)}>
                        {matriculation.status === "available"
                          ? "Disponible"
                          : matriculation.status === "rented"
                          ? "Loué"
                          : matriculation.status === "maintenance"
                          ? "Maintenance"
                          : "Indisponible"}
                      </Badge>
                    </div>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-muted-foreground">
                      Périodes d'indisponibilité
                    </span>
                    {matriculation.unavailablePeriods && matriculation.unavailablePeriods.length > 0 ? (
                      <div className="mt-2">
                        <div className="grid grid-cols-3 gap-2 text-sm font-medium text-muted-foreground">
                          <span>Début</span>
                          <span>Fin</span>
                        </div>
                        {matriculation.unavailablePeriods.map((period, idx) => (
                          <div
                            key={`${period.startDate}-${period.reservationId}-${idx}`}
                            className="grid grid-cols-3 gap-2 text-foreground"
                          >
                            <span>{formatDate(period.startDate)}</span>
                            <span>{formatDate(period.endDate)}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-foreground mt-1">Aucune période d'indisponibilité</p>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <p className="text-foreground">Aucune immatriculation disponible</p>
            )}
          </div>

          <Separator />

          {/* System Info */}
          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
              <Calendar className="w-5 h-5 text-primary" />
              Informations système
            </h3>
            <div className="grid grid-cols-1 gap-4">
              <div>
                <span className="text-sm font-medium text-muted-foreground">
                  Ajouté le
                </span>
                <p className="text-foreground">
                  {formatDate(vehicle.createdAt)}
                </p>
              </div>

            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
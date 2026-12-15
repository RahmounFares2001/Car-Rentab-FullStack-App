import { Calendar, Eye, RotateCcw } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Prolongation, Reservation, User, Car } from "@/types";

interface ProlongationCardProps {
  prolongation: Prolongation;
  onUpdateStatus?: (prolongation: Prolongation) => void;
  onViewDetails?: (prolongation: Prolongation) => void;
}

export function ProlongationCard({ prolongation, onUpdateStatus, onViewDetails }: ProlongationCardProps) {
  const getStatusColor = (status: Prolongation["status"]) => {
    switch (status) {
      case "pending": return "bg-yellow-500/20 text-yellow-300 border-yellow-500/30";
      case "accepted": return "bg-green-500/20 text-green-300 border-green-500/30";
      case "rejected": return "bg-red-500/20 text-red-300 border-red-500/30";
      case "waiting_for_payment": return "bg-blue-500/20 text-blue-300 border-blue-500/30";
      default: return "bg-gray-500/20 text-gray-300 border-gray-500/30";
    }
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  const reservation = typeof prolongation.reservation === "object" ? prolongation.reservation : { user: {} as User, car: {} as Car } as Reservation;
  const user = typeof reservation.user === "object" ? reservation.user : { fullName: "Utilisateur inconnu", email: "N/A" } as User;
  const car = typeof reservation.car === "object" && reservation.car !== null && "brand" in reservation.car && "model" in reservation.car
    ? reservation.car
    : { brand: "Véhicule", model: "inconnu", pricePerDay: 0 } as Car;

  const additionalDays = Math.ceil(
    (new Date(prolongation.newDropoffDate).getTime() - new Date(reservation.dropoffDate).getTime()) / (1000 * 60 * 60 * 24)
  );

  return (
    <Card className="glass-card hover-scale">
      <CardContent className="p-4">
        <div className="space-y-3">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-lg font-semibold">{user.fullName}</h3>
              <p className="text-sm text-gray-500">{user.email}</p>
            </div>
            <Badge className={getStatusColor(prolongation.status)}>
              {prolongation.status === "pending" && "En attente"}
              {prolongation.status === "accepted" && "Acceptée"}
              {prolongation.status === "rejected" && "Rejetée"}
              {prolongation.status === "waiting_for_payment" && "En attente de paiement"}
            </Badge>
          </div>

          <div className="space-y-2">
            <div className="text-sm text-gray-700">
              {car.brand} {car.model}
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Calendar className="w-4 h-4 text-white" />
              <span className="text-gray-500">
                Nouvelle date de restitution: {formatDate(prolongation.newDropoffDate)}
              </span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <span className="text-gray-500">({additionalDays} jour{additionalDays > 1 ? "s" : ""} supplémentaires)</span>
            </div>
            <div className="text-sm text-gray-500">
              Paiement: {prolongation.paymentStatus === "paid" ? "Payé" : "Non payé"}
            </div>
          </div>

          {(onUpdateStatus || onViewDetails) && (
            <div className="flex gap-2 pt-2">
              {onUpdateStatus && prolongation.status !== "accepted" && prolongation.status !== "rejected" && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onUpdateStatus(prolongation)}
                >
                  <RotateCcw className="w-4 h-4 mr-1" />
                  Mettre à jour
                </Button>
              )}
              {onViewDetails && (
                <Button
                  size="sm"
                  onClick={() => onViewDetails(prolongation)}
                  className="bg-gray-200"
                >
                  <Eye className="w-4 h-4 mr-1" />
                  Détails
                </Button>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
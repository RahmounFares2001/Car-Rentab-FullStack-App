import { Calendar, Eye, RotateCcw } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Reservation, User, Car } from "@/types";

interface ReservationCardProps {
  reservation: Reservation;
  onUpdateStatus?: (reservation: Reservation) => void;
  onViewDetails?: (reservation: Reservation) => void;
}

export function ReservationCard({ reservation, onUpdateStatus, onViewDetails }: ReservationCardProps) {
  const getStatusColor = (status: Reservation['status'], paymentPercentage?: number) => {
    if (status === 'paid' && paymentPercentage === 30) {
      return 'bg-blue-500/20 text-blue-300 border-blue-500/30';
    }
    if (status === 'paid' && paymentPercentage === 100) {
      return 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30';
    }
    switch (status) {
      case 'pending': return 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30';
      case 'confirmed': return 'bg-green-500/20 text-green-300 border-green-500/30';
      case 'rejected': return 'bg-red-500/20 text-red-300 border-red-500/30';
      case 'cancelled': return 'bg-red-500/20 text-red-300 border-red-500/30';
      case 'completed': return 'bg-gray-500/20 text-gray-300 border-gray-500/30';
      default: return 'bg-gray-500/20 text-gray-300 border-gray-500/30';
    }
  };

  const getStatusLabel = (status: Reservation['status'], paymentPercentage?: number) => {
    if (status === 'paid' && paymentPercentage === 30) {
      return 'Payée 30%';
    }
    if (status === 'paid' && paymentPercentage === 100) {
      return 'Payée 100%';
    }
    switch (status) {
      case 'pending': return 'En attente';
      case 'confirmed': return 'Confirmée';
      case 'rejected': return 'Rejetée';
      case 'cancelled': return 'Annulée';
      case 'completed': return 'Terminée';
      default: return status;
    }
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  const user = typeof reservation.user === 'object' && reservation.user !== null
    ? reservation.user as User
    : { fullName: 'Utilisateur inconnu', email: 'N/A' };

  const car = typeof reservation.car === 'object' && reservation.car !== null && 'brand' in reservation.car && 'model' in reservation.car && 'pricePerDay' in reservation.car
    ? reservation.car as Car
    : { brand: 'Véhicule', model: 'inconnu', pricePerDay: 0 };

  const rentalDays = Math.ceil(
    (new Date(reservation.dropoffDate).getTime() - new Date(reservation.pickupDate).getTime()) / (1000 * 60 * 60 * 24)
  );
  const totalPrice = car.pricePerDay && Number.isFinite(car.pricePerDay) && rentalDays > 0
    ? `${(car.pricePerDay * rentalDays).toFixed(2)}€`
    : 'N/A';

  const isUpdateButtonVisible = !['rejected', 'completed'].includes(reservation.status);

  return (
    <Card className="glass-card hover-scale">
      <CardContent className="p-4">
        <div className="space-y-3">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-lg font-semibold">{user.fullName}</h3>
              {/* <p className="text-sm text-gray-500">{user.email}</p> */}
            </div>
            <Badge className={getStatusColor(reservation.status, reservation.paymentPercentage)}>
              {getStatusLabel(reservation.status, reservation.paymentPercentage)}
            </Badge>
          </div>

          <div className="space-y-2">
            <div className="text-sm text-gray-400">
              {car.brand} {car.model}
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Calendar className="w-4 h-4 text-white" />
              <span className="text-gray-500">
                Du {formatDate(reservation.pickupDate)} au {formatDate(reservation.dropoffDate)}
              </span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <span className="text-lg font-bold text-gray-200">{totalPrice}</span>
              <span className="text-gray-500">({rentalDays} jours)</span>
            </div>
          </div>
          
          {(isUpdateButtonVisible || onViewDetails) && (
            <div className="flex gap-2 pt-2">
              {isUpdateButtonVisible && onUpdateStatus && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onUpdateStatus(reservation)}
                >
                  <RotateCcw className="w-4 h-4 mr-1" />
                  Mettre à jour
                </Button>
              )}
              {onViewDetails && (
                <Button
                  size="sm"
                  onClick={() => onViewDetails(reservation)}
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
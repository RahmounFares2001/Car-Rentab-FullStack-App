import { Eye, RotateCcw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Reservation, User, Car } from "@/types";
import { format, parseISO } from "date-fns";

interface ReservationTableProps {
  reservations: Reservation[];
  onUpdateStatus: (reservation: Reservation) => void;
  onViewDetails: (reservation: Reservation) => void;
}

export function ReservationTable({ reservations, onUpdateStatus, onViewDetails }: ReservationTableProps) {
  const getStatusColor = (status: Reservation['status'], paymentPercentage?: number) => {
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

  const formatDate = (date: string) => {
    const parsedDate = parseISO(date);
    // Extraire les composants de la date en UTC
    const year = parsedDate.getUTCFullYear();
    const month = String(parsedDate.getUTCMonth() + 1).padStart(2, '0');
    const day = String(parsedDate.getUTCDate()).padStart(2, '0');
    return `${day}/${month}/${year}`;
  };

  return (
    <div className="glass-card overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Nom Complet</TableHead>
            <TableHead>Véhicule</TableHead>
            <TableHead>Date</TableHead>
            <TableHead>Statut</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {reservations.map((reservation) => {
            const user = typeof reservation.user === 'object' && reservation.user !== null
              ? reservation.user as User
              : { fullName: 'Utilisateur inconnu', email: 'N/A' };

            const car = typeof reservation.car === 'object' && reservation.car !== null && 'brand' in reservation.car && 'model' in reservation.car
              ? reservation.car as Car
              : { brand: 'Véhicule', model: 'inconnu', pricePerDay: 0 };

            const rentalDays = Math.ceil(
              (new Date(reservation.dropoffDate).getTime() - new Date(reservation.pickupDate).getTime()) / (1000 * 60 * 60 * 24)
            );

            const isUpdateButtonVisible = !['rejected', 'completed'].includes(reservation.status);

            return (
              <TableRow key={reservation._id}>
                <TableCell>{user.fullName}</TableCell>
                <TableCell>{car?.brand} {car?.model}</TableCell>
                <TableCell>
                  {formatDate(reservation.pickupDate)} - {formatDate(reservation.dropoffDate)}
                </TableCell>
                <TableCell>
                  <Badge className={getStatusColor(reservation.status, reservation.paymentPercentage)}>
                    {getStatusLabel(reservation.status, reservation.paymentPercentage)}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      onClick={() => onViewDetails(reservation)}
                      className="bg-gray-200 text-black"
                    >
                      <Eye className="w-4 h-4 mr-1" />
                      Détails
                    </Button>
                    {isUpdateButtonVisible && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => onUpdateStatus(reservation)}
                      >
                        <RotateCcw className="w-4 h-4 mr-1" />
                        Mettre à jour
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
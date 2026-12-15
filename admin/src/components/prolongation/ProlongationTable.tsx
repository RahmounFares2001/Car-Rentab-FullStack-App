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
import { Prolongation, Reservation, User, Car } from "@/types";

interface ProlongationTableProps {
  prolongations: Prolongation[];
  onUpdateStatus: (prolongation: Prolongation) => void;
  onViewDetails: (prolongation: Prolongation) => void;
}

export function ProlongationTable({ prolongations, onUpdateStatus, onViewDetails }: ProlongationTableProps) {
  const getStatusColor = (status: Prolongation["status"]) => {
    switch (status) {
      case "pending": return "bg-yellow-500/20 text-yellow-300 border-yellow-500/30";
      case "accepted": return "bg-green-500/20 text-green-300 border-green-500/30";
      case "rejected": return "bg-red-500/20 text-red-300 border-red-500/30";
      case "waiting_for_payment": return "bg-blue-500/20 text-blue-300 border-blue-500/30";
      default: return "bg-gray-500/20 text-gray-300 border-gray-500/30";
    }
  };

  const getStatusLabel = (status: Prolongation["status"]) => {
    switch (status) {
      case "pending": return "En attente";
      case "accepted": return "Acceptée";
      case "rejected": return "Rejetée";
      case "waiting_for_payment": return "En attente de paiement";
      default: return status;
    }
  };

  const formatDate = (date: string) => {
    try {
      return new Date(date).toLocaleDateString("fr-FR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });
    } catch {
      return "Date invalide";
    }
  };

  return (
    <div className="glass-card overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Nom Complet</TableHead>
            <TableHead>Véhicule</TableHead>
            <TableHead>Nouvelle Date</TableHead>
            <TableHead>Jours Suppl.</TableHead>
            <TableHead>Statut</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {prolongations.map((prolongation) => {
            // Safely handle null or undefined reservation
            const reservation = prolongation.reservation && typeof prolongation.reservation === "object"
              ? prolongation.reservation as Reservation
              : null;

            // Provide fallback values for user and car
            const user = reservation?.user && typeof reservation.user === "object"
              ? reservation.user as User
              : { fullName: "Utilisateur inconnu" } as User;

            const car = reservation?.car && typeof reservation.car === "object" && "brand" in reservation.car && "model" in reservation.car
              ? reservation.car as Car
              : { brand: "Véhicule", model: "inconnu" } as Car;

            // Avoid calculating additionalDays if reservation or dates are invalid
            let additionalDays = prolongation.additionalDays;
            if (!additionalDays && reservation?.dropoffDate) {
              try {
                additionalDays = Math.ceil(
                  (new Date(prolongation.newDropoffDate).getTime() - new Date(reservation.dropoffDate).getTime()) / (1000 * 60 * 60 * 24)
                );
              } catch {
                additionalDays = 0; // Fallback if date calculation fails
              }
            }

            return (
              <TableRow key={prolongation._id}>
                <TableCell>{user.fullName || "Utilisateur inconnu"}</TableCell>
                <TableCell>{car.brand && car.model ? `${car.brand} ${car.model}` : "Véhicule inconnu"}</TableCell>
                <TableCell>{formatDate(prolongation.newDropoffDate)}</TableCell>
                <TableCell>{additionalDays >= 0 ? additionalDays : "N/A"}</TableCell>
                <TableCell>
                  <Badge className={getStatusColor(prolongation.status)}>
                    {getStatusLabel(prolongation.status)}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      onClick={() => onViewDetails(prolongation)}
                      className="bg-gray-200 text-black"
                    >
                      <Eye className="w-4 h-4 mr-1" />
                      Détails
                    </Button>
                    {prolongation.status !== "accepted" && prolongation.status !== "rejected" && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => onUpdateStatus(prolongation)}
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
import { Edit, Eye, Trash2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Car } from "@/types";

interface VehicleCardProps {
  vehicle: Car;
  computedStatus: 'available' | 'rented' | 'maintenance' | 'unavailable';
  onEdit: (vehicle: Car) => void;
  onViewDetails: (vehicle: Car) => void;
  onDelete: (id: string) => void;
}

export function VehicleCard({ vehicle, computedStatus, onEdit, onViewDetails, onDelete }: VehicleCardProps) {
  const getTypeColor = (type: Car['type']) => {
    switch (type) {
      case 'luxe': return 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30';
      case 'SUV': return 'bg-blue-500/20 text-blue-300 border-blue-500/30';
      case 'economique': return 'bg-green-500/20 text-green-300 border-green-500/30';
      default: return 'bg-gray-500/20 text-gray-300 border-gray-500/30';
    }
  };

  const getStatusColor = (status: 'available' | 'rented' | 'maintenance' | 'unavailable') => {
    switch (status) {
      case 'available': return 'bg-green-500/20 text-green-300 border-green-500/30';
      case 'rented': return 'bg-red-500/20 text-red-300 border-red-500/30';
      case 'maintenance': return 'bg-orange-500/20 text-orange-300 border-orange-500/30';
      case 'unavailable': return 'bg-gray-500/20 text-gray-300 border-gray-500/30';
    }
  };

  return (
    <Card className="glass-card hover-scale group cursor-pointer">
      <CardContent className="p-0">
        <div className="aspect-video bg-gradient-to-br from-accent to-muted rounded-t-lg flex items-center justify-center">
          {vehicle.imageUrls?.[0] ? (
            <img
              src={`${import.meta.env.VITE_API_BASE_PUBLIC}${vehicle.imageUrls[0]}`}
              alt={`${vehicle.brand} ${vehicle.model}`}
              className="w-full h-full object-cover rounded-t-lg"
            />
          ) : (
            <div className="text-muted-foreground text-sm">Aucune image disponible</div>
          )}
        </div>
        <div className="p-4 space-y-3">
          <div>
            <h3 className="text-lg font-semibold text-foreground">
              {vehicle.brand} {vehicle.model}
            </h3>
            <div className="flex gap-2 mt-2">
              <Badge className={getTypeColor(vehicle.type)}>
                {vehicle.type.charAt(0).toUpperCase() + vehicle.type.slice(1)}
              </Badge>
              <Badge className={getStatusColor(computedStatus)}>
                {computedStatus === 'available' ? 'Disponible' :
                 computedStatus === 'rented' ? 'Loué' :
                 computedStatus === 'maintenance' ? 'Maintenance' : 'Indisponible'}
              </Badge>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="text-2xl font-bold text-primary">
              {vehicle.pricePerDay}
              <span className="text-sm font-normal text-muted-foreground">/jour</span>
            </div>

            <div className="flex gap-1">
              <Button
                size="sm"
                variant="outline"
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit(vehicle);
                }}
                className="opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <Edit className="w-4 h-4" />
              </Button>
              <Button
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  onViewDetails(vehicle);
                }}
                className="opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <Eye className="w-4 h-4" />
              </Button>
              <Button
                size="sm"
                variant="destructive"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(vehicle._id);
                }}
                className="opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
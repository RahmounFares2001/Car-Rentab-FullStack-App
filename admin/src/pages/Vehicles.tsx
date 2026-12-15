import { useState, useMemo, useEffect } from "react";
import { Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Car } from "@/types";
import { VehicleCard } from "@/components/VehicleCard";
import { VehicleDetailsModal } from "@/components/VehicleDetailsModal";
import { PaginationControls } from "@/components/common/PaginationControls";
import { useAutoRefresh } from "@/hooks/useAutoRefresh";
import { useGetCars, useDeleteCar } from "@/hooks/apiCalls/useCar";
import { AddCarForm } from "@/components/vehicles/AddVehicleForm";
import { EditCarForm } from "@/components/vehicles/EditVehicleForm";

const ITEMS_PER_PAGE = 40;

export default function Vehicles() {
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [isAddFormOpen, setIsAddFormOpen] = useState(false);
  const [isEditFormOpen, setIsEditFormOpen] = useState(false);
  const [editingCar, setEditingCar] = useState<Car | undefined>();
  const [selectedCarForDetails, setSelectedCarForDetails] = useState<Car | null>(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [carToDelete, setCarToDelete] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { cars, total, loading, error, refetch } = useGetCars({
    type: typeFilter === "all" ? undefined : typeFilter,
    status: statusFilter === "all" ? undefined : statusFilter,
    search: searchTerm || undefined,
    page: currentPage,
    limit: ITEMS_PER_PAGE,
  });

  const { deleteCar, deleted, error: deleteError } = useDeleteCar();

  useAutoRefresh(
    refetch,
    isAddFormOpen || isEditFormOpen || isDetailsModalOpen || isDeleteModalOpen
  );

  useEffect(() => {
    if (deleted) {
      setIsDeleteModalOpen(false);
      setCarToDelete(null);
      refetch();
    }
    if (deleteError) {
      alert(`Erreur lors de la suppression: ${deleteError}`);
    }
  }, [deleted, deleteError, refetch]);

  const confirmDelete = async () => {
    if (!carToDelete) return;
    setIsSubmitting(true);
    try {
      await deleteCar(carToDelete);
    } finally {
      setIsSubmitting(false);
    }
  };

  const totalPages = Math.ceil(total / ITEMS_PER_PAGE);

  const paginatedCars = useMemo(() => {
    if (!cars) return [];
    return cars
      .map((car) => {
        const hasAvailable = car.matriculations.some((m) => m.status === "available");
        const hasRented = car.matriculations.some((m) => m.status === "rented");
        const hasMaintenance = car.matriculations.some((m) => m.status === "maintenance");

        let computedStatus: "available" | "rented" | "maintenance" | "unavailable" = "unavailable";
        if (hasAvailable) computedStatus = "available";
        else if (hasRented) computedStatus = "rented";
        else if (hasMaintenance) computedStatus = "maintenance";

        return { ...car, computedStatus };
      })
      .filter((car) => statusFilter === "all" || car.computedStatus === statusFilter)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [cars, statusFilter]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Gestion des Véhicules</h1>
          <p className="text-muted-foreground mt-1">
            {total} véhicule{total > 1 ? "s" : ""} au total
          </p>
        </div>
        <Button
          onClick={() => setIsAddFormOpen(true)}
          className="premium-gradient text-black font-medium"
        >
          <Plus className="w-4 h-4 mr-2" />
          Ajouter un véhicule
        </Button>
      </div>

      <div className="glass-card p-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
            <Input
              placeholder="Rechercher par marque ou modèle..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              className="pl-10"
            />
          </div>

          <Select
            value={typeFilter}
            onValueChange={(value) => {
              setTypeFilter(value);
              setCurrentPage(1);
            }}
          >
            <SelectTrigger className="w-[150px]">
              <SelectValue placeholder="Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous types</SelectItem>
              <SelectItem value="economique">Économique</SelectItem>
              <SelectItem value="SUV">SUV</SelectItem>
              <SelectItem value="luxe">Luxe</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={statusFilter}
            onValueChange={(value) => {
              setStatusFilter(value);
              setCurrentPage(1);
            }}
          >
            <SelectTrigger className="w-[150px]">
              <SelectValue placeholder="Statut" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous statuts</SelectItem>
              <SelectItem value="available">Disponible</SelectItem>
              <SelectItem value="rented">Loué</SelectItem>
              <SelectItem value="maintenance">Maintenance</SelectItem>
              <SelectItem value="unavailable">Indisponible</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {loading && <p>Chargement des véhicules...</p>}
      {error && <p className="text-red-500">{error}</p>}
      {!loading && !error && paginatedCars.length === 0 && (
        <p className="text-muted-foreground">Aucun véhicule trouvé.</p>
      )}
      {!loading && !error && paginatedCars.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {paginatedCars.map((car) => (
            <VehicleCard
              key={car._id}
              vehicle={car}
              computedStatus={car.computedStatus}
              onEdit={(c) => {
                setEditingCar(c);
                setIsEditFormOpen(true);
              }}
              onViewDetails={(c) => {
                setSelectedCarForDetails(c);
                setIsDetailsModalOpen(true);
              }}
              onDelete={(id) => {
                setCarToDelete(id);
                setIsDeleteModalOpen(true);
              }}
            />
          ))}
        </div>
      )}

      <PaginationControls
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
      />

      <AddCarForm
        open={isAddFormOpen}
        onClose={() => setIsAddFormOpen(false)}
        onAdd={() => {
          setIsAddFormOpen(false);
          setCurrentPage(1);
          refetch();
        }}
        refetch={refetch}
      />

      {editingCar && (
        <EditCarForm
          open={isEditFormOpen}
          onClose={() => {
            setIsEditFormOpen(false);
            setEditingCar(undefined);
          }}
          onEdit={() => {
            setEditingCar(undefined);
            setIsEditFormOpen(false);
            refetch();
          }}
          car={editingCar}
          refetch={refetch}
        />
      )}

      {selectedCarForDetails && (
        <VehicleDetailsModal
          isOpen={isDetailsModalOpen}
          onClose={() => {
            setIsDetailsModalOpen(false);
            setSelectedCarForDetails(null);
          }}
          vehicle={selectedCarForDetails}
        />
      )}

      <Dialog open={isDeleteModalOpen} onOpenChange={() => setIsDeleteModalOpen(false)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmer la suppression</DialogTitle>
            <DialogDescription>
              Êtes-vous sûr de vouloir supprimer ce véhicule ? Cette action est irréversible.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setIsDeleteModalOpen(false)}>
              Annuler
            </Button>
            <Button variant="destructive" onClick={confirmDelete} disabled={isSubmitting}>
              {isSubmitting ? "Suppression..." : "Supprimer"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

import { useState, useMemo } from "react";
import { Search, Calendar, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ReservationUpdateModal } from "@/components/ReservationUpdateModal";
import { NewReservationModal } from "@/components/NewReservationModal";
import { ReservationDetailsModal } from "@/components/ReservationDetailsModal";
import { ReservationTable } from "@/components/ReservationTable";
import { PaginationControls } from "@/components/common/PaginationControls";
import { useAutoRefresh } from "@/hooks/useAutoRefresh";
import { useGetReservations, useUpdateReservation } from "@/hooks/apiCalls/useReservation";
import { Reservation } from "@/types";

const ITEMS_PER_PAGE = 10;

export default function Reservations() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedReservation, setSelectedReservation] = useState<Reservation | null>(null);
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [isNewReservationModalOpen, setIsNewReservationModalOpen] = useState(false);
  const [selectedReservationForDetails, setSelectedReservationForDetails] =
    useState<Reservation | null>(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);

  const { reservations, total, loading, error, refetch } = useGetReservations({
    search: searchTerm || undefined,
    status: statusFilter === "all" ? undefined : statusFilter,
    page: currentPage,
    limit: ITEMS_PER_PAGE,
  });

  const { updateReservation } = useUpdateReservation();

  useAutoRefresh(
    refetch,
    isUpdateModalOpen || isNewReservationModalOpen || isDetailsModalOpen
  );

  const totalPages = Math.ceil(total / ITEMS_PER_PAGE);

  const sortedReservations = useMemo(() => {
    return [...reservations].sort((a, b) => {
      const dateA = new Date(a.createdAt).getTime();
      const dateB = new Date(b.createdAt).getTime();
      if (dateA !== dateB) return dateB - dateA;

      const [hA, mA] = a.pickupTime.split(":").map(Number);
      const [hB, mB] = b.pickupTime.split(":").map(Number);
      return hB * 60 + mB - (hA * 60 + mA);
    });
  }, [reservations]);

  const handleUpdateStatus = (reservation: Reservation) => {
    setSelectedReservation(reservation);
    setIsUpdateModalOpen(true);
  };

  const handleReservationUpdate = async (updatedReservation: Reservation) => {
    await updateReservation(updatedReservation._id, updatedReservation);
    setIsUpdateModalOpen(false);
    setSelectedReservation(null);
    refetch();
  };

  const handleViewDetails = (reservation: Reservation) => {
    setSelectedReservationForDetails(reservation);
    setIsDetailsModalOpen(true);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Gestion des Réservations</h1>
          <p className="text-muted-foreground mt-1">
            {total} réservation{total > 1 ? "s" : ""} au total
          </p>
        </div>
        <Button
          className="text-black font-medium bg-gray-200"
          onClick={() => setIsNewReservationModalOpen(true)}
        >
          <Plus className="w-4 h-4 mr-2" />
          Nouvelle réservation
        </Button>
      </div>

      <div className="glass-card p-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
            <Input
              placeholder="Rechercher par nom, email ou véhicule..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              className="pl-10"
            />
          </div>
          <Select
            value={statusFilter}
            onValueChange={(value) => {
              setStatusFilter(value);
              setCurrentPage(1);
            }}
          >
            <SelectTrigger className="w-[220px]">
              <SelectValue placeholder="Statut" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous les statuts</SelectItem>
              <SelectItem value="pending">En attente</SelectItem>
              <SelectItem value="confirmed payée 30%">Confirmée (payée 30%)</SelectItem>
              <SelectItem value="confirmed payée 100%">Confirmée (payée 100%)</SelectItem>
              <SelectItem value="payée (30%) en attente de confirmation">
                Payée (30%) en attente de confirmation
              </SelectItem>
              <SelectItem value="payée (100%) en attente de confirmation">
                Payée (100%) en attente de confirmation
              </SelectItem>
              <SelectItem value="rejected">Rejetée</SelectItem>
              <SelectItem value="cancelled">Annulée</SelectItem>
              <SelectItem value="completed">Terminée</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {loading && <p>Chargement des réservations...</p>}
      {error && <p className="text-red-500">{error}</p>}
      {!loading && !error && sortedReservations.length === 0 && (
        <div className="text-center py-12">
          <Calendar className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground text-lg">Aucune réservation trouvée</p>
        </div>
      )}
      {!loading && !error && sortedReservations.length > 0 && (
        <ReservationTable
          reservations={sortedReservations}
          onUpdateStatus={handleUpdateStatus}
          onViewDetails={handleViewDetails}
        />
      )}

      <PaginationControls
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
      />

      {selectedReservation && (
        <ReservationUpdateModal
          isOpen={isUpdateModalOpen}
          onClose={() => {
            setIsUpdateModalOpen(false);
            setSelectedReservation(null);
            refetch();
          }}
          reservation={selectedReservation}
          onUpdate={handleReservationUpdate}
        />
      )}

      <NewReservationModal
        isOpen={isNewReservationModalOpen}
        onClose={() => {
          setIsNewReservationModalOpen(false);
          refetch();
        }}
        onAdd={() => {
          setIsNewReservationModalOpen(false);
          refetch();
        }}
      />

      {selectedReservationForDetails && (
        <ReservationDetailsModal
          isOpen={isDetailsModalOpen}
          onClose={() => {
            setIsDetailsModalOpen(false);
            setSelectedReservationForDetails(null);
            refetch();
          }}
          reservation={selectedReservationForDetails}
        />
      )}
    </div>
  );
}

import { useState, useMemo, useEffect } from "react";
import { Search, Calendar } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Prolongation } from "@/types";
import { ProlongationTable } from "@/components/prolongation/ProlongationTable";
import { ProlongationUpdateModal } from "@/components/prolongation/ProlongationUpdateModal";
import { ProlongationDetailsModal } from "@/components/prolongation/ProlongationDetailsModal";
import { PaginationControls } from "@/components/common/PaginationControls";
import { useAutoRefresh } from "@/hooks/useAutoRefresh";
import {
  useGetProlongations,
  useUpdateProlongation,
} from "@/hooks/apiCalls/useProlongation";
import { useToast } from "@/hooks/use-toast";

const ITEMS_PER_PAGE = 10;

export default function Prolongations({ licenseIDNumber }: { licenseIDNumber?: string }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedProlongation, setSelectedProlongation] = useState<Prolongation | null>(null);
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [selectedProlongationForDetails, setSelectedProlongationForDetails] =
    useState<Prolongation | null>(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);

  const { prolongations, total, loading, error, refetch } = useGetProlongations({
    licenseIDNumber,
    search: searchTerm || undefined,
    status: statusFilter === "all" ? undefined : statusFilter,
    page: currentPage,
    limit: ITEMS_PER_PAGE,
  });

  const { updateProlongation, error: updateError } = useUpdateProlongation();
  const { toast } = useToast();

  useEffect(() => {
    const errMsg = error || updateError;
    if (errMsg) {
      toast({ title: "Erreur", description: errMsg, variant: "destructive" });
    }
  }, [error, updateError, toast]);

  useAutoRefresh(refetch, isUpdateModalOpen || isDetailsModalOpen);

  const totalPages = Math.ceil(total / ITEMS_PER_PAGE);

  const sortedProlongations = useMemo(() => {
    return [...prolongations].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [prolongations]);

  const handleProlongationUpdate = async (id: string, data: Partial<Prolongation>) => {
    try {
      await updateProlongation(id, data);
      toast({
        title: "Succès",
        description: `Demande de prolongation mise à jour (Statut: ${data.status})`,
      });
      setIsUpdateModalOpen(false);
      setSelectedProlongation(null);
      refetch();
    } catch (err: any) {
      toast({ title: "Erreur", description: err.message, variant: "destructive" });
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Gestion des Prolongations</h1>
          <p className="text-muted-foreground mt-1">
            {total} prolongation{total > 1 ? "s" : ""} au total
          </p>
        </div>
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
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Statut" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous les statuts</SelectItem>
              <SelectItem value="pending">En attente</SelectItem>
              <SelectItem value="waiting_for_payment">En attente de paiement</SelectItem>
              <SelectItem value="accepted">Acceptée</SelectItem>
              <SelectItem value="rejected">Rejetée</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {loading && <p>Chargement des prolongations...</p>}
      {error && <p className="text-red-500">{error}</p>}
      {!loading && !error && sortedProlongations.length === 0 && (
        <div className="text-center py-12">
          <Calendar className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground text-lg">Aucune prolongation trouvée</p>
        </div>
      )}
      {!loading && !error && sortedProlongations.length > 0 && (
        <ProlongationTable
          prolongations={sortedProlongations}
          onUpdateStatus={(p) => {
            setSelectedProlongation(p);
            setIsUpdateModalOpen(true);
          }}
          onViewDetails={(p) => {
            setSelectedProlongationForDetails(p);
            setIsDetailsModalOpen(true);
          }}
        />
      )}

      <PaginationControls
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
      />

      {selectedProlongation && (
        <ProlongationUpdateModal
          isOpen={isUpdateModalOpen}
          onClose={() => {
            setIsUpdateModalOpen(false);
            setSelectedProlongation(null);
          }}
          prolongation={selectedProlongation}
          onUpdate={handleProlongationUpdate}
        />
      )}

      {selectedProlongationForDetails && (
        <ProlongationDetailsModal
          isOpen={isDetailsModalOpen}
          onClose={() => {
            setIsDetailsModalOpen(false);
            setSelectedProlongationForDetails(null);
          }}
          prolongation={selectedProlongationForDetails}
        />
      )}
    </div>
  );
}

import { useState } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { User } from "@/types";
import { ClientCard } from "@/components/ClientCard";
import { ClientDetailsModal } from "@/components/ClientDetailsModal";
import { PaginationControls } from "@/components/common/PaginationControls";
import { useGetUsers } from "@/hooks/apiCalls/useUsers";

const ITEMS_PER_PAGE = 22;

export default function Clients() {
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedClientForDetails, setSelectedClientForDetails] = useState<User | null>(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);

  const { users, total, loading, error, refetch } = useGetUsers({
    search: searchTerm,
    page: currentPage,
    limit: ITEMS_PER_PAGE,
  });

  const totalPages = Math.ceil(total / ITEMS_PER_PAGE);

  const handleViewDetails = (client: User) => {
    setSelectedClientForDetails(client);
    setIsDetailsModalOpen(true);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Gestion des Clients</h1>
          <p className="text-muted-foreground mt-1">
            {total} client{total > 1 ? "s" : ""} au total
          </p>
        </div>
      </div>

      <div className="glass-card p-4">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
          <Input
            placeholder="Rechercher un client..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            className="pl-10"
          />
        </div>
      </div>

      {loading && <div className="text-center py-12">Chargement...</div>}
      {error && (
        <div className="text-center py-12 text-destructive">
          Erreur: {error}
          <Button variant="link" onClick={refetch} className="ml-2">
            Réessayer
          </Button>
        </div>
      )}

      {!loading && !error && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {users.map((client) => (
            <ClientCard
              key={client._id}
              client={client}
              onEdit={() => {}}
              onViewDetails={handleViewDetails}
            />
          ))}
        </div>
      )}

      {!loading && !error && users.length === 0 && (
        <div className="text-center py-12">
          <p className="text-muted-foreground text-lg">Aucun client trouvé</p>
        </div>
      )}

      <PaginationControls
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
      />

      {selectedClientForDetails && (
        <ClientDetailsModal
          isOpen={isDetailsModalOpen}
          onClose={() => {
            setIsDetailsModalOpen(false);
            setSelectedClientForDetails(null);
          }}
          client={selectedClientForDetails}
        />
      )}
    </div>
  );
}

import { useState } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface PaginationControlsProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  maxVisiblePages?: number;
}

export function PaginationControls({
  currentPage,
  totalPages,
  onPageChange,
  maxVisiblePages = 7,
}: PaginationControlsProps) {
  const [pageInput, setPageInput] = useState("");

  if (totalPages <= 1) return null;

  const getVisiblePages = () => {
    if (totalPages <= maxVisiblePages) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const half = Math.floor(maxVisiblePages / 2);
    let start = Math.max(1, currentPage - half);
    const end = Math.min(totalPages, start + maxVisiblePages - 1);
    if (end - start + 1 < maxVisiblePages) {
      start = Math.max(1, end - maxVisiblePages + 1);
    }
    return Array.from({ length: end - start + 1 }, (_, i) => start + i);
  };

  const handlePageSearch = () => {
    const pageNumber = parseInt(pageInput, 10);
    if (isNaN(pageNumber) || pageNumber < 1 || pageNumber > totalPages) {
      setPageInput("");
      return;
    }
    onPageChange(pageNumber);
    setPageInput("");
  };

  return (
    <div className="flex justify-center items-center gap-2 flex-wrap">
      <Button
        variant="outline"
        onClick={() => onPageChange(Math.max(1, currentPage - 1))}
        disabled={currentPage === 1}
      >
        Précédent
      </Button>

      {getVisiblePages().map((page) => (
        <Button
          key={page}
          variant={currentPage === page ? "default" : "outline"}
          onClick={() => onPageChange(page)}
          className={currentPage === page ? "premium-gradient text-black" : ""}
        >
          {page}
        </Button>
      ))}

      {totalPages > maxVisiblePages && (
        <div className="flex items-center gap-2">
          <Input
            type="number"
            placeholder="Page"
            value={pageInput}
            onChange={(e) => setPageInput(e.target.value)}
            className="w-20"
            min="1"
            max={totalPages}
          />
          <Button
            variant="outline"
            onClick={handlePageSearch}
            disabled={
              !pageInput ||
              isNaN(parseInt(pageInput, 10)) ||
              parseInt(pageInput, 10) < 1 ||
              parseInt(pageInput, 10) > totalPages
            }
          >
            <Search className="w-4 h-4 mr-2" />
            Aller
          </Button>
        </div>
      )}

      <Button
        variant="outline"
        onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
        disabled={currentPage === totalPages}
      >
        Suivant
      </Button>
    </div>
  );
}

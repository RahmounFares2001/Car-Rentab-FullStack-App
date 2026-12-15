import { Suspense } from "react";
import ConfirmationResult from "@/components/booking/ConfirmationResult";

export default function ReservationConfirmationPage() {
  return (
    <Suspense fallback={<div className="pt-28 text-center">Chargement...</div>}>
      <ConfirmationResult mode="reservation" />
    </Suspense>
  );
}

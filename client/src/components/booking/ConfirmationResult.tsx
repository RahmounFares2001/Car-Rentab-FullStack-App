"use client";

import axios from "axios";
import { useEffect, useState, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslation } from "react-i18next";
import { API_BASE } from "@/lib/api";

interface ConfirmationResultProps {
  mode: "reservation" | "prolongation";
}

export default function ConfirmationResult({ mode }: ConfirmationResultProps) {
  const { t } = useTranslation();
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [errorMessage, setErrorMessage] = useState("");

  const isProlongation = mode === "prolongation";

  const confirmPayment = useCallback(
    async (
      paymentRef: string,
      orderId: string,
      entityId: string,
      retries = 3,
      delay = 1000
    ) => {
      const endpoint = isProlongation
        ? `${API_BASE}/api/prolongation/confirmation`
        : `${API_BASE}/api/clientReservation/confirm`;

      const params = isProlongation
        ? { payment_ref: paymentRef, orderId, prolongation_id: entityId }
        : { payment_ref: paymentRef, orderId, reservation_id: entityId };

      try {
        await axios.get(endpoint, {
          headers: { "Content-Type": "application/json" },
          params,
        });
        setStatus("success");
      } catch (error: any) {
        const msg = error.response?.data?.message || error.message || "";
        if (retries > 0 && msg.includes("Payment not completed")) {
          await new Promise((resolve) => setTimeout(resolve, delay));
          return confirmPayment(paymentRef, orderId, entityId, retries - 1, delay * 2);
        }
        setStatus("error");
        setErrorMessage(
          error.response?.data?.message ||
            t(isProlongation ? "prolongation_error_message" : "confirmation_error_message")
        );
      }
    },
    [isProlongation, t]
  );

  useEffect(() => {
    const paymentRefs = searchParams.getAll("payment_ref");
    const paymentRef =
      paymentRefs.find((ref) => ref && ref !== "" && ref !== "${paymentRef}") || "";
    const orderId = searchParams.get("orderId");
    const entityId = searchParams.get(isProlongation ? "prolongation_id" : "reservation_id");

    if (paymentRef && orderId && entityId) {
      setStatus("loading");
      confirmPayment(paymentRef, orderId, entityId);
    } else {
      setStatus("error");
      setErrorMessage(
        t(isProlongation ? "invalid_prolongation_link" : "invalid_confirmation_link")
      );
    }
  }, [searchParams, isProlongation, confirmPayment, t]);

  return (
    <div className="container mx-auto px-2 sm:px-4 pt-28 md:py-28">
      <div className="max-w-2xl mx-auto text-center">
        {status === "loading" && (
          <div className="mb-8">
            <div className="h-16 w-16 text-green-600 mx-auto mb-4" />
            <h1 className="text-2xl sm:text-3xl font-bold text-green-600 mb-2">
              {t("processing")}
            </h1>
            <p className="text-xs sm:text-lg text-gray-600">
              {t(isProlongation ? "confirm_prolongation_message" : "confirm_reservation_message")}
            </p>
          </div>
        )}

        {status === "success" && (
          <>
            <div className="mb-8">
              <div className="h-16 w-16 text-green-600 mx-auto mb-4" />
              <h1 className="text-2xl sm:text-3xl font-bold text-green-600 mb-2">
                {t(isProlongation ? "prolongation_confirmed" : "reservation_confirmed")}
              </h1>
              <p className="text-xs sm:text-lg text-gray-600">
                {t(
                  isProlongation
                    ? "prolongation_confirmed_message"
                    : "reservation_confirmed_message"
                )}
              </p>
            </div>

            <div className="mb-8 flex flex-col gap-5 border px-2 sm:px-6 md:px-8 py-6 md:py-8 rounded">
              <h2 className="sm:text-xl md:text-2xl font-semibold">{t("what_happens_next")}</h2>
              <div className="space-y-4 text-left text-sm sm:text-md md:text-lg">
                <div className="flex items-start space-x-3">
                  <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-green-600 font-bold text-sm">1</span>
                  </div>
                  <div>
                    <h3 className="font-semibold">{t("contact_step")}</h3>
                    <p className="text-gray-600 text-xs sm:text-sm">{t("contact_step_desc")}</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-green-600 font-bold text-sm">2</span>
                  </div>
                  <div>
                    <h3 className="font-semibold">
                      {t(isProlongation ? "extend_rental" : "vehicle_pickup")}
                    </h3>
                    <p className="text-gray-600 text-xs sm:text-sm">
                      {t(isProlongation ? "extend_rental_desc" : "vehicle_pickup_desc")}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-green-50 border border-green-200 rounded-lg p-6 mb-8">
              <h3 className="font-semibold text-green-800 mb-2">{t("need_help")}</h3>
              <p className="text-green-700 text-sm mb-4">{t("need_help_desc")}</p>
              <div className="space-y-1 text-sm text-green-700">
                <p>📧 info@rentacar.dz</p>
                <p>📧 reservations@rentacar.dz</p>
                <p>📞 +213000000000</p>
                <p>WhatsApp (24h/24) +213000000000</p>
                <p>🕒 {t("contact_hours")}</p>
              </div>
            </div>

            <div className="mt-12 text-center">
              <h2 className="sm:text-xl md:text-2xl font-bold mb-2 sm:mb-4">
                {t("thank_you_trust")}
              </h2>
              <p className="text-gray-600 mb-4 sm:mb-6 text-xs sm:text-sm md:text-lg">
                {t("trust_message")}
              </p>
              <div className="text-green-600 font-semibold text-lg cursor-pointer mb-5">
                {t("brand_name")}
              </div>
            </div>
          </>
        )}

        {status === "error" && (
          <div className="mb-8">
            <div className="h-16 w-16 text-red-600 mx-auto mb-4" />
            <h1 className="text-2xl sm:text-3xl font-bold text-red-600 mb-2">
              {t("confirmation_error")}
            </h1>
            <p className="text-xs sm:text-lg text-gray-600">{errorMessage}</p>
            <p className="text-xs sm:text-sm text-gray-600 mt-4">
              {t("contact_support_message")}
            </p>
            <div className="mt-4 space-y-1 text-sm text-gray-700">
              <p>📧 support@rentacar.dz</p>
              <p>📞 +213000000000</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

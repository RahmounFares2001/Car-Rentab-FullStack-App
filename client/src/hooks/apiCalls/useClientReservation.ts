"use client";

import { useState } from "react";
import axios from "axios";
import { ReservationData } from "@/types";
import { API_BASE } from "@/lib/api";

const CLIENT_RES_API = `${API_BASE}/api/clientReservation`;

export const useCreateClientReservation = () => {
  const [created, setCreated] = useState(false);
  const [payUrl, setPayUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createReservation = async (
    data: ReservationData,
    files: { identityDoc?: File | null; license?: File | null } = {}
  ) => {
    setLoading(true);
    setError(null);
    setPayUrl(null);
    setCreated(false);

    try {
      const {
        user,
        carId,
        matriculation,
        pickupLocation,
        dropoffLocation,
        pickupDate,
        dropoffDate,
        pickupTime,
        dropoffTime,
        paymentPercentage,
        flightNumber,
        currency,
      } = data;

      if (!user || !user.fullName || !user.email || !user.phone || !user.licenseIDNumber) {
        throw new Error("Incomplete user data");
      }
      if (
        !carId ||
        !matriculation ||
        !pickupLocation ||
        !dropoffLocation ||
        !pickupDate ||
        !dropoffDate ||
        !pickupTime ||
        !dropoffTime ||
        !paymentPercentage
      ) {
        throw new Error("Incomplete reservation data");
      }
      if (user.isNewClient && (!files.identityDoc || !files.license)) {
        throw new Error("Identity and license documents are required for new clients");
      }

      const formData = new FormData();
      formData.append("user[id]", user.id || "");
      formData.append("user[fullName]", user.fullName.trim());
      formData.append("user[email]", user.email.trim());
      formData.append("user[phone]", user.phone.trim());
      formData.append("user[isNewClient]", Boolean(user.isNewClient).toString());
      formData.append("user[licenseIDNumber]", user.licenseIDNumber.trim());
      formData.append("carId", carId);
      formData.append("matriculation", matriculation);
      formData.append("pickupLocation", pickupLocation);
      formData.append("dropoffLocation", dropoffLocation);
      formData.append("pickupDate", pickupDate);
      formData.append("dropoffDate", dropoffDate);
      formData.append("pickupTime", pickupTime);
      formData.append("dropoffTime", dropoffTime);
      formData.append("paymentPercentage", paymentPercentage.toString());
      formData.append("currency", currency);
      if (flightNumber && flightNumber.trim()) {
        formData.append("flightNumber", flightNumber.trim());
      }

      if (user.isNewClient) {
        if (files.identityDoc instanceof File && files.identityDoc.size > 0) {
          formData.append("identity", files.identityDoc);
        } else {
          throw new Error("Valid identity document is required for new clients");
        }
        if (files.license instanceof File && files.license.size > 0) {
          formData.append("license", files.license);
        } else {
          throw new Error("Valid license document is required for new clients");
        }
      }

      const response = await axios.post(CLIENT_RES_API, formData, {
        timeout: 60000,
        headers: { "Content-Type": "multipart/form-data" },
        maxContentLength: Infinity,
        maxBodyLength: Infinity,
      });

      if (!response.data.payUrl) {
        throw new Error("Payment URL not provided by the server");
      }

      setCreated(true);
      setPayUrl(response.data.payUrl);
      return response.data;
    } catch (err: any) {
      const status = err.response?.status || 500;
      const message =
        err.response?.data?.message ||
        (err.response?.data?.errors
          ? `Failed to create reservation: ${err.response.data.errors.join(", ")}`
          : err.code === "ECONNABORTED"
            ? "Request timed out. Please check your network connection."
            : `Failed to create reservation: ${err.message}`);

      const details = err.response?.data?.details || {};
      setError(message);
      setCreated(false);
      throw { message, cause: { status, details } };
    } finally {
      setLoading(false);
    }
  };

  return { createReservation, created, error, loading, payUrl };
};

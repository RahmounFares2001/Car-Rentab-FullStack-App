"use client";

import { useState } from "react";
import axios from "axios";
import { Reservation } from "@/types";
import { API_BASE } from "@/lib/api";

const RESERVATION_API = `${API_BASE}/api/reservation`;

export const useGetReservationByLicenseId = () => {
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const fetchReservation = async (licenseIDNumber: string) => {
    if (!licenseIDNumber) {
      setError("License ID number is required");
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const res = await axios.get(`${RESERVATION_API}/license/${encodeURIComponent(licenseIDNumber)}`);
      setReservations(Array.isArray(res.data.data) ? res.data.data : []);
      setError(null);
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to fetch active reservations");
      setReservations([]);
    } finally {
      setLoading(false);
    }
  };

  return { reservations, loading, error, fetchReservation };
};

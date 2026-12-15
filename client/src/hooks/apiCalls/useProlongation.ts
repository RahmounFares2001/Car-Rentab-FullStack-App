"use client";

import { useState } from "react";
import axios from "axios";
import { API_BASE } from "@/lib/api";

const PROLONGATION_API = `${API_BASE}/api/prolongation`;

export const useCreateProlongation = () => {
  const [created, setCreated] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createProlongation = async (data: {
    reservation: string;
    newDropoffDate: string;
    totalPrice: number;
    reduction: number;
  }) => {
    try {
      const response = await axios.post(PROLONGATION_API, data, { withCredentials: true });
      setCreated(true);
      setError(null);
      return response.data;
    } catch (err: any) {
      const errorMessage =
        err.response?.data?.message || "Échec de la création de la prolongation";
      setError(errorMessage);
      setCreated(false);
      throw new Error(errorMessage);
    }
  };

  return { createProlongation, created, error };
};

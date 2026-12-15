"use client";

import { useState } from "react";
import axios from "axios";
import { User } from "@/types";
import { API_BASE } from "@/lib/api";

const USER_API = `${API_BASE}/api/user`;

export const useGetUserByLicenseID = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const fetchUser = async (licenseIDNumber: string | undefined) => {
    if (!licenseIDNumber) return;
    setLoading(true);
    try {
      const res = await axios.get(`${USER_API}/license`, {
        params: { licenseIDNumber },
      });
      setUser(res.data.data);
      setError(null);
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to fetch user by license ID");
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  return { user, loading, error, fetchUser };
};

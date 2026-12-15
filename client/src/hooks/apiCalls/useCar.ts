"use client";

import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { Car } from "@/types";
import { API_BASE } from "@/lib/api";

const CAR_API = `${API_BASE}/api/car`;

export const useGetCars = (params: {
  type?: string;
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
}) => {
  const [cars, setCars] = useState<Car[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState<number>(0);

  const paramsKey = JSON.stringify(params);

  useEffect(() => {
    let isMounted = true;

    const loadCars = async () => {
      try {
        setLoading(true);
        const res = await axios.get(CAR_API, { params, withCredentials: true });
        const data = res.data.data || [];
        const validatedCars = data.map((car: Car) => ({
          ...car,
          matriculations: Array.isArray(car.matriculations) ? car.matriculations : [],
        }));
        if (isMounted) {
          setCars(validatedCars);
          setTotal(res.data.total || 0);
          setError(null);
        }
      } catch (err: any) {
        if (isMounted) {
          setError(err.response?.data?.message || "Failed to fetch cars");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadCars();
    return () => {
      isMounted = false;
    };
  }, [paramsKey, refreshKey]);

  const refetch = useCallback(() => {
    setRefreshKey((prev) => prev + 1);
  }, []);

  return { cars, total, loading, error, refetch };
};

export const useGetCarById = (id: string | undefined) => {
  const [car, setCar] = useState<Car | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCar = useCallback(async () => {
    if (!id) return;
    try {
      setLoading(true);
      const res = await axios.get(`${CAR_API}/${id}`, { withCredentials: true });
      const carData = res.data.data;
      if (carData && Array.isArray(carData.matriculations)) {
        carData.matriculations = carData.matriculations.map((m: any) => ({
          ...m,
          unavailablePeriods: Array.isArray(m.unavailablePeriods) ? m.unavailablePeriods : [],
        }));
      }
      setCar(carData || null);
      setError(null);
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to fetch car");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchCar();
  }, [fetchCar]);

  return { car, loading, error, refetch: fetchCar };
};

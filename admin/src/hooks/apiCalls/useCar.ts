import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { Car } from '@/types';

const API_BASE = `${import.meta.env.VITE_API_BASE}/api/car`;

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

    const load = async () => {
      try {
        setLoading(true);
        const res = await axios.get(API_BASE, { params, withCredentials: true });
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
          setError(err.response?.data?.message || 'Failed to fetch cars');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    load();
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
      const res = await axios.get(`${API_BASE}/${id}`, { withCredentials: true });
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
      setError(err.response?.data?.message || 'Failed to fetch car');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchCar();
  }, [fetchCar]);

  return { car, loading, error, refetch: fetchCar };
};

export const useCreateCar = () => {
  const [created, setCreated] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  const createCar = async (data: Omit<Car, '_id' | 'createdAt'>, imageFiles: File[] | null) => {
    setLoading(true);
    setError(null);
    try {
      const formData = new FormData();
      Object.entries(data).forEach(([key, value]) => {
        if (key === 'matriculations') {
          formData.append(key, JSON.stringify(value));
        } else if (value !== undefined) {
          formData.append(key, value.toString());
        }
      });

      if (imageFiles && imageFiles.length > 0) {
        imageFiles.forEach((file) => formData.append('images', file, file.name));
      }

      const response = await axios.post(API_BASE, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        withCredentials: true,
        timeout: 300000,
      });

      setCreated(true);
      return response.data;
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || err.message || 'Failed to create car';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return { createCar, created, error, loading };
};

export const useUpdateCar = () => {
  const [updated, setUpdated] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const updateCar = async (
    id: string,
    data: Partial<Car>,
    imageFiles: File[] | null,
    deletedImageUrls: string[] | null
  ) => {
    try {
      const formData = new FormData();
      if (data.brand) formData.append('brand', data.brand);
      if (data.model) formData.append('model', data.model);
      if (data.type) formData.append('type', data.type);
      if (data.pricePerDay) formData.append('pricePerDay', data.pricePerDay.toString());
      if (data.fuel) formData.append('fuel', data.fuel);
      if (data.seats) formData.append('seats', data.seats.toString());
      if (data.transmission) formData.append('transmission', data.transmission);
      if (data.year) formData.append('year', data.year.toString());
      if (data.matriculations) formData.append('matriculations', JSON.stringify(data.matriculations));
      if (deletedImageUrls && deletedImageUrls.length > 0) {
        formData.append('deletedImageUrls', JSON.stringify(deletedImageUrls));
      }
      if (imageFiles && imageFiles.length > 0) {
        imageFiles.forEach((file) => formData.append('images', file));
      }

      const response = await axios.put(`${API_BASE}/${id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        withCredentials: true,
        timeout: 300000,
      });

      setUpdated(true);
      setError(null);
      return response.data.data;
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Failed to update car';
      setError(errorMessage);
      setUpdated(false);
      throw new Error(errorMessage);
    }
  };

  return { updateCar, updated, error };
};

export const useDeleteCar = () => {
  const [deleted, setDeleted] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const deleteCar = async (id: string) => {
    try {
      await axios.delete(`${API_BASE}/${id}`, { withCredentials: true });
      setDeleted(true);
      setError(null);
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Failed to delete car';
      setError(errorMessage);
      setDeleted(false);
      throw new Error(errorMessage);
    }
  };

  return { deleteCar, deleted, error };
};

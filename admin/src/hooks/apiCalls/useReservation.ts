import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { Reservation } from '@/types';
import { isValid, parseISO } from 'date-fns';

const API_BASE = `${import.meta.env.VITE_API_BASE}/api/reservation`;

export const useGetReservations = (params: {
  search?: string;
  status?: string;
  page?: number;
  limit?: number;
}) => {
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchReservations = async () => {
    try {
      const res = await axios.get(API_BASE, { params, withCredentials: true });
      setReservations(res.data.data || []);
      setTotal(res.data.total || 0);
      setError(null);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to fetch reservations');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReservations();
  }, [JSON.stringify(params)]);

  return { reservations, total, loading, error, refetch: fetchReservations };
};

export const useGetReservationById = (id: string | undefined) => {
  const [reservation, setReservation] = useState<Reservation | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchReservation = async () => {
    if (!id) return;
    try {
      const res = await axios.get(`${API_BASE}/${id}`, { withCredentials: true });
      setReservation(res.data.data || null);
      setError(null);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to fetch reservation');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReservation();
  }, [id]);

  return { reservation, loading, error, refetch: fetchReservation };
};

export const useCreateReservation = () => {
  const [created, setCreated] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  const createReservation = useCallback(async (
    data: Omit<Reservation, '_id' | 'createdAt'>,
    isNewClient: boolean,
    userData?: { fullName: string; email: string; phone: string; licenseIDNumber: string },
    files?: { identity?: File; license?: File }
  ) => {
    setLoading(true);
    try {
      // Validate required reservation fields
      const requiredFields = [
        'car', 'matriculation', 'pickupLocation', 'dropoffLocation',
        'pickupDate', 'dropoffDate', 'pickupTime', 'dropoffTime', 'totalPrice'
      ];
      const missingFields = requiredFields.filter(field => !data[field as keyof typeof data] && data[field as keyof typeof data] !== 0);
      if (missingFields.length > 0) {
        throw new Error(`Les champs suivants sont requis : ${missingFields.join(', ')}`);
      }

      // Validate dates
      const pickup = parseISO(data.pickupDate);
      const dropoff = parseISO(data.dropoffDate);
      if (!isValid(pickup) || !isValid(dropoff)) {
        throw new Error('Les dates sélectionnées ne sont pas valides');
      }
      if (pickup >= dropoff) {
        throw new Error('La date de restitution doit être après la date de prise en charge');
      }

      // Validate payment percentage for specific statuses
      if ((data.status === 'paid' || data.status === 'confirmed') && !data.paymentPercentage) {
        throw new Error("Le pourcentage de paiement est requis pour les statuts 'Payée' ou 'Confirmée'");
      }

      // Validate matriculation by fetching car data
      const carId = typeof data.car === 'string' ? data.car : data.car?._id;
      if (!carId) {
        throw new Error('ID du véhicule requis');
      }
      const carResponse = await axios.get(`${import.meta.env.VITE_API_BASE}/api/car/${carId}`, { withCredentials: true });
      const car = carResponse.data.data;
      if (!car || !Array.isArray(car.matriculations)) {
        throw new Error('Véhicule ou données d\'immatriculation non trouvées');
      }

      const matriculationDoc = car.matriculations.find((m: any) => m.plateNumber === data.matriculation);
      if (!matriculationDoc) {
        throw new Error('Immatriculation non trouvée');
      }

      // Check for date overlaps
      const unavailablePeriods = Array.isArray(matriculationDoc.unavailablePeriods) ? matriculationDoc.unavailablePeriods : [];
      const hasOverlap = unavailablePeriods.some((period: any) => {
        try {
          const periodStart = parseISO(period.startDate);
          const periodEnd = parseISO(period.endDate);
          return isValid(periodStart) && isValid(periodEnd) &&
                 pickup <= periodEnd && dropoff >= periodStart;
        } catch {
          return false;
        }
      });
      if (hasOverlap) {
        throw new Error("L'immatriculation sélectionnée n'est pas disponible pour les dates choisies");
      }

      const formData = new FormData();

      // Append reservation fields directly
      formData.append('car', carId);
      formData.append('matriculation', data.matriculation || '');
      formData.append('pickupLocation', data.pickupLocation || '');
      formData.append('dropoffLocation', data.dropoffLocation || '');
      formData.append('pickupDate', data.pickupDate || '');
      formData.append('dropoffDate', data.dropoffDate || '');
      formData.append('pickupTime', data.pickupTime || '');
      formData.append('dropoffTime', data.dropoffTime || '');
      formData.append('status', data.status || 'pending');
      if (data.paymentPercentage) {
        formData.append('paymentPercentage', data.paymentPercentage.toString());
      }
      formData.append('totalPrice', data.totalPrice.toString());
      formData.append('amountPaid', data.amountPaid?.toString() || '0');
      if (data.flightNumber) {
        formData.append('flightNumber', data.flightNumber);
      }
      formData.append('isNewClient', isNewClient.toString());

      // Handle user data based on client type
      if (isNewClient) {
        if (!userData) {
          throw new Error('Données utilisateur requises pour les nouveaux clients');
        }
        const requiredUserFields = ['fullName', 'email', 'phone', 'licenseIDNumber'];
        const missingUserFields = requiredUserFields.filter(field => !userData[field as keyof typeof userData]?.trim());
        if (missingUserFields.length > 0) {
          throw new Error(`Les champs utilisateur suivants sont requis : ${missingUserFields.join(', ')}`);
        }
        formData.append('user', JSON.stringify({
          fullName: userData.fullName.trim(),
          email: userData.email.trim(),
          phone: userData.phone.trim(),
          licenseIDNumber: userData.licenseIDNumber.trim(),
        }));
        if (files?.identity) {
          formData.append('identity', files.identity);
        }
        if (files?.license) {
          formData.append('license', files.license);
        }
      } else {
        const userId = typeof data.user === 'string' ? data.user : data.user?._id;
        if (!userId) {
          throw new Error('ID utilisateur requis pour les clients existants');
        }
        formData.append('user', JSON.stringify({ id: userId }));
      }

      const response = await axios.post(API_BASE, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        withCredentials: true,
      });

      setCreated(true);
      setError(null);
      return response.data;
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || err.message || 'Failed to create reservation';
      console.error('Create reservation error:', {
        message: errorMessage,
        status: err.response?.status,
        data: err.response?.data,
        missingFields: err.response?.data?.missingFields || [],
      });
      setError(errorMessage);
      setCreated(false);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  return { createReservation, created, error, loading };
};

export const useUpdateReservation = () => {
  const [updated, setUpdated] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const updateReservation = async (id: string, data: Partial<Reservation>) => {
    try {
      const payload = {
        ...data,
        userId: data.user && (typeof data.user === 'string' ? data.user : data.user._id),
        fullName: data.user && typeof data.user !== 'string' ? data.user.fullName : undefined,
        car: data.car && (typeof data.car === 'string' ? data.car : data.car._id),
      };
      const response = await axios.put(`${API_BASE}/${id}`, payload, { withCredentials: true });
      setUpdated(true);
      setError(null);
      return response.data;
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Failed to update reservation';
      setError(errorMessage);
      setUpdated(false);
      throw new Error(errorMessage);
    }
  };

  return { updateReservation, updated, error };
};

export const useDeleteReservation = () => {
  const [deleted, setDeleted] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const deleteReservation = async (id: string) => {
    try {
      await axios.delete(`${API_BASE}/${id}`, { withCredentials: true });
      setDeleted(true);
      setError(null);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to delete reservation');
      setDeleted(false);
      throw new Error(err.response?.data?.message || 'Failed to delete reservation');
    }
  };

  return { deleteReservation, deleted, error };
};
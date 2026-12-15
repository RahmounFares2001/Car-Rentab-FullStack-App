import { useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE = `${import.meta.env.VITE_API_BASE}/api/agency`;

// Agency type
export interface Agency {
  _id?: string;
  name: string;
  address: string;
  isAirport?: boolean;
}

// GET all agencies
export const useGetAgencies = () => {
  const [agencies, setAgencies] = useState<Agency[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchAgencies = async () => {
      try {
        const res = await axios.get(`${API_BASE}`);
        setAgencies(res.data.data);
      } catch (err: any) {
        setError(err.response?.data?.message || 'Failed to fetch agencies');
      } finally {
        setLoading(false);
      }
    };

    fetchAgencies();
  }, []);

  return { agencies, loading, error };
};

// GET agency by ID
export const useGetAgencyById = (id: string | undefined) => {
  const [agency, setAgency] = useState<Agency | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;

    const fetchAgency = async () => {
      try {
        const res = await axios.get(`${API_BASE}/${id}`);
        setAgency(res.data.data);
      } catch (err: any) {
        setError(err.response?.data?.message || 'Failed to fetch agency');
      } finally {
        setLoading(false);
      }
    };

    fetchAgency();
  }, [id]);

  return { agency, loading, error };
};

// CREATE agency
export const useCreateAgency = () => {
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<boolean>(false);

  const createAgency = async (data: Agency) => {
    try {
      await axios.post(`${API_BASE}`, data);
      setCreated(true);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create agency');
    }
  };

  return { createAgency, error, created };
};

// UPDATE agency
export const useUpdateAgency = () => {
  const [error, setError] = useState<string | null>(null);
  const [updated, setUpdated] = useState<boolean>(false);

  const updateAgency = async (id: string, data: Partial<Agency>) => {
    try {
      await axios.put(`${API_BASE}/${id}`, data);
      setUpdated(true);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to update agency');
    }
  };

  return { updateAgency, error, updated };
};

// DELETE agency
export const useDeleteAgency = () => {
  const [error, setError] = useState<string | null>(null);
  const [deleted, setDeleted] = useState<boolean>(false);

  const deleteAgency = async (id: string) => {
    try {
      await axios.delete(`${API_BASE}/${id}`);
      setDeleted(true);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to delete agency');
    }
  };

  return { deleteAgency, error, deleted };
};

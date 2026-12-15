import { useState, useEffect } from "react";
import axios from "axios";

const API_BASE = `${import.meta.env.VITE_API_BASE}/api/prolongation`;


export const useGetProlongations = (params) => {
  const [prolongations, setProlongations] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchProlongations = async () => {
    try {
      const res = await axios.get(API_BASE, { params, withCredentials: true });
      setProlongations(res.data.data || []);
      setTotal(res.data.total || 0);
      setError(null);
    } catch (err) {
      setError(err.response?.data?.message || "Échec de la récupération des prolongations");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProlongations();
  }, [JSON.stringify(params)]);

  return { prolongations, total, loading, error, refetch: fetchProlongations };
};

export const useGetProlongationById = (id, licenseIDNumber) => {
  const [prolongation, setProlongation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchProlongation = async () => {
    if (!id) return;
    try {
      const res = await axios.get(`${API_BASE}/${id}`, {
        params: licenseIDNumber ? { licenseIDNumber } : {},
        withCredentials: true,
      });
      setProlongation(res.data.data || null);
      setError(null);
    } catch (err) {
      setError(err.response?.data?.message || "Échec de la récupération de la prolongation");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProlongation();
  }, [id, licenseIDNumber]);

  return { prolongation, loading, error, refetch: fetchProlongation };
};

export const useCreateProlongation = () => {
  const [created, setCreated] = useState(false);
  const [error, setError] = useState(null);

  const createProlongation = async (data) => {
    try {
      const response = await axios.post(API_BASE, data, { withCredentials: true });
      setCreated(true);
      setError(null);
      return response.data;
    } catch (err) {
      const errorMessage = err.response?.data?.message || "Échec de la création de la prolongation";
      setError(errorMessage);
      setCreated(false);
      throw new Error(errorMessage);
    }
  };

  return { createProlongation, created, error };
};

export const useUpdateProlongation = () => {
  const [updated, setUpdated] = useState(false);
  const [error, setError] = useState(null);

  const updateProlongation = async (id, data) => {
    try {
      const response = await axios.put(`${API_BASE}/${id}`, data, { withCredentials: true });
      setUpdated(true);
      setError(null);
      return response.data;
    } catch (err) {
      const errorMessage = err.response?.data?.message || "Échec de la mise à jour de la prolongation";
      setError(errorMessage);
      setUpdated(false);
      throw new Error(errorMessage);
    }
  };

  return { updateProlongation, updated, error };
};

export const useDeleteProlongation = () => {
  const [deleted, setDeleted] = useState(false);
  const [error, setError] = useState(null);

  const deleteProlongation = async (id) => {
    try {
      await axios.delete(`${API_BASE}/${id}`, { withCredentials: true });
      setDeleted(true);
      setError(null);
    } catch (err) {
      const errorMessage = err.response?.data?.message || "Échec de la suppression de la prolongation";
      setError(errorMessage);
      setDeleted(false);
      throw new Error(errorMessage);
    }
  };

  return { deleteProlongation, deleted, error };
};
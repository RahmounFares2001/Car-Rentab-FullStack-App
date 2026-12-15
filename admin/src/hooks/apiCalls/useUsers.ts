import { useState, useEffect } from 'react';
import axios from 'axios';
import { User } from '@/types';


const API_BASE = `${import.meta.env.VITE_API_BASE}/api/user`;


export const useGetUsers = (params: {
  search?: string;
  page?: number;
  limit?: number;
}) => {
  const [users, setUsers] = useState<User[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchUsers = async () => {
    try {
      const res = await axios.get(API_BASE, { params, withCredentials: true });
      setUsers(res.data.data || []);
      setTotal(res.data.total || 0);
      setError(null);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to fetch users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [JSON.stringify(params)]);

  return { users, total, loading, error, refetch: fetchUsers };
};

export const useGetUserById = (id: string | undefined) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;

    const fetchUser = async () => {
      try {
        const res = await axios.get(`${API_BASE}/${id}`);
        setUser(res.data.data);
      } catch (err: any) {
        setError(err.response?.data?.message || 'Failed to fetch user');
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, [id]);

  return { user, loading, error };
};

export const useGetUserByLicenseID = (licenseIDNumber: string | undefined) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const fetchUser = async () => {
    if (!licenseIDNumber) return;
    setLoading(true);
    try {

      const res = await axios.get(`${API_BASE}/license`, {
        params: { licenseIDNumber }
      });
      
      setUser(res.data.data);
      setError(null);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to fetch user by license ID');
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  return { user, loading, error, fetchUser };
};

export const useCreateUser = () => {
  const [created, setCreated] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const createUser = async (formData: FormData) => {
    try {
      const response = await axios.post(API_BASE, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 300000,
      });
      setCreated(true);
      setError(null);
      return response.data.data as User;
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Failed to create user';
      setError(errorMessage);
      setCreated(false);
      throw new Error(errorMessage);
    }
  };

  return { createUser, created, error };
};

export const useUpdateUser = () => {
  const [updated, setUpdated] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const updateUser = async (id: string, data: Partial<User>) => {
    try {
      const response = await axios.put(`${API_BASE}/${id}`, data);
      setUpdated(true);
      setError(null);
      return response.data.data;
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Failed to update user';
      setError(errorMessage);
      setUpdated(false);
      throw new Error(errorMessage);
    }
  };

  return { updateUser, updated, error };
};

export const useDeleteUser = () => {
  const [deleted, setDeleted] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const deleteUser = async (id: string) => {
    try {
      await axios.delete(`${API_BASE}/${id}`);
      setDeleted(true);
      setError(null);
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Failed to delete user';
      setError(errorMessage);
      setDeleted(false);
      throw new Error(errorMessage);
    }
  };

  return { deleteUser, deleted, error };
};
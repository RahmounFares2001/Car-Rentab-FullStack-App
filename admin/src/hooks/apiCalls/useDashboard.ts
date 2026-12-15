import { useState, useEffect } from "react";
import axios from "axios";

interface DashboardStats {
  totalVehicles: number;
  totalClients: number;
  activeClients: number;
  ongoingRentals: number;
  popularVehicles: { nom: string; locations: number }[];
  recentActivity: { action: string; client: string; vehicule: string; time: string }[];
}

export const useDashboard = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = async () => {
    try {
      const res = await axios.get(`${import.meta.env.VITE_API_BASE}/api/dashboard/stats`);
      setStats(res.data.data);
      setError(null);
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to fetch dashboard stats");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Initial fetch
    fetchStats();

    // Set up polling every 30 seconds
    const intervalId = setInterval(() => {
      fetchStats();
    }, 30_000);

    // Cleanup interval on component unmount
    return () => clearInterval(intervalId);
  }, []);

  return { stats, loading, error, refetch: fetchStats };
};
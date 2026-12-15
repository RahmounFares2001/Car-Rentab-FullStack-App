import { useEffect } from "react";

// Polls refetch on an interval while paused is false (e.g. no modals open)
export function useAutoRefresh(refetch: () => void, paused: boolean, intervalMs = 30000) {
  useEffect(() => {
    if (paused) return;
    const intervalId = setInterval(refetch, intervalMs);
    return () => clearInterval(intervalId);
  }, [refetch, paused, intervalMs]);
}

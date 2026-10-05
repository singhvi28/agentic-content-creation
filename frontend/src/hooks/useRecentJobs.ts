import { useState, useEffect, useCallback } from 'react';
import { api } from '../services/api';
import { JobSummaryOut } from '../types/content';

export function useRecentJobs(limit: number = 30) {
  const [jobs, setJobs] = useState<JobSummaryOut[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchJobs = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await api.listRecentJobs(limit);
      setJobs(data || []);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to fetch recent jobs';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, [limit]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  return {
    jobs,
    isLoading,
    error,
    refresh: fetchJobs,
  };
}

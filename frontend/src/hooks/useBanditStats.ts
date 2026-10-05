import { useState, useEffect, useCallback } from 'react';
import { api } from '../services/api';
import { ArmStats, FeedbackItemOut } from '../types/bandit';

export function useBanditStats() {
  const [arms, setArms] = useState<ArmStats[]>([]);
  const [feedbackLogs, setFeedbackLogs] = useState<FeedbackItemOut[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [statsRes, logsRes] = await Promise.all([
        api.getBanditStats(),
        api.getBanditFeedbackLogs(50),
      ]);
      setArms(statsRes.arms || []);
      setFeedbackLogs(logsRes || []);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to fetch bandit stats';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const resetPriors = useCallback(
    async (armId?: string) => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await api.resetBanditPriors(armId);
        await fetchStats();
        return res;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed to reset bandit priors';
        setError(msg);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [fetchStats]
  );

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  return {
    arms,
    feedbackLogs,
    isLoading,
    error,
    refresh: fetchStats,
    resetPriors,
  };
}

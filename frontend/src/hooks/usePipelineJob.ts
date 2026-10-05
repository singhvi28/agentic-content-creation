import { useState, useEffect, useCallback, useRef } from 'react';
import { api } from '../services/api';
import { JobDetailResponse, JobUsageResponse, GenerateRequest, FeedbackRequest } from '../types/content';
import confetti from 'canvas-confetti';

const TERMINAL_STATUSES = new Set(['done', 'failed']);
const PAUSE_STATUSES = new Set(['awaiting_choice']);

export function usePipelineJob(initialJobId: string | null = null) {
  const [activeJobId, setActiveJobId] = useState<string | null>(initialJobId);
  const [jobDetail, setJobDetail] = useState<JobDetailResponse | null>(null);
  const [jobUsage, setJobUsage] = useState<JobUsageResponse | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isPolling, setIsPolling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pollProgress, setPollProgress] = useState(0);

  const pollIntervalRef = useRef<number | null>(null);
  const lastStatusRef = useRef<string | null>(null);

  const clearPolling = useCallback(() => {
    if (pollIntervalRef.current) {
      window.clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }
    setIsPolling(false);
  }, []);

  const fetchJobData = useCallback(async (jobId: string) => {
    try {
      const detail = await api.getJobDetail(jobId);
      setJobDetail(detail);

      // Trigger celebratory confetti on transition to done
      if (lastStatusRef.current !== 'done' && detail.status === 'done') {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#38bdf8', '#818cf8', '#c084fc', '#34d399'],
        });
      }
      lastStatusRef.current = detail.status;

      // Update progress estimation based on status
      switch (detail.status) {
        case 'queued':
          setPollProgress(15);
          break;
        case 'planning':
          setPollProgress(30);
          break;
        case 'drafting':
          setPollProgress(50);
          break;
        case 'critiquing':
          setPollProgress(70);
          break;
        case 'revising':
          setPollProgress(85);
          break;
        case 'awaiting_choice':
          setPollProgress(60);
          break;
        case 'done':
          setPollProgress(100);
          break;
        default:
          setPollProgress(0);
      }

      // Fetch usage if job is done or in progress
      try {
        const usage = await api.getJobUsage(jobId);
        setJobUsage(usage);
      } catch {
        // Usage might not be available yet
      }

      return detail;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to fetch job status';
      setError(msg);
      return null;
    }
  }, []);

  const startPolling = useCallback(
    (jobId: string) => {
      clearPolling();
      setIsPolling(true);
      setError(null);

      // Immediate first check
      fetchJobData(jobId).then(detail => {
        if (detail && (TERMINAL_STATUSES.has(detail.status) || PAUSE_STATUSES.has(detail.status))) {
          clearPolling();
          return;
        }
      });

      // Regular polling interval
      pollIntervalRef.current = window.setInterval(async () => {
        const detail = await fetchJobData(jobId);
        if (detail && (TERMINAL_STATUSES.has(detail.status) || PAUSE_STATUSES.has(detail.status))) {
          clearPolling();
        }
      }, 1200);
    },
    [clearPolling, fetchJobData]
  );

  const startGeneration = useCallback(
    async (request: GenerateRequest) => {
      setIsGenerating(true);
      setError(null);
      setJobDetail(null);
      setJobUsage(null);
      setPollProgress(5);
      lastStatusRef.current = 'queued';

      try {
        const res = await api.generateContent(request);
        setActiveJobId(res.job_id);
        startPolling(res.job_id);
        return res.job_id;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Generation request failed';
        setError(msg);
        throw err;
      } finally {
        setIsGenerating(false);
      }
    },
    [startPolling]
  );

  const pickAbVariant = useCallback(
    async (versionId: string) => {
      if (!activeJobId) return;
      try {
        setError(null);
        await api.chooseAbVariant(activeJobId, versionId);
        // Resume polling for subsequent critique and revise rounds
        startPolling(activeJobId);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed to select variant';
        setError(msg);
      }
    },
    [activeJobId, startPolling]
  );

  const submitFeedback = useCallback(
    async (feedbackReq: FeedbackRequest) => {
      if (!activeJobId) return;
      try {
        setError(null);
        const res = await api.submitFeedback(activeJobId, feedbackReq);
        // Refresh job data
        await fetchJobData(activeJobId);
        return res;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed to submit feedback';
        setError(msg);
        throw err;
      }
    },
    [activeJobId, fetchJobData]
  );

  const loadJob = useCallback(
    (jobId: string) => {
      setActiveJobId(jobId);
      startPolling(jobId);
    },
    [startPolling]
  );

  useEffect(() => {
    if (initialJobId) {
      loadJob(initialJobId);
    }
    return () => clearPolling();
  }, [initialJobId, loadJob, clearPolling]);

  return {
    activeJobId,
    jobDetail,
    jobUsage,
    isGenerating,
    isPolling,
    pollProgress,
    error,
    startGeneration,
    pickAbVariant,
    submitFeedback,
    loadJob,
    refetchJob: () => activeJobId && fetchJobData(activeJobId),
  };
}

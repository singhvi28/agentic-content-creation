import {
  GenerateRequest,
  GenerateResponse,
  JobDetailResponse,
  JobSummaryOut,
  JobUsageResponse,
  FeedbackRequest,
  FeedbackResponse,
  ChooseResponse,
} from '../types/content';
import { BanditStatsResponse, FeedbackItemOut, ResetBanditResponse } from '../types/bandit';
import {
  PromptTemplateOut,
  PromptTemplateCreate,
  PromptTemplateUpdate,
  PromptTemplateStage,
} from '../types/prompts';
import { getStoredSettings } from './storage';

function getBaseUrl(): string {
  const settings = getStoredSettings();
  let url = settings.apiBaseUrl?.trim() || 'http://127.0.0.1:8000';
  if (url.endsWith('/')) {
    url = url.slice(0, -1);
  }
  return url;
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let errorDetail = res.statusText;
    try {
      const json = await res.json();
      if (json.detail) {
        errorDetail = typeof json.detail === 'string' ? json.detail : JSON.stringify(json.detail);
      }
    } catch {
      // Keep statusText
    }
    throw new Error(`API Error (${res.status}): ${errorDetail}`);
  }
  if (res.status === 204) {
    return { ok: true } as T;
  }
  return res.json();
}

export const api = {
  async checkHealth(): Promise<{ status: string }> {
    const res = await fetch(`${getBaseUrl()}/health`);
    return handleResponse<{ status: string }>(res);
  },

  // Content Generation & Pipeline
  async generateContent(req: GenerateRequest): Promise<GenerateResponse> {
    const res = await fetch(`${getBaseUrl()}/content/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req),
    });
    return handleResponse<GenerateResponse>(res);
  },

  async getJobDetail(jobId: string): Promise<JobDetailResponse> {
    const res = await fetch(`${getBaseUrl()}/content/${jobId}`);
    return handleResponse<JobDetailResponse>(res);
  },

  async listRecentJobs(limit: number = 30): Promise<JobSummaryOut[]> {
    const res = await fetch(`${getBaseUrl()}/content/?limit=${limit}`);
    return handleResponse<JobSummaryOut[]>(res);
  },

  async chooseAbVariant(jobId: string, contentVersionId: string): Promise<ChooseResponse> {
    const res = await fetch(`${getBaseUrl()}/content/${jobId}/choose`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content_version_id: contentVersionId }),
    });
    return handleResponse<ChooseResponse>(res);
  },

  async submitFeedback(jobId: string, req: FeedbackRequest): Promise<FeedbackResponse> {
    const res = await fetch(`${getBaseUrl()}/content/${jobId}/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req),
    });
    return handleResponse<FeedbackResponse>(res);
  },

  async getJobUsage(jobId: string): Promise<JobUsageResponse> {
    const res = await fetch(`${getBaseUrl()}/content/${jobId}/usage`);
    return handleResponse<JobUsageResponse>(res);
  },

  // Bandit & Thompson Sampling
  async getBanditStats(): Promise<BanditStatsResponse> {
    const res = await fetch(`${getBaseUrl()}/bandit/stats`);
    return handleResponse<BanditStatsResponse>(res);
  },

  async getBanditFeedbackLogs(limit: number = 50): Promise<FeedbackItemOut[]> {
    const res = await fetch(`${getBaseUrl()}/bandit/feedback?limit=${limit}`);
    return handleResponse<FeedbackItemOut[]>(res);
  },

  async resetBanditPriors(armId?: string): Promise<ResetBanditResponse> {
    const res = await fetch(`${getBaseUrl()}/bandit/reset`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(armId ? { arm_id: armId } : {}),
    });
    return handleResponse<ResetBanditResponse>(res);
  },

  // Prompt Templates
  async listPromptTemplates(
    stage?: PromptTemplateStage | 'All Stages' | string,
    activeOnly: boolean = true
  ): Promise<PromptTemplateOut[]> {
    const params = new URLSearchParams();
    if (stage && stage !== 'All Stages') {
      params.append('stage', stage);
    }
    params.append('active_only', String(activeOnly));
    const res = await fetch(`${getBaseUrl()}/prompts/?${params.toString()}`);
    return handleResponse<PromptTemplateOut[]>(res);
  },

  async createPromptTemplate(data: PromptTemplateCreate): Promise<PromptTemplateOut> {
    const res = await fetch(`${getBaseUrl()}/prompts/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return handleResponse<PromptTemplateOut>(res);
  },

  async patchPromptTemplate(id: string, data: PromptTemplateUpdate): Promise<PromptTemplateOut> {
    const res = await fetch(`${getBaseUrl()}/prompts/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return handleResponse<PromptTemplateOut>(res);
  },

  async deactivatePromptTemplate(id: string): Promise<{ ok: boolean }> {
    const res = await fetch(`${getBaseUrl()}/prompts/${id}`, {
      method: 'DELETE',
    });
    return handleResponse<{ ok: boolean }>(res);
  },
};

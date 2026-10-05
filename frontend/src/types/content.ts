import { Platform, JobType, JobStatus } from './platform';
import { PromptTemplateOut } from './prompts';

export interface ContentVersionOut {
  id: string;
  round: number;
  text: string;
  platform?: Platform | null;
  variant_index?: number | null;
  critic_score?: number | null;
  critic_notes?: string | null;
  bandit_action?: {
    prompt_style?: string;
    [key: string]: unknown;
  } | null;
  created_at: string;
}

export interface CampaignAssetOut {
  platform: Platform | string;
  version_id: string;
  text: string;
  critic_score?: number | null;
  critic_notes?: string | null;
  bandit_action?: {
    prompt_style?: string;
    [key: string]: unknown;
  } | null;
}

export interface AbVariantOut {
  version_id: string;
  variant_index: number;
  text: string;
  bandit_action?: {
    prompt_style?: string;
    [key: string]: unknown;
  } | null;
}

export interface JobDetailResponse {
  job_id: string;
  status: JobStatus;
  brief: string;
  job_type: JobType;
  platform?: Platform | null;
  platforms?: string[] | null;
  shared_plan?: string | null;
  cross_surface_score?: number | null;
  cross_surface_notes?: string | null;
  ab_variants?: number | null;
  chosen_version_id?: string | null;
  prompt_template_id?: string | null;
  prompt_template?: PromptTemplateOut | null;
  versions: ContentVersionOut[];
  assets: CampaignAssetOut[];
  variants: AbVariantOut[];
  final_content?: string | null;
  error_message?: string | null;
}

export interface GenerateRequest {
  brief: string;
  job_type?: JobType;
  platform?: Platform | null;
  include_newsletter?: boolean;
  ab_variants?: number | null;
  prompt_template_id?: string | null;
  llm_model?: string | null;
  llm_api_key?: string | null;
  llm_critic_model?: string | null;
}

export interface GenerateResponse {
  job_id: string;
  status: JobStatus;
}

export interface JobSummaryOut {
  job_id: string;
  created_at: string;
  status: JobStatus;
  job_type: JobType;
  platform?: Platform | null;
  brief: string;
  ab_variants?: number | null;
  llm_model?: string | null;
}

export interface LlmUsageItem {
  id: string;
  job_id?: string | null;
  provider: string;
  model: string;
  operation: string;
  prompt_chars: number;
  completion_chars: number;
  estimated_tokens: number;
  created_at: string;
}

export interface JobUsageResponse {
  job_id: string;
  usages: LlmUsageItem[];
  total_prompt_chars: number;
  total_completion_chars: number;
  total_estimated_tokens: number;
}

export type FeedbackScope = 'asset' | 'pack';

export interface FeedbackRequest {
  scope?: FeedbackScope;
  content_version_id?: string | null;
  rating: number;
  edited_text?: string | null;
}

export interface FeedbackResponse {
  ok: boolean;
}

export interface ChooseRequest {
  content_version_id: string;
}

export interface ChooseResponse {
  ok: boolean;
  status: JobStatus;
}

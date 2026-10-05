export interface ArmStats {
  arm_id: string;
  prompt_style: 'concise' | 'storytelling' | 'data_driven' | string;
  platform: string;
  alpha: number;
  beta: number;
  mean: number;
  updated_at?: string | null;
}

export interface BanditStatsResponse {
  arms: ArmStats[];
}

export interface FeedbackItemOut {
  id: string;
  job_id: string;
  content_version_id?: string | null;
  scope: 'asset' | 'pack';
  rating: number;
  edited_text?: string | null;
  created_at: string;
}

export interface ResetBanditRequest {
  arm_id?: string | null;
}

export interface ResetBanditResponse {
  ok: boolean;
  message: string;
}

export type PromptTemplateStage = 'plan' | 'draft' | 'critique' | 'revise';

export interface PromptTemplateCreate {
  name: string;
  stage: PromptTemplateStage;
  template: string;
  version_tag?: string;
  description?: string | null;
}

export interface PromptTemplateUpdate {
  template?: string | null;
  version_tag?: string | null;
  description?: string | null;
}

export interface PromptTemplateOut {
  id: string;
  name: string;
  stage: PromptTemplateStage;
  template: string;
  version_tag: string;
  description?: string | null;
  is_active: boolean;
  created_at: string;
}

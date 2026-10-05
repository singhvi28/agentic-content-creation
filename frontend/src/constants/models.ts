export interface ModelOption {
  value: string;
  label: string;
  provider: string;
  badge: string;
  isPopular?: boolean;
}

export const LLM_MODELS: ModelOption[] = [
  {
    value: 'groq/openai/gpt-oss-20b',
    label: 'GPT OSS 20B (Groq)',
    provider: 'Groq',
    badge: 'Ultra Fast',
    isPopular: true,
  },
  {
    value: 'groq/openai/gpt-oss-120b',
    label: 'GPT OSS 120B (Groq)',
    provider: 'Groq',
    badge: 'High Reasoning',
    isPopular: true,
  },
  {
    value: 'groq/qwen/qwen3.8-27b',
    label: 'Qwen 3.8 27B (Groq)',
    provider: 'Groq',
    badge: 'Balanced',
  },
  {
    value: 'groq/allam-2-7b',
    label: 'Allam 2 7B (Groq)',
    provider: 'Groq',
    badge: 'Fast',
  },
  {
    value: 'openai/gpt-4o-mini',
    label: 'GPT-4o Mini (OpenAI)',
    provider: 'OpenAI',
    badge: 'Smart & Compact',
    isPopular: true,
  },
  {
    value: 'gemini/gemini-2.0-flash',
    label: 'Gemini 2.0 Flash (Google)',
    provider: 'Google',
    badge: 'Low Latency',
  },
  {
    value: 'fake',
    label: 'Deterministic Stub (Fake LLM)',
    provider: 'Test',
    badge: 'Zero Cost',
  },
];

export const CRITIC_MODELS: { value: string; label: string }[] = [
  { value: '', label: 'Same as Generation Model' },
  { value: 'groq/openai/gpt-oss-120b', label: 'GPT OSS 120B (Groq) — High Precision Critic' },
  { value: 'groq/openai/gpt-oss-20b', label: 'GPT OSS 20B (Groq)' },
  { value: 'groq/qwen/qwen3.8-27b', label: 'Qwen 3.8 27B (Groq)' },
  { value: 'openai/gpt-4o-mini', label: 'GPT-4o Mini (OpenAI)' },
  { value: 'fake', label: 'Fake Stub Critic' },
];

export const SAMPLE_BRIEFS = [
  {
    title: '🚀 Developer Velocity',
    brief: 'How automated CI/CD and regression testing allowed our engineering team to 4x release cadence without breaking production.',
  },
  {
    title: '🧠 Agentic AI Architecture',
    brief: 'Explain the difference between simple prompt chaining and true agentic loops (Plan -> Draft -> Critique -> Revise) using Thompson Sampling bandits for prompt style selection.',
  },
  {
    title: '📊 Growth & Metrics',
    brief: '5 unexpected metrics early-stage B2B SaaS founders should monitor to prevent silent churn before the 90-day renewal cliff.',
  },
  {
    title: '⚡ Microservices to Modular Monolith',
    brief: 'Why we consolidated 18 microservices back into a high-performance modular monolithic backend and saved $14,000/mo on cloud infrastructure.',
  },
];

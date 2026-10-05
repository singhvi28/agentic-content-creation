export interface UserSettings {
  apiBaseUrl: string;
  llmModel: string;
  llmCriticModel: string;
  llmApiKey: string;
  theme: 'dark' | 'light';
}

const STORAGE_KEY = 'agentic_pipeline_settings';

const DEFAULT_SETTINGS: UserSettings = {
  apiBaseUrl: 'http://127.0.0.1:8000',
  llmModel: 'groq/openai/gpt-oss-20b',
  llmCriticModel: '',
  llmApiKey: '',
  theme: 'dark',
};

export const getStoredSettings = (): UserSettings => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
};

export const saveStoredSettings = (settings: Partial<UserSettings>): UserSettings => {
  const current = getStoredSettings();
  const updated = { ...current, ...settings };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (e) {
    console.error('Failed to save settings:', e);
  }
  return updated;
};

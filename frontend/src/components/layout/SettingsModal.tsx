import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { UserSettings, saveStoredSettings } from '../../services/storage';
import { LLM_MODELS, CRITIC_MODELS } from '../../constants/models';
import { Save, Check } from 'lucide-react';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: UserSettings;
  onSave: (updated: UserSettings) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onSave,
}) => {
  const [apiBaseUrl, setApiBaseUrl] = useState(settings.apiBaseUrl);
  const [llmModel, setLlmModel] = useState(settings.llmModel);
  const [llmCriticModel, setLlmCriticModel] = useState(settings.llmCriticModel);
  const [llmApiKey, setLlmApiKey] = useState(settings.llmApiKey);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const updated = saveStoredSettings({
      apiBaseUrl: apiBaseUrl.trim(),
      llmModel: llmModel.trim(),
      llmCriticModel: llmCriticModel.trim(),
      llmApiKey: llmApiKey.trim(),
    });
    onSave(updated);
    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      onClose();
    }, 600);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="System & LLM Settings"
      subtitle="Configure API endpoints, model providers, and client credentials"
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-2">
            API Base URL
          </label>
          <input
            type="text"
            value={apiBaseUrl}
            onChange={e => setApiBaseUrl(e.target.value)}
            placeholder="http://127.0.0.1:8000"
            className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-zinc-100 text-sm focus:outline-none focus:border-purple-500 transition-colors font-mono"
            required
          />
          <p className="text-xs text-zinc-400 mt-1.5">
            FastAPI backend host. Default is <code>http://127.0.0.1:8000</code>.
          </p>
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-2">
            Default Generation / Drafting Model
          </label>
          <select
            value={llmModel}
            onChange={e => setLlmModel(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-zinc-100 text-sm focus:outline-none focus:border-purple-500 transition-colors cursor-pointer"
          >
            {LLM_MODELS.map(m => (
              <option key={m.value} value={m.value}>
                {m.label} ({m.badge})
              </option>
            ))}
          </select>
          <p className="text-xs text-zinc-400 mt-1.5">
            Universal provider support powered by LiteLLM.
          </p>
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-2">
            Dedicated Critic Model (Optional)
          </label>
          <select
            value={llmCriticModel}
            onChange={e => setLlmCriticModel(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-zinc-100 text-sm focus:outline-none focus:border-purple-500 transition-colors cursor-pointer"
          >
            {CRITIC_MODELS.map(m => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
          <p className="text-xs text-zinc-400 mt-1.5">
            Route the evaluation and rubric stage to a separate high-reasoning model.
          </p>
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-2">
            Client LLM API Key (Optional)
          </label>
          <input
            type="password"
            value={llmApiKey}
            onChange={e => setLlmApiKey(e.target.value)}
            placeholder="e.g. gsk_... or sk-..."
            className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-zinc-100 text-sm focus:outline-none focus:border-purple-500 transition-colors font-mono"
          />
          <p className="text-xs text-zinc-400 mt-1.5">
            Stored only in your browser localStorage and passed in-memory per job (never written to Postgres).
          </p>
        </div>

        <div className="pt-4 border-t border-zinc-800 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/80 rounded-xl transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="flex items-center gap-2 px-5 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-sm font-medium rounded-xl shadow-lg shadow-purple-500/20 transition-all cursor-pointer"
          >
            {savedSuccess ? (
              <>
                <Check className="w-4 h-4 text-emerald-300" />
                <span>Saved!</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Save Settings</span>
              </>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
};

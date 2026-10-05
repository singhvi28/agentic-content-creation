import React, { useState } from 'react';
import { GenerateRequest } from '../../types/content';
import { Platform, PLATFORMS_MAP } from '../../types/platform';
import { SAMPLE_BRIEFS } from '../../constants/models';
import { PromptTemplateOut } from '../../types/prompts';
import { UserSettings } from '../../services/storage';
import {
  Wand2,
  Sparkles,
  Layers,
  FileText,
  Split,
  ChevronDown,
  ChevronUp,
  Check,
  Zap,
} from 'lucide-react';

interface GenerationFormProps {
  onGenerate: (req: GenerateRequest) => Promise<unknown>;
  isGenerating: boolean;
  promptTemplates: PromptTemplateOut[];
  settings: UserSettings;
}

export const GenerationForm: React.FC<GenerationFormProps> = ({
  onGenerate,
  isGenerating,
  promptTemplates,
  settings,
}) => {
  const [mode, setMode] = useState<'single' | 'campaign'>('single');
  const [brief, setBrief] = useState<string>('');
  const [selectedPlatform, setSelectedPlatform] = useState<Platform>('linkedin');
  const [abVariants, setAbVariants] = useState<number | null>(null);
  const [includeNewsletter, setIncludeNewsletter] = useState<boolean>(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
  const [showAdvanced, setShowAdvanced] = useState<boolean>(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!brief.trim() || isGenerating) return;

    const req: GenerateRequest = {
      brief: brief.trim(),
      job_type: mode,
      platform: mode === 'single' ? selectedPlatform : null,
      ab_variants: mode === 'single' ? abVariants : null,
      include_newsletter: mode === 'campaign' ? includeNewsletter : false,
      prompt_template_id: selectedTemplateId || null,
      llm_model: settings.llmModel || null,
      llm_critic_model: settings.llmCriticModel || null,
      llm_api_key: settings.llmApiKey || null,
    };

    onGenerate(req);
  };

  const selectedTemplate = promptTemplates.find(t => t.id === selectedTemplateId);

  return (
    <form onSubmit={handleSubmit} className="p-6 rounded-2xl bg-zinc-950 border border-zinc-800/90 shadow-2xl space-y-5">
      {/* Mode Selector */}
      <div className="flex items-center justify-between border-b border-zinc-800/80 pb-4">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-purple-500/10 text-purple-400 border border-purple-500/20">
            <Wand2 className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-zinc-100">Generation Setup</h3>
            <p className="text-xs text-zinc-400">Choose single target or synchronized campaign pack</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 bg-zinc-900 p-1 rounded-xl border border-zinc-800">
          <button
            type="button"
            onClick={() => setMode('single')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
              mode === 'single'
                ? 'bg-purple-600 text-white shadow-md shadow-purple-500/20 font-semibold'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Single Post</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('campaign')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
              mode === 'campaign'
                ? 'bg-purple-600 text-white shadow-md shadow-purple-500/20 font-semibold'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Campaign Pack</span>
          </button>
        </div>
      </div>

      {/* Brief Input & Quick Sample Selector */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-purple-400" />
            <span>Topic Brief & Core Message</span>
          </label>
          <span className="text-[11px] text-zinc-500">{brief.length} / 10,000 chars</span>
        </div>

        <textarea
          value={brief}
          onChange={(e) => setBrief(e.target.value)}
          rows={4}
          placeholder="e.g. Write about shipping faster with automated regression suites, microservices consolidation, and how Thompson Sampling picks winning prompt arms..."
          className="w-full px-4 py-3 bg-zinc-900/80 border border-zinc-800 rounded-xl text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-purple-500 transition-colors leading-relaxed font-sans"
          required
        />

        {/* Quick Sample Brief Pills */}
        <div className="flex items-center gap-2 overflow-x-auto custom-scrollbar py-1">
          <span className="text-[10px] text-zinc-500 uppercase font-semibold shrink-0">Try brief:</span>
          {SAMPLE_BRIEFS.map((s, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setBrief(s.brief)}
              className="text-xs px-2.5 py-1 rounded-full bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 border border-zinc-800 transition-colors whitespace-nowrap cursor-pointer shrink-0"
            >
              {s.title}
            </button>
          ))}
        </div>
      </div>

      {/* Platform Selector (Single Mode) */}
      {mode === 'single' && (
        <div className="space-y-2">
          <label className="text-xs font-semibold text-zinc-300 uppercase tracking-wider">
            Target Platform Preset
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
            {(Object.keys(PLATFORMS_MAP) as Platform[]).map((pKey) => {
              const p = PLATFORMS_MAP[pKey];
              const isSelected = selectedPlatform === pKey;
              return (
                <button
                  key={pKey}
                  type="button"
                  onClick={() => setSelectedPlatform(pKey)}
                  className={`p-3 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-zinc-900 border-purple-500 shadow-md shadow-purple-500/10 ring-1 ring-purple-500'
                      : 'bg-zinc-950/60 border-zinc-800/80 hover:border-zinc-700 hover:bg-zinc-900/40'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-bold text-zinc-200 truncate">{p.name}</span>
                    {isSelected && <Check className="w-3.5 h-3.5 text-purple-400 shrink-0" />}
                  </div>
                  <span className="text-[10px] text-zinc-400 font-mono">
                    {p.maxChars ? `${p.maxChars}c cap` : p.maxWords ? `${p.maxWords}w cap` : 'Article'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Campaign Pack Description */}
      {mode === 'campaign' && (
        <div className="p-4 bg-purple-950/20 border border-purple-800/30 rounded-xl space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-purple-300">
              Synchronized Multi-Channel Pack Outputs
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300">
              4 Default Channels
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs text-zinc-300">
            <div className="p-2 rounded-lg bg-zinc-900/80 border border-zinc-800 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-blue-500" />
              <span>LinkedIn Post</span>
            </div>
            <div className="p-2 rounded-lg bg-zinc-900/80 border border-zinc-800 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-sky-500" />
              <span>X / Twitter Thread</span>
            </div>
            <div className="p-2 rounded-lg bg-zinc-900/80 border border-zinc-800 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>Medium Article</span>
            </div>
            <div className="p-2 rounded-lg bg-zinc-900/80 border border-zinc-800 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-red-500" />
              <span>YouTube Script</span>
            </div>
          </div>

          <label className="flex items-center gap-2.5 pt-1 text-xs text-zinc-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={includeNewsletter}
              onChange={(e) => setIncludeNewsletter(e.target.checked)}
              className="w-4 h-4 rounded bg-zinc-900 border-zinc-700 text-purple-600 focus:ring-0 cursor-pointer"
            />
            <span>Include synchronized Email Newsletter issue teaser</span>
          </label>
        </div>
      )}

      {/* Advanced Settings Accordion */}
      <div className="border-t border-zinc-800/80 pt-3">
        <button
          type="button"
          onClick={() => setShowAdvanced(!showAdvanced)}
          className="flex items-center justify-between w-full text-xs font-semibold text-zinc-400 hover:text-zinc-200 transition-colors py-1 cursor-pointer"
        >
          <span>Advanced Pipeline Controls (A/B Hooks, Prompt Templates)</span>
          {showAdvanced ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        {showAdvanced && (
          <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-4 animate-in fade-in duration-200">
            {/* A/B Hook Variants */}
            {mode === 'single' ? (
              <div>
                <label className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <Split className="w-3.5 h-3.5 text-indigo-400" />
                  <span>A/B Hook Variants (Human-in-the-Loop)</span>
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: 'Off', val: null },
                    { label: '2 Variants', val: 2 },
                    { label: '3 Variants', val: 3 },
                  ].map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => setAbVariants(item.val)}
                      className={`py-2 px-3 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                        abVariants === item.val
                          ? 'bg-zinc-800 text-purple-300 border-purple-500 font-semibold'
                          : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-zinc-200'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-zinc-500 mt-1">
                  Generates distinct opening hooks, pauses for winner selection, then continues.
                </p>
              </div>
            ) : (
              <div className="p-3 bg-zinc-900/40 rounded-xl border border-zinc-800 text-xs text-zinc-500 flex items-center">
                A/B hook variants are reserved for single platform runs.
              </div>
            )}

            {/* Prompt Template Selection */}
            <div>
              <label className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                <span>Custom Prompt Template Override</span>
              </label>
              <select
                value={selectedTemplateId}
                onChange={(e) => setSelectedTemplateId(e.target.value)}
                className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-xs text-zinc-200 focus:outline-none focus:border-purple-500 cursor-pointer"
              >
                <option value="">System Default Prompts</option>
                {promptTemplates.map((pt) => (
                  <option key={pt.id} value={pt.id}>
                    {pt.name} ({pt.version_tag}) · [{pt.stage}]
                  </option>
                ))}
              </select>
              {selectedTemplate && (
                <p className="text-[11px] text-purple-400 mt-1 truncate">
                  Overriding stage: <strong>{selectedTemplate.stage}</strong>
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Submit Generate CTA */}
      <div className="pt-2 flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs text-zinc-400">
          <Zap className="w-3.5 h-3.5 text-amber-400" />
          <span>Model: <strong>{settings.llmModel || 'Groq Fast'}</strong></span>
        </div>

        <button
          type="submit"
          disabled={!brief.trim() || isGenerating}
          className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 hover:from-purple-500 hover:via-indigo-500 hover:to-blue-500 text-white font-semibold text-sm rounded-xl shadow-xl shadow-purple-500/25 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed hover:scale-[1.01]"
        >
          {isGenerating ? (
            <>
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              <span>Starting Agent Pipeline...</span>
            </>
          ) : (
            <>
              <Wand2 className="w-4 h-4" />
              <span>Generate with Agent Loop</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
};

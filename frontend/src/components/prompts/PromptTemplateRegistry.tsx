import React, { useState } from 'react';
import { PromptTemplateOut, PromptTemplateCreate, PromptTemplateUpdate } from '../../types/prompts';
import { CreateTemplateModal } from './CreateTemplateModal';
import { NewVersionModal } from './NewVersionModal';
import { SystemDefaultsGuide } from './SystemDefaultsGuide';
import { Badge } from '../common/Badge';
import { formatDate } from '../../utils/formatters';
import {
  FileCode2,
  Plus,
  GitBranch,
  Filter,
  Trash2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Code2,
  BookOpen,
} from 'lucide-react';

interface PromptTemplateRegistryProps {
  templates: PromptTemplateOut[];
  stageFilter: string;
  onSelectStageFilter: (stage: string) => void;
  activeOnly: boolean;
  onToggleActiveOnly: (activeOnly: boolean) => void;
  onCreateTemplate: (data: PromptTemplateCreate) => Promise<unknown>;
  onPatchTemplate: (id: string, data: PromptTemplateUpdate) => Promise<unknown>;
  onDeactivateTemplate: (id: string) => Promise<unknown>;
}

export const PromptTemplateRegistry: React.FC<PromptTemplateRegistryProps> = ({
  templates,
  stageFilter,
  onSelectStageFilter,
  activeOnly,
  onToggleActiveOnly,
  onCreateTemplate,
  onPatchTemplate,
  onDeactivateTemplate,
}) => {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedBaseTemplate, setSelectedBaseTemplate] = useState<PromptTemplateOut | null>(null);
  const [activeTab, setActiveTab] = useState<'templates' | 'guide'>('templates');

  // Group templates by name
  const grouped: Record<string, PromptTemplateOut[]> = {};
  templates.forEach(t => {
    if (!grouped[t.name]) grouped[t.name] = [];
    grouped[t.name].push(t);
  });

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
              <FileCode2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-zinc-100">Prompt Registry & Versioning</h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Versioned prompt templates across Plan, Draft, Critique, and Revise stages
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center bg-zinc-900 p-1 rounded-xl border border-zinc-800">
            <button
              onClick={() => setActiveTab('templates')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                activeTab === 'templates'
                  ? 'bg-zinc-800 text-zinc-100 shadow-sm font-semibold'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Templates ({templates.length})
            </button>
            <button
              onClick={() => setActiveTab('guide')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                activeTab === 'guide'
                  ? 'bg-zinc-800 text-zinc-100 shadow-sm font-semibold'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Variable Guide</span>
            </button>
          </div>

          <button
            onClick={() => setIsCreateOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-semibold rounded-xl shadow-lg shadow-purple-500/20 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Template</span>
          </button>
        </div>
      </div>

      {activeTab === 'guide' ? (
        <SystemDefaultsGuide />
      ) : (
        <>
          {/* Filter Bar */}
          <div className="p-4 bg-zinc-950 rounded-2xl border border-zinc-800/80 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-zinc-500" />
              <span className="text-xs font-semibold text-zinc-400">Filter Stage:</span>
              <div className="flex items-center gap-1">
                {['All Stages', 'plan', 'draft', 'critique', 'revise'].map((stg) => (
                  <button
                    key={stg}
                    onClick={() => onSelectStageFilter(stg)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer capitalize ${
                      stageFilter === stg
                        ? 'bg-purple-600 text-white'
                        : 'bg-zinc-900 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
                    }`}
                  >
                    {stg}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-zinc-400 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={activeOnly}
                onChange={(e) => onToggleActiveOnly(e.target.checked)}
                className="w-4 h-4 rounded bg-zinc-900 border-zinc-700 text-purple-600 focus:ring-0 cursor-pointer"
              />
              <span>Show Active Only</span>
            </label>
          </div>

          {/* Templates List */}
          {Object.keys(grouped).length === 0 ? (
            <div className="p-12 text-center bg-zinc-950/60 rounded-2xl border border-zinc-800 space-y-3">
              <FileCode2 className="w-10 h-10 text-zinc-600 mx-auto" />
              <h3 className="text-base font-semibold text-zinc-300">No Prompt Templates Found</h3>
              <p className="text-xs text-zinc-500 max-w-sm mx-auto">
                Create your first custom prompt template to override default system prompts for the Plan, Draft, Critique, or Revise stage.
              </p>
              <button
                onClick={() => setIsCreateOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold rounded-xl shadow-md cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Create Template</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {Object.entries(grouped).map(([name, versions]) => {
                const latest = versions[0];
                return (
                  <div
                    key={name}
                    className="p-5 rounded-2xl bg-zinc-950 border border-zinc-800/90 shadow-xl space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-900 pb-3">
                      <div>
                        <div className="flex items-center gap-2.5">
                          <h3 className="text-base font-bold text-zinc-100">{name}</h3>
                          <Badge variant="purple" size="sm">
                            {latest.stage.toUpperCase()}
                          </Badge>
                          <span className="text-xs font-mono text-zinc-500">
                            {versions.length} Version{versions.length > 1 ? 's' : ''}
                          </span>
                        </div>
                        {latest.description && (
                          <p className="text-xs text-zinc-400 mt-1">{latest.description}</p>
                        )}
                      </div>

                      <button
                        onClick={() => setSelectedBaseTemplate(latest)}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-purple-300 hover:text-purple-200 text-xs font-medium rounded-xl transition-colors cursor-pointer self-start sm:self-auto"
                      >
                        <GitBranch className="w-3.5 h-3.5" />
                        <span>Create Next Version</span>
                      </button>
                    </div>

                    {/* Version Items */}
                    <div className="space-y-3">
                      {versions.map((v) => (
                        <div
                          key={v.id}
                          className="p-4 bg-zinc-900/50 rounded-xl border border-zinc-800/70 space-y-3"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs font-bold text-zinc-200 px-2 py-0.5 rounded bg-zinc-800 border border-zinc-700">
                                {v.version_tag}
                              </span>
                              <Badge variant={v.is_active ? 'success' : 'error'} size="sm">
                                {v.is_active ? 'Active' : 'Inactive'}
                              </Badge>
                              <span className="text-[11px] text-zinc-500 font-mono">
                                ID: {v.id.slice(0, 8)}…
                              </span>
                            </div>

                            <div className="flex items-center gap-2 text-xs text-zinc-500">
                              <span>{formatDate(v.created_at)}</span>
                              {v.is_active && (
                                <button
                                  onClick={() => onDeactivateTemplate(v.id)}
                                  className="p-1 hover:text-rose-400 transition-colors cursor-pointer"
                                  title="Deactivate Template"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="p-3 bg-zinc-950 rounded-lg border border-zinc-900 font-mono text-xs text-zinc-300 whitespace-pre-wrap max-h-44 overflow-y-auto custom-scrollbar leading-relaxed">
                            {v.template}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Modals */}
      <CreateTemplateModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onCreate={onCreateTemplate}
      />

      <NewVersionModal
        isOpen={!!selectedBaseTemplate}
        onClose={() => setSelectedBaseTemplate(null)}
        baseTemplate={selectedBaseTemplate}
        onSaveVersion={onPatchTemplate}
      />
    </div>
  );
};

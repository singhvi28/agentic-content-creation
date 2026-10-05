import React from 'react';
import { BookOpen, Code2, Sparkles, CheckCircle2 } from 'lucide-react';

export const SystemDefaultsGuide: React.FC = () => {
  const variables = [
    {
      name: '{brief}',
      desc: 'The user brief submitted for the generation job',
      stage: 'All Stages',
    },
    {
      name: '{platform}',
      desc: 'Target platform name (e.g. linkedin, twitter, medium, youtube_script)',
      stage: 'All Stages',
    },
    {
      name: '{draft}',
      desc: 'The initial draft text to be evaluated or revised',
      stage: 'Critique & Revise',
    },
    {
      name: '{rubric}',
      desc: 'Platform-specific length cap, tone guidelines, CTA requirements & forbidden words',
      stage: 'Critique & Revise',
    },
    {
      name: '{critic_notes}',
      desc: 'Detailed feedback suggestions emitted by the Critic LLM',
      stage: 'Revise Loop',
    },
    {
      name: '{shared_plan}',
      desc: 'Unified strategy outline passed across all platforms in a campaign pack',
      stage: 'Campaign Drafts',
    },
  ];

  return (
    <div className="p-6 bg-zinc-950 rounded-2xl border border-zinc-800 space-y-6">
      <div className="flex items-center gap-2">
        <BookOpen className="w-5 h-5 text-purple-400" />
        <h3 className="text-base font-semibold text-zinc-100">
          Prompt Engineering & Variable Reference
        </h3>
      </div>

      <p className="text-xs text-zinc-400 leading-relaxed">
        Custom Prompt Templates override system defaults dynamically during execution. You can use standard Python string formatting variables inside your template body:
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {variables.map((v) => (
          <div
            key={v.name}
            className="p-3.5 bg-zinc-900/60 rounded-xl border border-zinc-800 space-y-1.5"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold text-purple-300 bg-purple-950/40 px-2 py-0.5 rounded border border-purple-800/30">
                {v.name}
              </span>
              <span className="text-[10px] text-zinc-500 font-mono">{v.stage}</span>
            </div>
            <p className="text-xs text-zinc-400">{v.desc}</p>
          </div>
        ))}
      </div>

      <div className="p-4 bg-zinc-900/30 rounded-xl border border-zinc-800/80 space-y-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-zinc-300">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>Immutable Versioning Guarantee</span>
        </div>
        <p className="text-xs text-zinc-400 leading-relaxed">
          Updating an existing template generates a new immutable row with incremented version tag. Previous generations reference their original template version permanently for full reproducibility.
        </p>
      </div>
    </div>
  );
};

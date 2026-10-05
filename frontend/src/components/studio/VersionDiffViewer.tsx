import React, { useState } from 'react';
import { ContentVersionOut } from '../../types/content';
import { computeLineDiff } from '../../utils/diff';
import { GitCompare, Sparkles, MessageSquare, ChevronDown, ChevronUp } from 'lucide-react';

interface VersionDiffViewerProps {
  versions: ContentVersionOut[];
}

export const VersionDiffViewer: React.FC<VersionDiffViewerProps> = ({ versions }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  if (!versions || versions.length < 2) return null;

  const round0 = versions.find(v => v.round === 0) || versions[0];
  const round1 = versions.find(v => v.round === 1) || versions[versions.length - 1];

  if (round0.id === round1.id) return null;

  const diffLines = computeLineDiff(round0.text || '', round1.text || '');

  return (
    <div className="rounded-2xl bg-zinc-950 border border-zinc-800/80 shadow-xl overflow-hidden transition-all">
      {/* Toggle Header */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full px-5 py-4 flex items-center justify-between hover:bg-zinc-900/50 transition-colors text-left cursor-pointer"
      >
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
            <GitCompare className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-sm font-semibold text-zinc-100">
                Multi-Turn Evolution & Diff (Round 0 vs Round 1)
              </h4>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-300">
                {versions.length} Iterations
              </span>
            </div>
            <p className="text-xs text-zinc-400 mt-0.5">
              Visual side-by-side comparison of automated critic revision
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs text-zinc-400 font-medium">
          <span>{isExpanded ? 'Collapse' : 'Expand Diff'}</span>
          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </div>
      </button>

      {/* Expanded Content */}
      {isExpanded && (
        <div className="p-5 border-t border-zinc-800/80 space-y-5 animate-in fade-in duration-200">
          {/* Critic Review Note */}
          {round0.critic_notes && (
            <div className="p-3.5 bg-amber-950/20 border border-amber-800/30 rounded-xl text-xs space-y-1">
              <div className="flex items-center gap-1.5 text-amber-400 font-semibold">
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Critic Feedback Applied During Revision:</span>
              </div>
              <p className="text-zinc-300 italic pl-5">{round0.critic_notes}</p>
            </div>
          )}

          {/* Side by Side */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-zinc-300 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-zinc-500" />
                  Round 0 (Initial Draft)
                </span>
                {round0.critic_score !== undefined && round0.critic_score !== null && (
                  <span className="font-mono text-zinc-400">Score: {round0.critic_score}/10</span>
                )}
              </div>
              <div className="p-4 bg-zinc-900/60 rounded-xl border border-zinc-800 text-xs text-zinc-300 whitespace-pre-wrap max-h-64 overflow-y-auto custom-scrollbar font-sans leading-relaxed">
                {round0.text}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-purple-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                  Round 1 (Revised by Critic)
                </span>
                {round1.critic_score !== undefined && round1.critic_score !== null && (
                  <span className="font-mono text-purple-300 font-semibold">Score: {round1.critic_score}/10</span>
                )}
              </div>
              <div className="p-4 bg-purple-950/20 rounded-xl border border-purple-800/30 text-xs text-zinc-200 whitespace-pre-wrap max-h-64 overflow-y-auto custom-scrollbar font-sans leading-relaxed">
                {round1.text}
              </div>
            </div>
          </div>

          {/* Unified Diff View */}
          <div className="space-y-2">
            <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
              Unified Line-by-Line Changes
            </span>
            <div className="p-3 bg-zinc-950 rounded-xl border border-zinc-800/80 font-mono text-xs max-h-64 overflow-y-auto custom-scrollbar space-y-0.5">
              {diffLines.map((line, idx) => {
                if (line.type === 'added') {
                  return (
                    <div key={idx} className="bg-emerald-950/40 text-emerald-300 px-2 py-0.5 rounded flex items-start gap-2">
                      <span className="text-emerald-500 font-bold select-none">+</span>
                      <span className="flex-1 whitespace-pre-wrap">{line.content}</span>
                    </div>
                  );
                }
                if (line.type === 'removed') {
                  return (
                    <div key={idx} className="bg-rose-950/40 text-rose-300 px-2 py-0.5 rounded flex items-start gap-2 line-through opacity-80">
                      <span className="text-rose-500 font-bold select-none">-</span>
                      <span className="flex-1 whitespace-pre-wrap">{line.content}</span>
                    </div>
                  );
                }
                return (
                  <div key={idx} className="text-zinc-500 px-2 py-0.5 flex items-start gap-2">
                    <span className="select-none opacity-40"> </span>
                    <span className="flex-1 whitespace-pre-wrap text-zinc-400">{line.content}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

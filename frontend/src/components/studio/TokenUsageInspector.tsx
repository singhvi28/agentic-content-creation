import React, { useState } from 'react';
import { JobUsageResponse } from '../../types/content';
import { Coins, ChevronDown, ChevronUp, Cpu, Zap } from 'lucide-react';
import { formatTokens, formatCost, formatDate } from '../../utils/formatters';

interface TokenUsageInspectorProps {
  usage?: JobUsageResponse | null;
}

export const TokenUsageInspector: React.FC<TokenUsageInspectorProps> = ({ usage }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  if (!usage || !usage.usages || usage.usages.length === 0) return null;

  const totalTokens = usage.total_estimated_tokens || 0;
  const promptChars = usage.total_prompt_chars || 0;
  const completionChars = usage.total_completion_chars || 0;
  const cost = formatCost(totalTokens);

  return (
    <div className="rounded-2xl bg-zinc-950 border border-zinc-800/80 shadow-xl overflow-hidden">
      {/* Top Banner Button */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full px-5 py-3.5 flex items-center justify-between hover:bg-zinc-900/50 transition-colors text-left cursor-pointer"
      >
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <Coins className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold text-zinc-100">
                LLM Token & Cost Observability
              </span>
              <span className="text-xs font-mono font-bold text-emerald-400">{cost}</span>
              <span className="text-xs font-mono text-zinc-400">
                {formatTokens(totalTokens)} tokens
              </span>
            </div>
            <p className="text-[11px] text-zinc-400">
              {usage.usages.length} LLM operations recorded
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs text-zinc-400">
          <span>{isExpanded ? 'Hide Details' : 'View Operations'}</span>
          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </div>
      </button>

      {/* Breakdown Details */}
      {isExpanded && (
        <div className="p-5 border-t border-zinc-800/80 space-y-4 animate-in fade-in duration-200">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 bg-zinc-900/60 rounded-xl border border-zinc-800">
              <span className="text-[10px] text-zinc-400 uppercase font-semibold">Total Tokens</span>
              <div className="text-base font-bold text-zinc-100 mt-0.5">{formatTokens(totalTokens)}</div>
            </div>
            <div className="p-3 bg-zinc-900/60 rounded-xl border border-zinc-800">
              <span className="text-[10px] text-zinc-400 uppercase font-semibold">Prompt Characters</span>
              <div className="text-base font-bold text-zinc-100 mt-0.5">{promptChars.toLocaleString()}</div>
            </div>
            <div className="p-3 bg-zinc-900/60 rounded-xl border border-zinc-800">
              <span className="text-[10px] text-zinc-400 uppercase font-semibold">Completion Chars</span>
              <div className="text-base font-bold text-zinc-100 mt-0.5">{completionChars.toLocaleString()}</div>
            </div>
            <div className="p-3 bg-zinc-900/60 rounded-xl border border-zinc-800">
              <span className="text-[10px] text-zinc-400 uppercase font-semibold">Est. Total Cost</span>
              <div className="text-base font-bold text-emerald-400 mt-0.5">{cost}</div>
            </div>
          </div>

          {/* Table of operations */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-zinc-800 text-zinc-400 uppercase font-semibold text-[10px]">
                  <th className="py-2 px-3">Stage / Op</th>
                  <th className="py-2 px-3">Provider & Model</th>
                  <th className="py-2 px-3 text-right">Tokens</th>
                  <th className="py-2 px-3 text-right">Prompt / Compl</th>
                  <th className="py-2 px-3 text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-900 text-zinc-300 font-mono">
                {usage.usages.map((u) => (
                  <tr key={u.id} className="hover:bg-zinc-900/40">
                    <td className="py-2.5 px-3 font-sans font-medium text-purple-300">
                      <div className="flex items-center gap-1.5">
                        <Zap className="w-3 h-3 text-purple-400 shrink-0" />
                        <span>{u.operation}</span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-zinc-300 truncate max-w-[180px]">
                      {u.model}
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold text-zinc-200">
                      {formatTokens(u.estimated_tokens)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-zinc-400 text-[11px]">
                      {u.prompt_chars.toLocaleString()} / {u.completion_chars.toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3 text-right text-zinc-500 text-[11px]">
                      {formatDate(u.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

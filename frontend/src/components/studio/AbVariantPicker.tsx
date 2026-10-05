import React from 'react';
import { AbVariantOut } from '../../types/content';
import { Platform } from '../../types/platform';
import { calculateCompliance } from '../../utils/compliance';
import { Trophy, Sparkles, CheckCircle2 } from 'lucide-react';
import confetti from 'canvas-confetti';

interface AbVariantPickerProps {
  variants: AbVariantOut[];
  platform?: Platform | null;
  onPickWinner: (versionId: string) => void;
  isSubmitting?: boolean;
}

export const AbVariantPicker: React.FC<AbVariantPickerProps> = ({
  variants,
  platform,
  onPickWinner,
  isSubmitting = false,
}) => {
  const handlePick = (versionId: string) => {
    confetti({
      particleCount: 70,
      spread: 60,
      origin: { y: 0.6 },
      colors: ['#a855f7', '#ec4899', '#3b82f6', '#10b981'],
    });
    onPickWinner(versionId);
  };

  if (!variants || variants.length === 0) {
    return (
      <div className="p-6 bg-zinc-900/50 border border-zinc-800 rounded-2xl text-center text-zinc-400 text-sm">
        No A/B Hook variants generated for this job.
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-400" />
            <h3 className="text-base font-semibold text-zinc-100">
              A/B Hook Variant Selection (Human-in-the-Loop)
            </h3>
          </div>
          <p className="text-xs text-zinc-400 mt-0.5">
            Compare distinct opening hooks and prompt strategies. Pick the winning hook to advance to full critique & revision rounds.
          </p>
        </div>
        <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/20 font-medium">
          Awaiting Choice
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {variants.map((variant) => {
          const banditAction = variant.bandit_action || {};
          const style = (banditAction.prompt_style as string) || 'concise';
          const text = variant.text || '';
          const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
          const hookText = lines.slice(0, 2).join(' ') || 'No hook detected';
          const compliance = calculateCompliance(text, platform);

          return (
            <div
              key={variant.version_id}
              className="flex flex-col justify-between p-5 rounded-2xl bg-zinc-950 border border-zinc-800/90 hover:border-purple-500/50 transition-all shadow-xl group"
            >
              <div className="space-y-3">
                {/* Header */}
                <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-purple-500/20 text-purple-300 font-mono text-xs flex items-center justify-center font-bold">
                      #{variant.variant_index + 1}
                    </span>
                    <span className="text-xs font-semibold text-zinc-200">
                      Variant {variant.variant_index + 1}
                    </span>
                  </div>
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-zinc-900 text-zinc-300 border border-zinc-700/60 capitalize">
                    {style}
                  </span>
                </div>

                {/* Hook Box */}
                <div className="p-3 bg-purple-950/20 border border-purple-800/30 rounded-xl space-y-1">
                  <span className="text-[10px] font-bold text-purple-400 uppercase tracking-wider flex items-center gap-1">
                    <Sparkles className="w-3 h-3" />
                    Opening Hook
                  </span>
                  <p className="text-xs font-medium text-zinc-100 italic leading-relaxed">
                    "{hookText}"
                  </p>
                </div>

                {/* Draft Preview */}
                <div>
                  <span className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider">
                    Full Draft
                  </span>
                  <div className="mt-1 p-3 bg-zinc-900/50 rounded-xl border border-zinc-800/50 text-xs text-zinc-300 whitespace-pre-wrap max-h-48 overflow-y-auto custom-scrollbar font-sans leading-relaxed">
                    {text}
                  </div>
                </div>

                {/* Metrics */}
                <div className="flex items-center justify-between text-[11px] text-zinc-400 pt-1">
                  <span>{compliance.chars} chars · {compliance.words} words</span>
                  <span className={compliance.isOverLimit ? 'text-rose-400' : 'text-emerald-400'}>
                    {compliance.isOverLimit ? 'Over cap' : 'Compliant'}
                  </span>
                </div>
              </div>

              {/* Action Button */}
              <div className="pt-4 mt-2">
                <button
                  onClick={() => handlePick(variant.version_id)}
                  disabled={isSubmitting}
                  className="w-full py-2.5 px-4 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-semibold rounded-xl shadow-lg shadow-purple-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Pick Winner #{variant.variant_index + 1}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

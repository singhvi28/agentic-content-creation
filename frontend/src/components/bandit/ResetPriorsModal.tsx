import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { ArmStats } from '../../types/bandit';
import { RotateCcw, AlertTriangle, Check } from 'lucide-react';

interface ResetPriorsModalProps {
  isOpen: boolean;
  onClose: () => void;
  arms: ArmStats[];
  onReset: (armId?: string) => Promise<unknown>;
}

export const ResetPriorsModal: React.FC<ResetPriorsModalProps> = ({
  isOpen,
  onClose,
  arms,
  onReset,
}) => {
  const [resetType, setResetType] = useState<'single' | 'all'>('single');
  const [selectedArmId, setSelectedArmId] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const effectiveArmId = selectedArmId || arms[0]?.arm_id || '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (resetType === 'single' && !effectiveArmId) {
      return;
    }
    setIsSubmitting(true);
    try {
      if (resetType === 'all') {
        await onReset(undefined);
      } else {
        await onReset(effectiveArmId);
      }
      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        onClose();
      }, 600);
    } catch {
      // Error handled in hook
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Reset Bandit Priors"
      subtitle="Revert Thompson Sampling Beta distributions back to α=1.0, β=1.0 (uninformed exploration)"
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="p-3.5 bg-amber-950/20 border border-amber-800/30 rounded-xl flex items-start gap-2.5 text-xs text-amber-300">
          <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
          <p>
            Resetting priors wipes learned empirical reward history for the selected arm(s), returning the bandit to balanced exploration.
          </p>
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider">
            Reset Scope
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setResetType('single')}
              className={`p-3 rounded-xl border text-left text-xs font-medium transition-colors cursor-pointer ${
                resetType === 'single'
                  ? 'bg-zinc-800 text-purple-300 border-purple-500 font-semibold'
                  : 'bg-zinc-900 text-zinc-400 border-zinc-800'
              }`}
            >
              Reset Single Arm
            </button>
            <button
              type="button"
              onClick={() => setResetType('all')}
              className={`p-3 rounded-xl border text-left text-xs font-medium transition-colors cursor-pointer ${
                resetType === 'all'
                  ? 'bg-zinc-800 text-rose-300 border-rose-500 font-semibold'
                  : 'bg-zinc-900 text-zinc-400 border-zinc-800'
              }`}
            >
              Reset All 21 Arms
            </button>
          </div>
        </div>

        {resetType === 'single' && (
          <div>
            <label className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-1.5">
              Select Arm to Reset
            </label>
            <select
              value={effectiveArmId}
              onChange={(e) => setSelectedArmId(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-100 focus:outline-none focus:border-purple-500 cursor-pointer font-mono"
            >
              {arms.map((a) => (
                <option key={a.arm_id} value={a.arm_id}>
                  {a.arm_id} (mean: {a.mean.toFixed(2)}, α={a.alpha}, β={a.beta})
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="pt-4 border-t border-zinc-800 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm text-zinc-400 hover:text-zinc-200 rounded-xl transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting || (resetType === 'single' && !effectiveArmId)}
            className={`flex items-center gap-2 px-5 py-2 text-white text-xs font-semibold rounded-xl shadow-lg transition-all cursor-pointer disabled:opacity-50 ${
              resetType === 'all'
                ? 'bg-rose-600 hover:bg-rose-500 shadow-rose-600/20'
                : 'bg-purple-600 hover:bg-purple-500 shadow-purple-600/20'
            }`}
          >
            {success ? (
              <>
                <Check className="w-4 h-4" />
                <span>Reset Complete!</span>
              </>
            ) : (
              <>
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{resetType === 'all' ? 'Confirm Reset All' : 'Reset Selected Arm'}</span>
              </>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
};

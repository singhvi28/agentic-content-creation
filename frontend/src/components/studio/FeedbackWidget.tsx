import React, { useState } from 'react';
import { JobDetailResponse, FeedbackRequest } from '../../types/content';
import { Star, Send, CheckCircle2, Sparkles, MessageSquare } from 'lucide-react';
import confetti from 'canvas-confetti';

interface FeedbackWidgetProps {
  detail: JobDetailResponse;
  onSubmitFeedback: (req: FeedbackRequest) => Promise<unknown>;
}

export const FeedbackWidget: React.FC<FeedbackWidgetProps> = ({
  detail,
  onSubmitFeedback,
}) => {
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [editedText, setEditedText] = useState<string>('');
  const [selectedVersionId, setSelectedVersionId] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submittedSuccess, setSubmittedSuccess] = useState<boolean>(false);

  const versions = detail.versions || [];
  const assets = detail.assets || [];

  // Default selection
  const latestVersion = versions[versions.length - 1];
  const targetVersionId = selectedVersionId || latestVersion?.id || assets[0]?.version_id || '';

  const handleSubmit = async (scope: 'asset' | 'pack' = 'asset') => {
    setIsSubmitting(true);
    try {
      await onSubmitFeedback({
        scope,
        content_version_id: scope === 'asset' ? targetVersionId : null,
        rating,
        edited_text: editedText.trim() || undefined,
      });

      if (rating >= 4) {
        confetti({
          particleCount: 50,
          spread: 60,
          origin: { y: 0.7 },
        });
      }

      setSubmittedSuccess(true);
      setTimeout(() => setSubmittedSuccess(false), 3000);
    } catch {
      // Error handled in hook
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="p-5 rounded-2xl bg-zinc-950 border border-zinc-800/80 shadow-xl space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <Star className="w-4 h-4 fill-amber-400" />
          </div>
          <div>
            <h4 className="text-sm font-semibold text-zinc-100">
              Quality Feedback & Thompson Sampling Reinforcement
            </h4>
            <p className="text-xs text-zinc-400">
              Your rating updates the Beta(α, β) posterior of the chosen prompt arm in real-time.
            </p>
          </div>
        </div>
        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-300 border border-purple-500/20">
          RL-lite Loop
        </span>
      </div>

      <div className="space-y-4">
        {/* Star Rating Selector */}
        <div className="flex items-center gap-4 p-3 bg-zinc-900/60 rounded-xl border border-zinc-800">
          <span className="text-xs font-semibold text-zinc-300">Rate Output Quality:</span>
          <div className="flex items-center gap-1.5">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onMouseEnter={() => setHoverRating(star)}
                onMouseLeave={() => setHoverRating(null)}
                onClick={() => setRating(star)}
                className="p-1 text-zinc-600 hover:scale-110 transition-transform cursor-pointer"
              >
                <Star
                  className={`w-5 h-5 ${
                    (hoverRating !== null ? star <= hoverRating : star <= rating)
                      ? 'text-amber-400 fill-amber-400'
                      : 'text-zinc-700'
                  }`}
                />
              </button>
            ))}
          </div>
          <span className="text-xs font-mono text-zinc-400 ml-auto">
            {rating === 5
              ? '🌟 Exceptional (+α boost)'
              : rating === 4
              ? '👍 High Quality (+α boost)'
              : rating === 3
              ? '😐 Neutral (no change)'
              : '👎 Needs Work (+β penalty)'}
          </span>
        </div>

        {/* Optional User-Edited Text */}
        <div>
          <label className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
            <MessageSquare className="w-3 h-3 text-zinc-400" />
            <span>Optional User-Edited Text (recorded for fine-tuning & reward adjustments)</span>
          </label>
          <textarea
            value={editedText}
            onChange={(e) => setEditedText(e.target.value)}
            rows={3}
            placeholder="Paste your human touch-ups or polish here..."
            className="w-full px-3.5 py-2.5 bg-zinc-900/80 border border-zinc-800 rounded-xl text-xs text-zinc-200 focus:outline-none focus:border-purple-500 transition-colors font-sans"
          />
        </div>

        {/* Submit Actions */}
        <div className="flex items-center justify-between pt-1">
          {submittedSuccess ? (
            <div className="flex items-center gap-2 text-xs text-emerald-400 font-medium">
              <CheckCircle2 className="w-4 h-4" />
              <span>Feedback logged! Thompson Sampling posteriors updated.</span>
            </div>
          ) : (
            <span className="text-[11px] text-zinc-500">
              Ratings &ge; 4 increment α (success); &le; 2 increment β (failure).
            </span>
          )}

          <div className="flex items-center gap-2">
            {detail.job_type === 'campaign' && (
              <button
                type="button"
                onClick={() => handleSubmit('pack')}
                disabled={isSubmitting}
                className="px-3.5 py-2 text-xs font-medium text-zinc-300 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-xl transition-all cursor-pointer disabled:opacity-50"
              >
                Rate Entire Pack
              </button>
            )}
            <button
              type="button"
              onClick={() => handleSubmit('asset')}
              disabled={isSubmitting}
              className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-semibold rounded-xl shadow-md shadow-purple-500/20 transition-all cursor-pointer disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{isSubmitting ? 'Recording...' : 'Submit Feedback'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

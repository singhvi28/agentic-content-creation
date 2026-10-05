import React from 'react';
import { GenerationForm } from './GenerationForm';
import { AgentStepper } from './AgentStepper';
import { AbVariantPicker } from './AbVariantPicker';
import { CampaignAssetCards } from './CampaignAssetCards';
import { OutputViewer } from './OutputViewer';
import { VersionDiffViewer } from './VersionDiffViewer';
import { TokenUsageInspector } from './TokenUsageInspector';
import { FeedbackWidget } from './FeedbackWidget';
import {
  GenerateRequest,
  JobDetailResponse,
  JobUsageResponse,
  FeedbackRequest,
} from '../../types/content';
import { PromptTemplateOut } from '../../types/prompts';
import { UserSettings } from '../../services/storage';
import { Sparkles, AlertCircle, ArrowLeft } from 'lucide-react';

interface StudioViewProps {
  jobDetail: JobDetailResponse | null;
  jobUsage: JobUsageResponse | null;
  isGenerating: boolean;
  isPolling: boolean;
  pollProgress: number;
  error: string | null;
  promptTemplates: PromptTemplateOut[];
  settings: UserSettings;
  onGenerate: (req: GenerateRequest) => Promise<unknown>;
  onPickAbVariant: (versionId: string) => void;
  onSubmitFeedback: (req: FeedbackRequest) => Promise<unknown>;
  onClearActiveJob: () => void;
}

export const StudioView: React.FC<StudioViewProps> = ({
  jobDetail,
  jobUsage,
  isGenerating,
  isPolling,
  pollProgress,
  error,
  promptTemplates,
  settings,
  onGenerate,
  onPickAbVariant,
  onSubmitFeedback,
  onClearActiveJob,
}) => {
  const versions = jobDetail?.versions || [];
  const assets = jobDetail?.assets || [];
  const variants = jobDetail?.variants || [];
  const status = jobDetail?.status;

  const isAwaitingChoice = status === 'awaiting_choice';
  const isDone = status === 'done';
  const hasAssets = assets.length > 0;
  const latestVersion = versions[versions.length - 1];

  return (
    <div className="space-y-6">
      {/* Top Banner / Error Display */}
      {error && (
        <div className="p-4 bg-rose-950/40 border border-rose-800/50 rounded-2xl flex items-center gap-3 text-rose-300 text-xs shadow-lg">
          <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
          <div className="flex-1">
            <strong className="block text-rose-200">Execution Alert</strong>
            <span>{error}</span>
          </div>
        </div>
      )}

      {/* Main Studio View - If no active job, show generation form */}
      {!jobDetail ? (
        <div className="space-y-6 max-w-4xl mx-auto">
          <div className="text-center space-y-2 py-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/10 text-purple-300 border border-purple-500/20 text-xs font-medium">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Autonomous Multi-Turn Content Generation</span>
            </div>
            <h2 className="text-3xl font-extrabold text-zinc-100 tracking-tight">
              Create AI-Engineered Content
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400 max-w-lg mx-auto">
              Plan, draft, critique, and revise with Thompson Sampling bandit optimization across single posts or campaign packs.
            </p>
          </div>

          <GenerationForm
            onGenerate={onGenerate}
            isGenerating={isGenerating}
            promptTemplates={promptTemplates}
            settings={settings}
          />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Active Job Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-zinc-950 rounded-2xl border border-zinc-800/80 shadow-xl">
            <div className="flex items-center gap-3">
              <button
                onClick={onClearActiveJob}
                className="p-2 hover:bg-zinc-800 rounded-xl text-zinc-400 hover:text-zinc-100 transition-colors cursor-pointer"
                title="Create New Job"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-zinc-100">
                    Active Job: <code className="font-mono text-xs text-purple-300">{jobDetail.job_id.slice(0, 13)}…</code>
                  </h3>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-400">
                    {jobDetail.job_type}
                  </span>
                </div>
                <p className="text-xs text-zinc-400 truncate max-w-md mt-0.5">
                  Brief: {jobDetail.brief}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-auto">
              <button
                onClick={onClearActiveJob}
                className="px-3.5 py-1.5 bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold rounded-xl shadow-md cursor-pointer transition-colors"
              >
                + New Generation
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column: Live Agent Timeline & Observability (1 col) */}
            <div className="space-y-6 lg:col-span-1">
              <AgentStepper detail={jobDetail} progress={pollProgress} />
              <TokenUsageInspector usage={jobUsage} />
            </div>

            {/* Right Column: Output / Variants / Previews / Diff / Feedback (2 cols) */}
            <div className="space-y-6 lg:col-span-2">
              {/* Human-in-the-loop A/B hook variant choice */}
              {isAwaitingChoice && variants.length > 0 && (
                <AbVariantPicker
                  variants={variants}
                  platform={jobDetail.platform}
                  onPickWinner={onPickAbVariant}
                  isSubmitting={isPolling}
                />
              )}

              {/* Campaign Pack outputs */}
              {hasAssets && <CampaignAssetCards detail={jobDetail} />}

              {/* Single Post final content */}
              {!hasAssets && (jobDetail.final_content || latestVersion?.text) && (
                <OutputViewer
                  content={jobDetail.final_content || latestVersion?.text || ''}
                  platform={jobDetail.platform}
                  jobId={jobDetail.job_id}
                  criticScore={latestVersion?.critic_score}
                />
              )}

              {/* Version Diff Viewer for single jobs */}
              {!hasAssets && versions.length >= 2 && (
                <VersionDiffViewer versions={versions} />
              )}

              {/* Quality Feedback & Bandit Learning Widget */}
              {isDone && (
                <FeedbackWidget
                  detail={jobDetail}
                  onSubmitFeedback={onSubmitFeedback}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

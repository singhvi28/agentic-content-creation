import React, { useState } from 'react';
import { ArmStats, FeedbackItemOut } from '../../types/bandit';
import { FeedbackAuditTrail } from './FeedbackAuditTrail';
import { ResetPriorsModal } from './ResetPriorsModal';
import { MetricCard } from '../common/MetricCard';
import { PLATFORMS_MAP, Platform } from '../../types/platform';
import {
  BarChart3,
  RotateCcw,
  Sparkles,
  Zap,
  TrendingUp,
  Filter,
  History,
  Info,
} from 'lucide-react';

interface BanditMatrixProps {
  arms: ArmStats[];
  feedbackLogs: FeedbackItemOut[];
  isLoading: boolean;
  onRefresh: () => void;
  onResetPriors: (armId?: string) => Promise<unknown>;
}

export const BanditMatrix: React.FC<BanditMatrixProps> = ({
  arms,
  feedbackLogs,
  isLoading,
  onRefresh,
  onResetPriors,
}) => {
  const [selectedPlatform, setSelectedPlatform] = useState<string>('all');
  const [isResetOpen, setIsResetOpen] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'arms' | 'logs'>('arms');

  // Filter arms
  const filteredArms = selectedPlatform === 'all'
    ? arms
    : arms.filter(a => a.platform === selectedPlatform);

  // Calculate high-level summary metrics
  const totalArms = arms.length;
  const avgMean = totalArms > 0 ? (arms.reduce((acc, a) => acc + a.mean, 0) / totalArms).toFixed(2) : '0.50';
  const topArm = [...arms].sort((a, b) => b.mean - a.mean)[0];
  const totalFeedbackCount = feedbackLogs.length;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-zinc-100">Thompson Sampling Bandit Lab</h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Reinforcement learning over prompt strategies (Concise, Storytelling, Data-Driven) across 7 platforms
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center bg-zinc-900 p-1 rounded-xl border border-zinc-800">
            <button
              onClick={() => setActiveTab('arms')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                activeTab === 'arms'
                  ? 'bg-zinc-800 text-zinc-100 shadow-sm font-semibold'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Arms Matrix ({totalArms})
            </button>
            <button
              onClick={() => setActiveTab('logs')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                activeTab === 'logs'
                  ? 'bg-zinc-800 text-zinc-100 shadow-sm font-semibold'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>Feedback Audit ({totalFeedbackCount})</span>
            </button>
          </div>

          <button
            onClick={() => setIsResetOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 hover:text-zinc-100 text-xs font-medium rounded-xl transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-zinc-400" />
            <span>Reset Priors</span>
          </button>
        </div>
      </div>

      {/* Overview Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Total Bandit Arms"
          value={totalArms}
          subtitle="3 Prompt Styles × 7 Platforms"
          icon={Zap}
        />
        <MetricCard
          title="Global Mean Reward"
          value={avgMean}
          subtitle="Posterior mean θ ~ Beta(α, β)"
          icon={TrendingUp}
        />
        <MetricCard
          title="Top Performing Arm"
          value={topArm ? `${topArm.prompt_style}` : '—'}
          subtitle={topArm ? `${topArm.platform} (Mean: ${topArm.mean.toFixed(2)})` : 'Loading'}
          icon={Sparkles}
        />
        <MetricCard
          title="Human Feedback Logs"
          value={totalFeedbackCount}
          subtitle="Ratings & edits processed"
          icon={History}
        />
      </div>

      {activeTab === 'logs' ? (
        <FeedbackAuditTrail logs={feedbackLogs} />
      ) : (
        <>
          {/* Filter Bar */}
          <div className="p-4 bg-zinc-950 rounded-2xl border border-zinc-800/80 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-zinc-500" />
              <span className="text-xs font-semibold text-zinc-400">Filter Platform:</span>
              <div className="flex items-center gap-1 overflow-x-auto custom-scrollbar max-w-xl py-0.5">
                <button
                  onClick={() => setSelectedPlatform('all')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    selectedPlatform === 'all'
                      ? 'bg-purple-600 text-white'
                      : 'bg-zinc-900 text-zinc-400 hover:bg-zinc-800'
                  }`}
                >
                  All Platforms
                </button>
                {(Object.keys(PLATFORMS_MAP) as Platform[]).map((pKey) => {
                  const p = PLATFORMS_MAP[pKey];
                  return (
                    <button
                      key={pKey}
                      onClick={() => setSelectedPlatform(pKey)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        selectedPlatform === pKey
                          ? 'bg-purple-600 text-white'
                          : 'bg-zinc-900 text-zinc-400 hover:bg-zinc-800'
                      }`}
                    >
                      {p.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              onClick={onRefresh}
              className="text-xs text-purple-400 hover:text-purple-300 font-medium cursor-pointer"
            >
              Refresh Stats
            </button>
          </div>

          {/* Arms Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredArms.map((arm) => {
              const platformConfig = PLATFORMS_MAP[arm.platform as Platform];
              const platformLabel = platformConfig?.name || arm.platform;
              const meanPct = Math.round(arm.mean * 100);

              return (
                <div
                  key={arm.arm_id}
                  className="p-5 rounded-2xl bg-zinc-950 border border-zinc-800/80 shadow-xl space-y-4 hover:border-zinc-700/80 transition-all"
                >
                  {/* Arm Header */}
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs font-mono text-zinc-500 uppercase tracking-wider block">
                        {platformLabel}
                      </span>
                      <h4 className="text-base font-bold text-zinc-100 capitalize">
                        {arm.prompt_style.replace('_', ' ')}
                      </h4>
                    </div>
                    <div className="text-right">
                      <span className="text-lg font-bold font-mono text-purple-400">
                        {arm.mean.toFixed(2)}
                      </span>
                      <span className="text-[10px] text-zinc-500 block font-mono">Mean θ</span>
                    </div>
                  </div>

                  {/* Mean Bar */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-mono text-zinc-400">
                      <span>Reward Probability</span>
                      <span>{meanPct}%</span>
                    </div>
                    <div className="w-full bg-zinc-900 rounded-full h-2 overflow-hidden border border-zinc-800">
                      <div
                        className="bg-gradient-to-r from-purple-500 to-indigo-500 h-full rounded-full transition-all duration-500"
                        style={{ width: `${meanPct}%` }}
                      />
                    </div>
                  </div>

                  {/* Distribution Parameters */}
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-zinc-900 text-xs font-mono">
                    <div className="p-2 bg-zinc-900/60 rounded-lg border border-zinc-800/60">
                      <span className="text-[10px] text-zinc-500 block">Alpha (α successes)</span>
                      <span className="font-bold text-emerald-400">{arm.alpha.toFixed(1)}</span>
                    </div>
                    <div className="p-2 bg-zinc-900/60 rounded-lg border border-zinc-800/60">
                      <span className="text-[10px] text-zinc-500 block">Beta (β failures)</span>
                      <span className="font-bold text-rose-400">{arm.beta.toFixed(1)}</span>
                    </div>
                  </div>

                  <div className="text-[10px] text-zinc-500 font-mono truncate">
                    Arm ID: {arm.arm_id}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Mathematical Note */}
          <div className="p-4 bg-zinc-950/60 rounded-2xl border border-zinc-800/80 flex items-start gap-3 text-xs text-zinc-400">
            <Info className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
            <div>
              <strong className="text-zinc-200">How Thompson Sampling Works:</strong> For each generation job, the pipeline samples <code className="text-purple-300">θ ~ Beta(α, β)</code> across prompt arms and chooses the strategy that maximizes sampled reward. Ratings &ge; 4 increment <code className="text-emerald-400">α</code> (+1), while ratings &le; 2 increment <code className="text-rose-400">β</code> (+1). A soft critic discount updates arms continuously with decay.
            </div>
          </div>
        </>
      )}

      {/* Reset Modal */}
      <ResetPriorsModal
        isOpen={isResetOpen}
        onClose={() => setIsResetOpen(false)}
        arms={arms}
        onReset={onResetPriors}
      />
    </div>
  );
};

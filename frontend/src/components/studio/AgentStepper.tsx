import React from 'react';
import { JobDetailResponse } from '../../types/content';
import { Check, Sparkles, AlertCircle, RefreshCw, Star, Layers, Cpu } from 'lucide-react';

interface AgentStepperProps {
  detail: JobDetailResponse;
  progress: number;
}

export const AgentStepper: React.FC<AgentStepperProps> = ({ detail, progress }) => {
  const status = detail.status;
  const versions = detail.versions || [];
  const latestVersion = versions[versions.length - 1];
  const banditAction = latestVersion?.bandit_action;
  const promptStyle = banditAction?.prompt_style || 'Thompson Sampling';
  const criticScore = latestVersion?.critic_score;

  const steps = [
    {
      id: 'plan',
      name: 'Plan & Strategy',
      desc: detail.shared_plan ? 'Strategy outline drafted' : 'Platform formatting & rubric setup',
      isCompleted: ['drafting', 'critiquing', 'revising', 'awaiting_choice', 'done'].includes(status),
      isActive: status === 'planning' || status === 'queued',
      meta: detail.job_type === 'campaign' ? 'Shared Campaign Plan' : undefined,
    },
    {
      id: 'draft',
      name: 'Multi-Arm Bandit Draft',
      desc: `Arm style: ${promptStyle}`,
      isCompleted: ['critiquing', 'revising', 'awaiting_choice', 'done'].includes(status),
      isActive: status === 'drafting',
      meta: detail.ab_variants ? `${detail.ab_variants} A/B Hook Variants` : undefined,
    },
    {
      id: 'critique',
      name: 'Critic & Flesch Review',
      desc: criticScore !== undefined && criticScore !== null ? `Critic Score: ${criticScore}/10` : 'Evaluating rubric & readability',
      isCompleted: ['revising', 'awaiting_choice', 'done'].includes(status),
      isActive: status === 'critiquing',
      meta: criticScore !== undefined && criticScore !== null ? `${criticScore}/10` : undefined,
    },
    {
      id: 'revise',
      name: 'Revision Loop',
      desc: versions.length > 1 ? `${versions.length} iteration rounds` : 'Targeted refinement',
      isCompleted: status === 'done',
      isActive: status === 'revising',
      meta: versions.length > 1 ? `Round ${versions.length - 1}` : undefined,
    },
    {
      id: 'done',
      name: 'Final Delivery',
      desc: status === 'done' ? 'Ready to publish & rate' : 'Awaiting completion',
      isCompleted: status === 'done',
      isActive: false,
    },
  ];

  return (
    <div className="p-5 rounded-2xl bg-zinc-950/70 border border-zinc-800/80 shadow-xl space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Cpu className="w-4 h-4 text-purple-400" />
          <h3 className="text-sm font-semibold text-zinc-100">Agentic Orchestration Stepper</h3>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono text-zinc-400">Progress: {progress}%</span>
          <div className="w-20 bg-zinc-800 rounded-full h-1.5 overflow-hidden">
            <div
              className="bg-gradient-to-r from-purple-500 to-indigo-500 h-full rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>

      {/* Stepper Timeline */}
      <div className="relative pl-6 space-y-4 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-zinc-800">
        {steps.map((step) => {
          let nodeIcon = <div className="w-2 h-2 rounded-full bg-zinc-600" />;
          let nodeColor = 'bg-zinc-900 border-zinc-700 text-zinc-500';

          if (step.isCompleted) {
            nodeIcon = <Check className="w-3.5 h-3.5 text-white stroke-[2.5]" />;
            nodeColor = 'bg-emerald-600 border-emerald-500 text-white shadow-md shadow-emerald-500/20';
          } else if (step.isActive) {
            nodeIcon = <RefreshCw className="w-3 h-3 text-purple-300 animate-spin" />;
            nodeColor = 'bg-purple-600 border-purple-400 text-white shadow-lg shadow-purple-500/30 animate-pulse';
          }

          return (
            <div key={step.id} className="relative flex items-start gap-3">
              <div
                className={`absolute -left-6 top-0.5 w-5 h-5 rounded-full border flex items-center justify-center transition-all ${nodeColor}`}
              >
                {nodeIcon}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span
                    className={`text-xs font-semibold ${
                      step.isActive ? 'text-purple-300' : step.isCompleted ? 'text-zinc-200' : 'text-zinc-500'
                    }`}
                  >
                    {step.name}
                  </span>
                  {step.meta && (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-zinc-900 text-purple-300 border border-purple-500/30">
                      {step.meta}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-zinc-400 mt-0.5">{step.desc}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Cross-Surface Cohesion Score (Campaign Pack) */}
      {detail.cross_surface_score !== undefined && detail.cross_surface_score !== null && (
        <div className="pt-3 border-t border-zinc-800/80 flex items-center justify-between text-xs">
          <span className="text-zinc-400 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-indigo-400" />
            <span>Cross-Surface Cohesion:</span>
          </span>
          <span
            className={`font-semibold font-mono px-2 py-0.5 rounded-full border ${
              detail.cross_surface_score >= 8.0
                ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
                : 'text-amber-400 bg-amber-500/10 border-amber-500/20'
            }`}
          >
            {detail.cross_surface_score}/10
          </span>
        </div>
      )}

      {/* Failure Message */}
      {status === 'failed' && (
        <div className="p-3 bg-rose-950/40 border border-rose-800/50 rounded-xl text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
          <span>{detail.error_message || 'Pipeline encountered an execution error.'}</span>
        </div>
      )}
    </div>
  );
};

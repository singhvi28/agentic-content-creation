import React from 'react';
import { Platform } from '../../types/platform';
import { calculateCompliance } from '../../utils/compliance';
import { CheckCircle, AlertTriangle, AlertCircle } from 'lucide-react';

interface ComplianceBadgeProps {
  text: string;
  platform?: Platform | string | null;
  showDetails?: boolean;
}

export const ComplianceBadge: React.FC<ComplianceBadgeProps> = ({
  text,
  platform,
  showDetails = true,
}) => {
  const result = calculateCompliance(text, platform);

  const iconMap = {
    success: <CheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0" />,
    warning: <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />,
    error: <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />,
    neutral: <span className="w-2 h-2 rounded-full bg-zinc-500 shrink-0" />,
  };

  const badgeBgMap = {
    success: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20',
    warning: 'bg-amber-500/10 text-amber-300 border-amber-500/20',
    error: 'bg-rose-500/10 text-rose-300 border-rose-500/20',
    neutral: 'bg-zinc-800 text-zinc-300 border-zinc-700',
  };

  return (
    <div className="flex flex-col gap-1.5">
      <div
        className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium border ${badgeBgMap[result.badgeType]}`}
      >
        {iconMap[result.badgeType]}
        <span>{result.statusText}</span>
      </div>

      {showDetails && result.percentage > 0 && (
        <div className="w-full bg-zinc-800/80 rounded-full h-1.5 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              result.isOverLimit
                ? 'bg-rose-500'
                : result.percentage > 85
                ? 'bg-amber-500'
                : 'bg-emerald-500'
            }`}
            style={{ width: `${Math.min(result.percentage, 100)}%` }}
          />
        </div>
      )}
    </div>
  );
};

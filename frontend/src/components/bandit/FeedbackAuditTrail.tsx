import React from 'react';
import { FeedbackItemOut } from '../../types/bandit';
import { formatDate } from '../../utils/formatters';
import { Star, MessageSquare, History } from 'lucide-react';
import { Badge } from '../common/Badge';

interface FeedbackAuditTrailProps {
  logs: FeedbackItemOut[];
}

export const FeedbackAuditTrail: React.FC<FeedbackAuditTrailProps> = ({ logs }) => {
  if (!logs || logs.length === 0) {
    return (
      <div className="p-10 text-center bg-zinc-950 rounded-2xl border border-zinc-800 space-y-2">
        <History className="w-8 h-8 text-zinc-600 mx-auto" />
        <h4 className="text-sm font-semibold text-zinc-300">No Feedback Submissions Recorded Yet</h4>
        <p className="text-xs text-zinc-500">
          When you rate generation outputs or submit edits, records will log here with arm reward updates.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-zinc-950 border border-zinc-800/80 shadow-xl overflow-hidden">
      <div className="p-4 border-b border-zinc-800 flex items-center justify-between">
        <div>
          <h4 className="text-sm font-semibold text-zinc-100">User Feedback & Reward Audit Log</h4>
          <p className="text-xs text-zinc-400">
            Historical human feedback submissions that update posterior Thompson Sampling Beta(α, β) distributions
          </p>
        </div>
        <span className="text-xs font-mono text-zinc-400">{logs.length} Entries</span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-zinc-800 bg-zinc-900/40 text-zinc-400 uppercase font-semibold text-[10px]">
              <th className="py-3 px-4">Rating</th>
              <th className="py-3 px-4">Scope</th>
              <th className="py-3 px-4">Job ID</th>
              <th className="py-3 px-4">Version Target</th>
              <th className="py-3 px-4">User Edits</th>
              <th className="py-3 px-4 text-right">Logged At</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-900 text-zinc-300">
            {logs.map((log) => (
              <tr key={log.id} className="hover:bg-zinc-900/40 transition-colors">
                <td className="py-3 px-4 font-semibold">
                  <div className="flex items-center gap-1 text-amber-400">
                    <Star className="w-3.5 h-3.5 fill-amber-400" />
                    <span>{log.rating} / 5</span>
                  </div>
                </td>
                <td className="py-3 px-4">
                  <Badge variant={log.scope === 'pack' ? 'purple' : 'info'} size="sm">
                    {log.scope.toUpperCase()}
                  </Badge>
                </td>
                <td className="py-3 px-4 font-mono text-zinc-400 text-[11px]">
                  {log.job_id.slice(0, 8)}…
                </td>
                <td className="py-3 px-4 font-mono text-zinc-400 text-[11px]">
                  {log.content_version_id ? `${log.content_version_id.slice(0, 8)}…` : 'Campaign Pack'}
                </td>
                <td className="py-3 px-4 max-w-xs truncate text-zinc-400">
                  {log.edited_text ? (
                    <div className="flex items-center gap-1.5 text-zinc-200">
                      <MessageSquare className="w-3 h-3 text-purple-400 shrink-0" />
                      <span className="truncate">{log.edited_text}</span>
                    </div>
                  ) : (
                    <span className="text-zinc-600">—</span>
                  )}
                </td>
                <td className="py-3 px-4 text-right font-mono text-zinc-400 text-[11px]">
                  {formatDate(log.created_at)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

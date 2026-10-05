import React, { useState } from 'react';
import { JobSummaryOut } from '../../types/content';
import { PLATFORMS_MAP, Platform } from '../../types/platform';
import { JobQuickLookup } from './JobQuickLookup';
import { formatDate, truncate } from '../../utils/formatters';
import { Badge } from '../common/Badge';
import { History, Eye, Filter, RefreshCw } from 'lucide-react';

interface JobHistoryTableProps {
  jobs: JobSummaryOut[];
  isLoading: boolean;
  onRefresh: () => void;
  onLoadJob: (jobId: string) => void;
}

export const JobHistoryTable: React.FC<JobHistoryTableProps> = ({
  jobs,
  isLoading,
  onRefresh,
  onLoadJob,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const filteredJobs = jobs.filter((j) => {
    const matchesSearch =
      j.brief.toLowerCase().includes(searchQuery.toLowerCase()) ||
      j.job_id.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || j.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-5">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
            <History className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-zinc-100">Job History & Inspection</h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Review, resume, and inspect all past multi-turn agent generation runs
            </p>
          </div>
        </div>

        <button
          onClick={onRefresh}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 hover:text-zinc-100 text-xs font-medium rounded-xl transition-colors cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Refresh List</span>
        </button>
      </div>

      {/* Quick Lookup Bar */}
      <JobQuickLookup onLoadJob={onLoadJob} />

      {/* Filter & Search Bar */}
      <div className="p-4 bg-zinc-950 rounded-2xl border border-zinc-800/80 flex flex-wrap items-center justify-between gap-3">
        <div className="flex-1 min-w-[200px]">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search jobs by brief keywords or ID..."
            className="w-full px-3.5 py-1.5 bg-zinc-900 border border-zinc-800 rounded-xl text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-purple-500"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-zinc-500" />
          <span className="text-xs font-semibold text-zinc-400">Status:</span>
          <div className="flex items-center gap-1">
            {['all', 'done', 'awaiting_choice', 'failed'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer capitalize ${
                  statusFilter === st
                    ? 'bg-purple-600 text-white'
                    : 'bg-zinc-900 text-zinc-400 hover:bg-zinc-800'
                }`}
              >
                {st.replace('_', ' ')}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Jobs Table */}
      {filteredJobs.length === 0 ? (
        <div className="p-12 text-center bg-zinc-950/60 rounded-2xl border border-zinc-800 space-y-2">
          <History className="w-8 h-8 text-zinc-600 mx-auto" />
          <h4 className="text-sm font-semibold text-zinc-300">No Generation Jobs Match Filters</h4>
          <p className="text-xs text-zinc-500">
            Submit a generation from the Studio to populate your history log.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl bg-zinc-950 border border-zinc-800/80 shadow-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-zinc-800 bg-zinc-900/40 text-zinc-400 uppercase font-semibold text-[10px]">
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Type & Platform</th>
                  <th className="py-3 px-4">Brief Topic</th>
                  <th className="py-3 px-4">Model</th>
                  <th className="py-3 px-4">Date Created</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-900 text-zinc-300">
                {filteredJobs.map((j) => {
                  const platformConfig = j.platform ? PLATFORMS_MAP[j.platform] : null;
                  const platformLabel = platformConfig ? platformConfig.name : j.job_type === 'campaign' ? 'Campaign Pack' : 'Single';

                  let statusBadge: 'success' | 'warning' | 'error' | 'info' = 'info';
                  if (j.status === 'done') statusBadge = 'success';
                  else if (j.status === 'awaiting_choice') statusBadge = 'warning';
                  else if (j.status === 'failed') statusBadge = 'error';

                  return (
                    <tr key={j.job_id} className="hover:bg-zinc-900/40 transition-colors">
                      <td className="py-3 px-4">
                        <Badge variant={statusBadge} size="sm">
                          {j.status.toUpperCase()}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 font-medium">
                        <div className="flex items-center gap-1.5">
                          <span className="text-zinc-200">{platformLabel}</span>
                          {j.ab_variants && (
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-purple-950 text-purple-300 border border-purple-800">
                              {j.ab_variants} A/B
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-zinc-400 max-w-sm truncate">
                        {truncate(j.brief, 75)}
                      </td>
                      <td className="py-3 px-4 font-mono text-zinc-400 text-[11px] truncate max-w-[140px]">
                        {j.llm_model || 'default'}
                      </td>
                      <td className="py-3 px-4 font-mono text-zinc-500 text-[11px] whitespace-nowrap">
                        {formatDate(j.created_at)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => onLoadJob(j.job_id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-zinc-900 hover:bg-purple-600 hover:text-white border border-zinc-800 text-zinc-300 text-xs font-semibold rounded-lg transition-all cursor-pointer shadow-sm"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Inspect</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

import React from 'react';
import { Sparkles, Sliders, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';
import { Badge } from '../common/Badge';

interface HeaderProps {
  apiStatus: 'ok' | 'error' | 'checking';
  onOpenSettings: () => void;
  activeJobStatus?: string;
  onRefresh?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  apiStatus,
  onOpenSettings,
  activeJobStatus,
  onRefresh,
}) => {
  return (
    <header className="h-16 border-b border-zinc-800/80 bg-zinc-950/80 backdrop-blur-md px-6 flex items-center justify-between sticky top-0 z-30">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center shadow-lg shadow-purple-500/20">
          <Sparkles className="w-5 h-5 text-white" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-base font-semibold text-zinc-100 tracking-tight">
              Agentic Content Pipeline
            </h1>
            <Badge variant="purple" size="sm">
              v2.0 · TS
            </Badge>
          </div>
          <p className="text-xs text-zinc-400 hidden sm:block">
            Thompson Sampling Bandit · Multi-Turn Agent Loop · Cross-Surface Sync
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {activeJobStatus && (
          <Badge
            variant={
              activeJobStatus === 'done'
                ? 'success'
                : activeJobStatus === 'awaiting_choice'
                ? 'warning'
                : activeJobStatus === 'failed'
                ? 'error'
                : 'info'
            }
          >
            <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
            {activeJobStatus.toUpperCase()}
          </Badge>
        )}

        {/* API Health Pill */}
        <div
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs border font-medium transition-colors ${
            apiStatus === 'ok'
              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
              : apiStatus === 'checking'
              ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
              : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
          }`}
        >
          {apiStatus === 'ok' ? (
            <>
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>API Online</span>
            </>
          ) : apiStatus === 'checking' ? (
            <>
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-amber-400" />
              <span>Connecting...</span>
            </>
          ) : (
            <>
              <AlertCircle className="w-3.5 h-3.5 text-rose-400" />
              <span>API Offline</span>
            </>
          )}
        </div>

        {onRefresh && (
          <button
            onClick={onRefresh}
            title="Refresh active state"
            className="p-2 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 rounded-lg transition-colors cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        )}

        <button
          onClick={onOpenSettings}
          className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-zinc-300 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-lg transition-colors cursor-pointer shadow-sm"
        >
          <Sliders className="w-3.5 h-3.5 text-zinc-400" />
          <span>Config</span>
        </button>
      </div>
    </header>
  );
};

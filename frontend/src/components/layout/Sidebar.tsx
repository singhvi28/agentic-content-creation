import React from 'react';
import {
  Wand2,
  FileCode2,
  BarChart3,
  History,
  Layers,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';

export type ActiveTab = 'studio' | 'prompts' | 'bandit' | 'history';

interface SidebarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  recentJobsCount?: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  recentJobsCount = 0,
}) => {
  const navItems = [
    {
      id: 'studio' as ActiveTab,
      label: 'Generation Studio',
      subtitle: 'Multi-turn pipeline & pack orchestrator',
      icon: Wand2,
      badge: undefined,
    },
    {
      id: 'history' as ActiveTab,
      label: 'Job History & Lookup',
      subtitle: 'Past runs, outputs & inspections',
      icon: History,
      badge: recentJobsCount > 0 ? `${recentJobsCount}` : undefined,
    },
    {
      id: 'prompts' as ActiveTab,
      label: 'Prompt Registry',
      subtitle: 'Versioned stage prompt templates',
      icon: FileCode2,
      badge: 'Immutable',
    },
    {
      id: 'bandit' as ActiveTab,
      label: 'Bandit Lab',
      subtitle: 'Thompson Sampling posteriors & audit',
      icon: BarChart3,
      badge: '21 Arms',
    },
  ];

  return (
    <aside className="w-72 border-r border-zinc-800/80 bg-zinc-950/50 flex flex-col justify-between p-4 shrink-0">
      <div className="space-y-6">
        <div>
          <div className="px-3 mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
              Workspace
            </span>
            <Layers className="w-3.5 h-3.5 text-zinc-500" />
          </div>
          <nav className="space-y-1">
            {navItems.map(item => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onSelectTab(item.id)}
                  className={`w-full text-left p-2.5 rounded-xl flex items-center justify-between group transition-all cursor-pointer ${
                    isActive
                      ? 'bg-zinc-800/90 text-zinc-100 border border-zinc-700/60 shadow-sm'
                      : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/60'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`p-2 rounded-lg transition-colors ${
                        isActive
                          ? 'bg-purple-500/20 text-purple-300'
                          : 'bg-zinc-900 text-zinc-400 group-hover:text-zinc-200 group-hover:bg-zinc-800'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-sm font-medium leading-none mb-1 flex items-center gap-2">
                        {item.label}
                      </div>
                      <div className="text-xs text-zinc-400 font-normal truncate max-w-[140px]">
                        {item.subtitle}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {item.badge && (
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-zinc-800 text-zinc-400 border border-zinc-700/50">
                        {item.badge}
                      </span>
                    )}
                    <ChevronRight
                      className={`w-3.5 h-3.5 text-zinc-600 transition-transform ${
                        isActive ? 'rotate-90 text-purple-400' : 'group-hover:translate-x-0.5'
                      }`}
                    />
                  </div>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Pipeline Architecture Quick Reference */}
        <div className="p-3.5 rounded-xl bg-gradient-to-b from-zinc-900/80 to-zinc-900/30 border border-zinc-800/80">
          <div className="text-xs font-semibold text-zinc-300 mb-2 flex items-center justify-between">
            <span>Pipeline Stages</span>
            <span className="text-[10px] text-purple-400 font-mono">Loop</span>
          </div>
          <div className="space-y-1.5 text-xs text-zinc-400">
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-400" />
              <span>1. Plan & Structure</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
              <span>2. Multi-arm Bandit Draft</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
              <span>3. Rubric & Flesch Critique</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              <span>4. Targeted Revision Loop</span>
            </div>
          </div>
        </div>
      </div>

      {/* Footer / Fast Docs Link */}
      <div className="pt-4 border-t border-zinc-800/60 flex items-center justify-between text-xs text-zinc-400">
        <span className="font-mono text-[11px]">FastAPI + Redis + TS</span>
        <a
          href="http://127.0.0.1:8000/docs"
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-1 hover:text-zinc-200 transition-colors"
        >
          <span>Swagger</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>
    </aside>
  );
};

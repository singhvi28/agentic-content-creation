import React, { useState, useEffect, useCallback } from 'react';
import { Header } from './components/layout/Header';
import { Sidebar, ActiveTab } from './components/layout/Sidebar';
import { SettingsModal } from './components/layout/SettingsModal';
import { StudioView } from './components/studio/StudioView';
import { PromptTemplateRegistry } from './components/prompts/PromptTemplateRegistry';
import { BanditMatrix } from './components/bandit/BanditMatrix';
import { JobHistoryTable } from './components/history/JobHistoryTable';

import { usePipelineJob } from './hooks/usePipelineJob';
import { useBanditStats } from './hooks/useBanditStats';
import { usePromptTemplates } from './hooks/usePromptTemplates';
import { useRecentJobs } from './hooks/useRecentJobs';
import { getStoredSettings, UserSettings } from './services/storage';
import { api } from './services/api';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('studio');
  const [settings, setSettings] = useState<UserSettings>(getStoredSettings);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [apiStatus, setApiStatus] = useState<'ok' | 'error' | 'checking'>('checking');

  // Core Hooks
  const pipeline = usePipelineJob();
  const bandit = useBanditStats();
  const prompts = usePromptTemplates();
  const history = useRecentJobs(30);

  // Check backend health periodically
  const checkApiHealth = useCallback(async () => {
    try {
      await api.checkHealth();
      setApiStatus('ok');
    } catch {
      setApiStatus('error');
    }
  }, []);

  useEffect(() => {
    checkApiHealth();
    const interval = window.setInterval(checkApiHealth, 15000);
    return () => window.clearInterval(interval);
  }, [checkApiHealth]);

  const handleSelectJobFromHistory = (jobId: string) => {
    pipeline.loadJob(jobId);
    setActiveTab('studio');
  };

  const handleClearActiveJob = () => {
    pipeline.loadJob('');
  };

  const handleSaveSettings = (updated: UserSettings) => {
    setSettings(updated);
    checkApiHealth();
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col font-sans selection:bg-purple-500 selection:text-white antialiased">
      {/* Top Bar Header */}
      <Header
        apiStatus={apiStatus}
        onOpenSettings={() => setIsSettingsOpen(true)}
        activeJobStatus={pipeline.jobDetail?.status}
        onRefresh={() => {
          pipeline.refetchJob();
          bandit.refresh();
          prompts.fetchTemplates();
          history.refresh();
          checkApiHealth();
        }}
      />

      {/* Main Workspace Layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* Navigation Sidebar */}
        <Sidebar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          recentJobsCount={history.jobs.length}
        />

        {/* Dynamic Center Canvas */}
        <main className="flex-1 overflow-y-auto custom-scrollbar p-6 lg:p-8 bg-gradient-to-b from-zinc-950 via-zinc-950/90 to-zinc-900/40">
          <div className="max-w-6xl mx-auto">
            {activeTab === 'studio' && (
              <StudioView
                jobDetail={pipeline.jobDetail}
                jobUsage={pipeline.jobUsage}
                isGenerating={pipeline.isGenerating}
                isPolling={pipeline.isPolling}
                pollProgress={pipeline.pollProgress}
                error={pipeline.error}
                promptTemplates={prompts.templates}
                settings={settings}
                onGenerate={pipeline.startGeneration}
                onPickAbVariant={pipeline.pickAbVariant}
                onSubmitFeedback={pipeline.submitFeedback}
                onClearActiveJob={handleClearActiveJob}
              />
            )}

            {activeTab === 'history' && (
              <JobHistoryTable
                jobs={history.jobs}
                isLoading={history.isLoading}
                onRefresh={history.refresh}
                onLoadJob={handleSelectJobFromHistory}
              />
            )}

            {activeTab === 'prompts' && (
              <PromptTemplateRegistry
                templates={prompts.templates}
                stageFilter={prompts.stageFilter}
                onSelectStageFilter={prompts.setStageFilter}
                activeOnly={prompts.activeOnly}
                onToggleActiveOnly={prompts.setActiveOnly}
                onCreateTemplate={prompts.createTemplate}
                onPatchTemplate={prompts.patchTemplate}
                onDeactivateTemplate={prompts.deactivateTemplate}
              />
            )}

            {activeTab === 'bandit' && (
              <BanditMatrix
                arms={bandit.arms}
                feedbackLogs={bandit.feedbackLogs}
                isLoading={bandit.isLoading}
                onRefresh={bandit.refresh}
                onResetPriors={bandit.resetPriors}
              />
            )}
          </div>
        </main>
      </div>

      {/* Settings Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onSave={handleSaveSettings}
      />
    </div>
  );
};

export default App;

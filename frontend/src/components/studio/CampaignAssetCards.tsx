import React, { useState } from 'react';
import { CampaignAssetOut, JobDetailResponse } from '../../types/content';
import { Platform, PLATFORMS_MAP } from '../../types/platform';
import { TwitterPreview } from './SocialPreviews/TwitterPreview';
import { LinkedInPreview } from './SocialPreviews/LinkedInPreview';
import { MediumPreview } from './SocialPreviews/MediumPreview';
import { YouTubePreview } from './SocialPreviews/YouTubePreview';
import { NewsletterPreview } from './SocialPreviews/NewsletterPreview';
import { ComplianceBadge } from './ComplianceBadge';
import { Download, Copy, Check, Eye, Code2, Sparkles, Layers } from 'lucide-react';

interface CampaignAssetCardsProps {
  detail: JobDetailResponse;
}

export const CampaignAssetCards: React.FC<CampaignAssetCardsProps> = ({ detail }) => {
  const assets = detail.assets || [];
  const [activePlatform, setActivePlatform] = useState<string>(assets[0]?.platform || 'linkedin');
  const [viewMode, setViewMode] = useState<'simulator' | 'raw'>('simulator');
  const [copied, setCopied] = useState(false);

  if (!assets || assets.length === 0) return null;

  const currentAsset = assets.find(a => a.platform === activePlatform) || assets[0];

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadSingle = (asset: CampaignAssetOut) => {
    const blob = new Blob([asset.text], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${asset.platform}_content_${detail.job_id.slice(0, 8)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadFullPack = () => {
    const fullText = detail.final_content || assets.map(a => `## ${a.platform.toUpperCase()}\n\n${a.text}`).join('\n\n---\n\n');
    const blob = new Blob([fullText], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `campaign_pack_${detail.job_id.slice(0, 8)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const renderSimulator = (asset: CampaignAssetOut) => {
    switch (asset.platform) {
      case 'twitter':
        return <TwitterPreview text={asset.text} />;
      case 'linkedin':
        return <LinkedInPreview text={asset.text} />;
      case 'medium':
        return <MediumPreview text={asset.text} />;
      case 'youtube_script':
        return <YouTubePreview text={asset.text} />;
      case 'newsletter':
        return <NewsletterPreview text={asset.text} />;
      default:
        return (
          <div className="p-6 bg-zinc-950 rounded-xl border border-zinc-800 whitespace-pre-wrap text-sm text-zinc-200">
            {asset.text}
          </div>
        );
    }
  };

  return (
    <div className="rounded-2xl bg-zinc-950 border border-zinc-800/80 shadow-2xl overflow-hidden space-y-4 p-5">
      {/* Campaign Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800/80 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-purple-400" />
            <h3 className="text-base font-semibold text-zinc-100">
              Synchronized Campaign Pack ({assets.length} Channels)
            </h3>
          </div>
          <p className="text-xs text-zinc-400 mt-0.5">
            Cross-platform content derived from one unified brief and shared strategy plan.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleDownloadFullPack}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-semibold rounded-xl shadow-md shadow-purple-500/20 transition-all cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Full Pack (.md)</span>
          </button>
        </div>
      </div>

      {/* Shared Strategy Plan Snippet */}
      {detail.shared_plan && (
        <div className="p-3.5 bg-zinc-900/40 border border-zinc-800/80 rounded-xl space-y-1">
          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-purple-400" />
            Shared Campaign Strategy
          </span>
          <p className="text-xs text-zinc-300 line-clamp-3 whitespace-pre-wrap font-sans">
            {detail.shared_plan}
          </p>
        </div>
      )}

      {/* Platform Channel Tabs */}
      <div className="flex items-center justify-between gap-2 overflow-x-auto custom-scrollbar pb-1">
        <div className="flex items-center gap-1.5 bg-zinc-900/80 p-1 rounded-xl border border-zinc-800">
          {assets.map((asset) => {
            const isActive = asset.platform === activePlatform;
            const platformConfig = PLATFORMS_MAP[asset.platform as Platform];
            const platformName = platformConfig?.name || asset.platform;

            return (
              <button
                key={asset.platform}
                onClick={() => setActivePlatform(asset.platform)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  isActive
                    ? 'bg-zinc-800 text-purple-300 shadow-sm border border-zinc-700/70 font-semibold'
                    : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/40'
                }`}
              >
                <span>{platformName}</span>
                {asset.critic_score !== undefined && asset.critic_score !== null && (
                  <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-zinc-900 text-zinc-400">
                    {asset.critic_score}/10
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* View Mode Toggle */}
        <div className="flex items-center gap-1 bg-zinc-900/80 p-1 rounded-xl border border-zinc-800 shrink-0">
          <button
            onClick={() => setViewMode('simulator')}
            className={`p-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
              viewMode === 'simulator' ? 'bg-zinc-800 text-zinc-100 shadow-sm' : 'text-zinc-400 hover:text-zinc-200'
            }`}
            title="Rich Social Preview"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setViewMode('raw')}
            className={`p-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
              viewMode === 'raw' ? 'bg-zinc-800 text-zinc-100 shadow-sm' : 'text-zinc-400 hover:text-zinc-200'
            }`}
            title="Raw Markdown"
          >
            <Code2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Active Channel Body */}
      {currentAsset && (
        <div className="space-y-4">
          {/* Action Bar for Active Asset */}
          <div className="flex items-center justify-between">
            <ComplianceBadge text={currentAsset.text} platform={currentAsset.platform} />
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleCopy(currentAsset.text)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-lg text-xs font-medium text-zinc-300 transition-colors cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-zinc-400" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
              <button
                onClick={() => handleDownloadSingle(currentAsset)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-lg text-xs font-medium text-zinc-300 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-zinc-400" />
                <span>Export .md</span>
              </button>
            </div>
          </div>

          {/* Critic Review Note */}
          {currentAsset.critic_notes && (
            <div className="p-3 bg-zinc-900/60 border border-zinc-800 rounded-xl text-xs text-zinc-300 italic">
              <strong className="not-italic text-purple-300 font-semibold mr-1">Critic Note:</strong>
              {currentAsset.critic_notes}
            </div>
          )}

          {/* Render Active View */}
          {viewMode === 'simulator' ? (
            renderSimulator(currentAsset)
          ) : (
            <textarea
              readOnly
              value={currentAsset.text}
              rows={14}
              className="w-full p-4 bg-zinc-900/70 border border-zinc-800 rounded-xl text-xs text-zinc-200 font-mono leading-relaxed focus:outline-none"
            />
          )}
        </div>
      )}
    </div>
  );
};
